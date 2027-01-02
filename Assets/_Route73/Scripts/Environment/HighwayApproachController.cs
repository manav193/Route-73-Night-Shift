using System;
using System.Collections;
using Route73.Data;
using UnityEngine;

namespace Route73.Environment
{
    /// <summary>
    /// Represents the current stage of a vehicle's highway inspection flow.
    /// </summary>
    public enum VehicleFlowState
    {
        Idle,
        Approaching,
        StoppedAtInspection,
        WaitingForBarrier,
        Departing
    }

    /// <summary>
    /// Moves one vehicle at a time through the highway approach, inspection,
    /// barrier, and departure sequence.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class HighwayApproachController : MonoBehaviour
    {
        private const float PositionTolerance = 0.01f;
        private const float RotationToleranceDegrees = 0.1f;
        private static readonly Vector3 StopPointGizmoSize = new Vector3(2.5f, 1.5f, 4.0f);

        [Header("Waypoints")]
        [SerializeField] private Transform spawnPoint;
        [SerializeField] private Transform stopPoint;
        [SerializeField] private Transform exitPoint;

        [Header("Barrier Arm")]
        [SerializeField] private Transform barrierArmTransform;
        [SerializeField] private Vector3 barrierClosedRotation;
        [SerializeField] private Vector3 barrierOpenRotation;
        [SerializeField, Min(0.01f)] private float barrierSpeed = 3.0f;

        [Header("Vehicle Movement")]
        [SerializeField, Min(0.01f)] private float vehicleApproachSpeed = 12.0f;
        [SerializeField, Min(0.01f)] private float vehicleStoppingDeceleration = 4.0f;
        [SerializeField, Min(0.01f)] private float vehicleExitSpeed = 18.0f;

        [Header("Audio")]
        [SerializeField] private AudioSource hydraulicAudioSource;
        [SerializeField] private AudioClip barrierMoveSFX;
        [SerializeField] private AudioClip brakeSquealSFX;

        private Transform activeVehicle;
        private DriverData activeDriverData;
        private Coroutine vehicleFlowCoroutine;
        private bool isShuttingDown;

        /// <summary>Gets the active highway approach controller instance.</summary>
        public static HighwayApproachController Instance { get; private set; }

        /// <summary>Raised when a newly spawned vehicle begins approaching the booth.</summary>
        public static event Action OnVehicleApproachStarted;

        /// <summary>Raised with the active driver when the vehicle reaches the inspection point.</summary>
        public static event Action<DriverData> OnVehicleArrivedAtBooth;

        /// <summary>Raised after the barrier arm has reached its fully open rotation.</summary>
        public static event Action OnBarrierFullyOpened;

        /// <summary>Raised after the active vehicle has reached the exit point.</summary>
        public static event Action OnVehicleDeparted;

        /// <summary>Gets the current vehicle flow state.</summary>
        public VehicleFlowState CurrentState { get; private set; } = VehicleFlowState.Idle;

        /// <summary>Gets whether the barrier is currently locked in its closed state.</summary>
        public bool IsBarrierLocked { get; private set; } = true;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Debug.LogError("A duplicate HighwayApproachController was disabled.", this);
                enabled = false;
                return;
            }

            Instance = this;
        }

        /// <summary>
        /// Instantiates a vehicle at the configured spawn point and begins its approach.
        /// Calls made while another vehicle is active are rejected.
        /// </summary>
        /// <param name="vehiclePrefab">Vehicle prefab to instantiate.</param>
        /// <param name="driverData">Driver profile associated with the arriving vehicle.</param>
        public void SpawnVehicle(GameObject vehiclePrefab, DriverData driverData)
        {
            if (!isActiveAndEnabled || isShuttingDown)
            {
                Debug.LogWarning("Cannot spawn a vehicle while the highway approach controller is inactive.", this);
                return;
            }

            if (vehiclePrefab == null)
            {
                Debug.LogError("Cannot spawn a null vehicle prefab.", this);
                return;
            }

            if (driverData == null)
            {
                Debug.LogError("Cannot spawn a vehicle without DriverData.", this);
                return;
            }

            if (spawnPoint == null || stopPoint == null || exitPoint == null)
            {
                Debug.LogError("Spawn, stop, and exit points must all be assigned before spawning a vehicle.", this);
                return;
            }

            if (CurrentState != VehicleFlowState.Idle || activeVehicle != null || vehicleFlowCoroutine != null)
            {
                Debug.LogWarning("A vehicle is already using the highway approach lane.", this);
                return;
            }

            GameObject vehicleInstance = Instantiate(vehiclePrefab, spawnPoint.position, spawnPoint.rotation);
            if (vehicleInstance == null)
            {
                Debug.LogError("Unity failed to instantiate the requested vehicle prefab.", this);
                return;
            }

            activeVehicle = vehicleInstance.transform;
            activeDriverData = driverData;
            CurrentState = VehicleFlowState.Approaching;
            InvokeEventSafely(OnVehicleApproachStarted);
            vehicleFlowCoroutine = StartCoroutine(ApproachRoutine());
        }

        /// <summary>
        /// Raises the toll barrier and releases the vehicle currently stopped for inspection.
        /// </summary>
        public void RaiseBarrier()
        {
            if (!isActiveAndEnabled || isShuttingDown)
            {
                Debug.LogWarning("Cannot raise the barrier while the highway approach controller is inactive.", this);
                return;
            }

            if (CurrentState != VehicleFlowState.StoppedAtInspection || activeVehicle == null)
            {
                Debug.LogWarning("The barrier can only be raised for a vehicle stopped at inspection.", this);
                return;
            }

            if (barrierArmTransform == null || exitPoint == null)
            {
                Debug.LogError("The barrier arm and exit point must be assigned before releasing a vehicle.", this);
                return;
            }

            CurrentState = VehicleFlowState.WaitingForBarrier;
            IsBarrierLocked = false;
            vehicleFlowCoroutine = StartCoroutine(BarrierAndDepartureRoutine());
        }

        /// <summary>
        /// Forces the barrier into its closed rotation and prevents a denied vehicle
        /// from entering the departure sequence.
        /// </summary>
        public void LockBarrierDown()
        {
            if (barrierArmTransform == null)
            {
                Debug.LogError("Cannot lock an unassigned barrier arm.", this);
                return;
            }

            if (CurrentState == VehicleFlowState.WaitingForBarrier ||
                CurrentState == VehicleFlowState.Departing)
            {
                Debug.LogWarning("The barrier cannot be locked after vehicle departure has started.", this);
                return;
            }

            barrierArmTransform.localRotation = Quaternion.Euler(barrierClosedRotation);
            IsBarrierLocked = true;

            if (CurrentState == VehicleFlowState.StoppedAtInspection && activeVehicle != null)
            {
                GameObject deniedVehicle = activeVehicle.gameObject;
                ResetFlowState();
                InvokeEventSafely(OnVehicleDeparted);
                Destroy(deniedVehicle);
            }
        }

        private IEnumerator ApproachRoutine()
        {
            float currentSpeed = vehicleApproachSpeed;

            while (activeVehicle != null && stopPoint != null)
            {
                Vector3 offset = stopPoint.position - activeVehicle.position;
                float remainingDistance = offset.magnitude;
                if (remainingDistance <= PositionTolerance)
                {
                    activeVehicle.position = stopPoint.position;
                    break;
                }

                float desiredSpeed = Mathf.Min(
                    vehicleApproachSpeed,
                    Mathf.Sqrt(2.0f * vehicleStoppingDeceleration * remainingDistance));
                currentSpeed = Mathf.MoveTowards(
                    currentSpeed,
                    desiredSpeed,
                    vehicleStoppingDeceleration * Time.deltaTime);

                float travelDistance = Mathf.Min(currentSpeed * Time.deltaTime, remainingDistance);
                activeVehicle.position += offset * (travelDistance / remainingDistance);
                yield return null;
            }

            vehicleFlowCoroutine = null;
            if (activeVehicle == null || stopPoint == null || isShuttingDown)
            {
                ResetFlowState();
                yield break;
            }

            activeVehicle.position = stopPoint.position;
            PlayOneShot(brakeSquealSFX);
            CurrentState = VehicleFlowState.StoppedAtInspection;
            InvokeEventSafely(OnVehicleArrivedAtBooth, activeDriverData);
        }

        private IEnumerator BarrierAndDepartureRoutine()
        {
            PlayOneShot(barrierMoveSFX);
            yield return RotateBarrierRoutine(Quaternion.Euler(barrierOpenRotation));

            if (isShuttingDown || barrierArmTransform == null)
            {
                vehicleFlowCoroutine = null;
                ResetFlowState();
                yield break;
            }

            InvokeEventSafely(OnBarrierFullyOpened);
            CurrentState = VehicleFlowState.Departing;
            yield return DepartRoutine();

            if (isShuttingDown)
            {
                vehicleFlowCoroutine = null;
                yield break;
            }

            PlayOneShot(barrierMoveSFX);
            yield return RotateBarrierRoutine(Quaternion.Euler(barrierClosedRotation));
            IsBarrierLocked = true;
            vehicleFlowCoroutine = null;
            ResetFlowState();
        }

        private IEnumerator DepartRoutine()
        {
            while (activeVehicle != null && exitPoint != null)
            {
                Vector3 offset = exitPoint.position - activeVehicle.position;
                float remainingDistance = offset.magnitude;
                if (remainingDistance <= PositionTolerance)
                {
                    activeVehicle.position = exitPoint.position;
                    break;
                }

                float travelDistance = Mathf.Min(vehicleExitSpeed * Time.deltaTime, remainingDistance);
                activeVehicle.position += offset * (travelDistance / remainingDistance);
                yield return null;
            }

            if (activeVehicle == null || exitPoint == null || isShuttingDown)
            {
                yield break;
            }

            activeVehicle.position = exitPoint.position;
            GameObject departedVehicle = activeVehicle.gameObject;
            activeVehicle = null;
            activeDriverData = null;
            InvokeEventSafely(OnVehicleDeparted);
            Destroy(departedVehicle);
        }

        private IEnumerator RotateBarrierRoutine(Quaternion targetLocalRotation)
        {
            if (barrierArmTransform == null)
            {
                yield break;
            }

            while (barrierArmTransform != null &&
                   Quaternion.Angle(barrierArmTransform.localRotation, targetLocalRotation) > RotationToleranceDegrees)
            {
                barrierArmTransform.localRotation = Quaternion.Slerp(
                    barrierArmTransform.localRotation,
                    targetLocalRotation,
                    1.0f - Mathf.Exp(-barrierSpeed * Time.deltaTime));
                yield return null;
            }

            if (barrierArmTransform != null)
            {
                barrierArmTransform.localRotation = targetLocalRotation;
            }
        }

        private void PlayOneShot(AudioClip clip)
        {
            if (hydraulicAudioSource != null && clip != null)
            {
                hydraulicAudioSource.PlayOneShot(clip);
            }
        }

        private void ResetFlowState()
        {
            activeVehicle = null;
            activeDriverData = null;
            CurrentState = VehicleFlowState.Idle;
        }

        private void OnDisable()
        {
            isShuttingDown = true;

            if (vehicleFlowCoroutine != null)
            {
                StopCoroutine(vehicleFlowCoroutine);
                vehicleFlowCoroutine = null;
            }

            if (activeVehicle != null)
            {
                Destroy(activeVehicle.gameObject);
            }

            if (barrierArmTransform != null)
            {
                barrierArmTransform.localRotation = Quaternion.Euler(barrierClosedRotation);
            }

            IsBarrierLocked = true;
            ResetFlowState();
        }

        private void OnEnable()
        {
            isShuttingDown = false;
        }

        private void OnDestroy()
        {
            if (Instance == this)
            {
                Instance = null;
            }
        }

        private void OnValidate()
        {
            barrierSpeed = Mathf.Max(0.01f, barrierSpeed);
            vehicleApproachSpeed = Mathf.Max(0.01f, vehicleApproachSpeed);
            vehicleStoppingDeceleration = Mathf.Max(0.01f, vehicleStoppingDeceleration);
            vehicleExitSpeed = Mathf.Max(0.01f, vehicleExitSpeed);
        }

        private void OnDrawGizmos()
        {
            Gizmos.color = Color.cyan;
            if (spawnPoint != null && stopPoint != null)
            {
                Gizmos.DrawLine(spawnPoint.position, stopPoint.position);
            }

            if (stopPoint != null && exitPoint != null)
            {
                Gizmos.DrawLine(stopPoint.position, exitPoint.position);
            }

            if (stopPoint == null)
            {
                return;
            }

            Matrix4x4 previousMatrix = Gizmos.matrix;
            Gizmos.color = Color.red;
            Gizmos.matrix = Matrix4x4.TRS(stopPoint.position, stopPoint.rotation, Vector3.one);
            Gizmos.DrawWireCube(Vector3.zero, StopPointGizmoSize);
            Gizmos.matrix = previousMatrix;
        }

        private void InvokeEventSafely(Action eventHandler)
        {
            try
            {
                eventHandler?.Invoke();
            }
            catch (Exception exception)
            {
                Debug.LogException(exception, this);
            }
        }

        private void InvokeEventSafely(Action<DriverData> eventHandler, DriverData driverData)
        {
            try
            {
                eventHandler?.Invoke(driverData);
            }
            catch (Exception exception)
            {
                Debug.LogException(exception, this);
            }
        }
    }
}
