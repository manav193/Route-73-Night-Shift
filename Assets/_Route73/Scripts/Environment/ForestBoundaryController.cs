using System;
using System.Collections;
using System.Collections.Generic;
using Route73.Core;
using Route73.Data;
using RuntimeAnomalyManager = Route73.Managers.AnomalyManager;
using UnityEngine;

namespace Route73.Environment
{
    /// <summary>
    /// Runtime state for a pre-placed stalking position in the forest boundary.
    /// </summary>
    [Serializable]
    public sealed class StalkerNode
    {
        /// <summary>Position of this stalking node in the forest.</summary>
        public Transform nodeTransform;

        /// <summary>Whether a silhouette currently occupies this node.</summary>
        public bool isOccupied;

        /// <summary>Cached distance from this node to the guard booth.</summary>
        [Min(0.0f)] public float proximityToBooth;

        [NonSerialized] internal GameObject stalkerInstance;
        [NonSerialized] internal float gazeDuration;
    }

    /// <summary>
    /// Controls forest stalker placement, spatial ambience, and player gaze detection
    /// around the Route 73 inspection area.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class ForestBoundaryController : MonoBehaviour
    {
        private const float MinimumInterval = 0.1f;
        private const float MinimumDistanceSqr = 0.0001f;
        private const float GizmoNodeRadius = 0.65f;
        private const float GizmoDirectionLength = 3.0f;

        [Header("Forest Nodes")]
        [SerializeField] private List<Transform> forestNodeTransforms = new List<Transform>();
        [SerializeField] private Transform guardBoothTransform;
        [SerializeField] private Transform utilityRoomTransform;

        [Header("Stalker")]
        [SerializeField] private GameObject stalkerSilhouettePrefab;

        [Header("Player Gaze")]
        [SerializeField] private Camera playerCamera;
        [SerializeField, Range(0.1f, 90.0f)] private float gazeDetectionAngle = 15.0f;
        [SerializeField, Min(0.01f)] private float gazeTimeThreshold = 1.2f;
        [SerializeField] private bool requireUnobstructedGaze;
        [SerializeField] private LayerMask gazeOcclusionMask = ~0;

        [Header("Forest Audio")]
        [SerializeField] private AudioSource forestAudioSource;
        [SerializeField] private AudioClip whisperSFX;
        [SerializeField] private AudioClip twigSnapSFX;
        [SerializeField] private AudioClip rustleSFX;

        [Header("Spawn Configuration")]
        [SerializeField, Min(MinimumInterval)] private float normalSpawnInterval = 35.0f;
        [SerializeField, Min(MinimumInterval)] private float blackoutSpawnInterval = 10.0f;
        [SerializeField, Range(0.0f, 1.0f)] private float anomalyCompanionChance = 0.45f;
        [SerializeField, Min(0.0f)] private float closerRespawnDelayMin = 2.0f;
        [SerializeField, Min(0.0f)] private float closerRespawnDelayMax = 6.0f;

        private readonly List<StalkerNode> stalkerNodes = new List<StalkerNode>();
        private Coroutine spawnLoopCoroutine;
        private Coroutine queuedRespawnCoroutine;
        private float spawnCountdown;
        private float gazeDotThreshold;
        private bool isPowerCutActive;
        private bool eventsSubscribed;

        /// <summary>Raised when the player stares at a forest stalker long enough to dispel it.</summary>
        public static event Action OnStalkerSpottedInForest;

        private void Awake()
        {
            CachePlayerCamera();
            RebuildNodeCache();
            CacheGazeThreshold();
            ConfigureAudioSource();
        }

        private void OnEnable()
        {
            SubscribeToEvents();
            spawnCountdown = normalSpawnInterval;

            if (spawnLoopCoroutine == null)
            {
                spawnLoopCoroutine = StartCoroutine(SpawnLoopRoutine());
            }
        }

        private void OnDisable()
        {
            UnsubscribeFromEvents();

            if (spawnLoopCoroutine != null)
            {
                StopCoroutine(spawnLoopCoroutine);
                spawnLoopCoroutine = null;
            }

            if (queuedRespawnCoroutine != null)
            {
                StopCoroutine(queuedRespawnCoroutine);
                queuedRespawnCoroutine = null;
            }

            isPowerCutActive = false;
            StopWhisperLoop();
            ResetAllGazeTimers();
        }

        private void OnDestroy()
        {
            UnsubscribeFromEvents();
        }

        private void Update()
        {
            UpdateGazeCheck();
        }

        /// <summary>
        /// Places a stalker at a randomly selected unoccupied node outside the
        /// player's current direct field of view.
        /// </summary>
        public void SpawnStalkerInForest()
        {
            if (!isActiveAndEnabled || stalkerSilhouettePrefab == null)
            {
                return;
            }

            CachePlayerCamera();
            StalkerNode selectedNode = SelectRandomHiddenNode(float.PositiveInfinity, null);
            if (selectedNode == null)
            {
                return;
            }

            OccupyNode(selectedNode);
        }

        /// <summary>
        /// Checks occupied nodes against the player's gaze and dispels a stalker
        /// after the configured uninterrupted stare duration.
        /// </summary>
        public void UpdateGazeCheck()
        {
            Camera activeCamera = playerCamera;
            if (activeCamera == null || stalkerNodes.Count == 0)
            {
                return;
            }

            Transform cameraTransform = activeCamera.transform;
            Vector3 cameraPosition = cameraTransform.position;
            Vector3 cameraForward = cameraTransform.forward;
            float deltaTime = Time.deltaTime;

            for (int index = 0; index < stalkerNodes.Count; index++)
            {
                StalkerNode node = stalkerNodes[index];
                if (node == null || !node.isOccupied || node.nodeTransform == null || node.stalkerInstance == null)
                {
                    if (node != null)
                    {
                        node.gazeDuration = 0.0f;
                    }

                    continue;
                }

                Vector3 toStalker = node.stalkerInstance.transform.position - cameraPosition;
                float distanceSqr = toStalker.sqrMagnitude;
                if (distanceSqr <= MinimumDistanceSqr)
                {
                    node.gazeDuration += deltaTime;
                }
                else
                {
                    float inverseDistance = 1.0f / Mathf.Sqrt(distanceSqr);
                    Vector3 gazeDirection = toStalker * inverseDistance;
                    bool insideGazeCone = Vector3.Dot(cameraForward, gazeDirection) >= gazeDotThreshold;
                    bool hasLineOfSight = !requireUnobstructedGaze ||
                                          HasUnobstructedGaze(cameraPosition, gazeDirection, Mathf.Sqrt(distanceSqr), node);

                    node.gazeDuration = insideGazeCone && hasLineOfSight
                        ? node.gazeDuration + deltaTime
                        : 0.0f;
                }

                if (node.gazeDuration >= gazeTimeThreshold)
                {
                    HandleStalkerSpotted(node);
                    return;
                }
            }
        }

        private IEnumerator SpawnLoopRoutine()
        {
            while (isActiveAndEnabled)
            {
                spawnCountdown -= Time.deltaTime;
                if (spawnCountdown <= 0.0f)
                {
                    SpawnStalkerInForest();
                    spawnCountdown = isPowerCutActive ? blackoutSpawnInterval : normalSpawnInterval;
                }

                yield return null;
            }

            spawnLoopCoroutine = null;
        }

        private void HandlePowerCut()
        {
            isPowerCutActive = true;
            spawnCountdown = Mathf.Min(spawnCountdown, blackoutSpawnInterval);
            StartWhisperLoop();
            SpawnStalkerInForest();
        }

        private void HandlePowerRestored()
        {
            isPowerCutActive = false;
            spawnCountdown = Mathf.Max(spawnCountdown, normalSpawnInterval * 0.5f);
            StopWhisperLoop();
        }

        private void HandleAnomalySpawned(DriverData driverData)
        {
            if (driverData == null || !driverData.isAnomalous ||
                UnityEngine.Random.value > anomalyCompanionChance)
            {
                return;
            }

            SpawnStalkerInForest();
        }

        private void HandleStalkerSpotted(StalkerNode node)
        {
            if (node == null || !node.isOccupied)
            {
                return;
            }

            Vector3 audioPosition = node.nodeTransform != null
                ? node.nodeTransform.position
                : transform.position;

            Transform preferredAnchor = utilityRoomTransform != null && UnityEngine.Random.value < 0.5f
                ? utilityRoomTransform
                : guardBoothTransform;
            float previousAnchorDistance = preferredAnchor != null && node.nodeTransform != null
                ? Vector3.Distance(node.nodeTransform.position, preferredAnchor.position)
                : node.proximityToBooth;

            PlaySpatialOneShot(twigSnapSFX, audioPosition);
            ReleaseNode(node);
            InvokeEventSafely(OnStalkerSpottedInForest);

            if (queuedRespawnCoroutine == null)
            {
                queuedRespawnCoroutine = StartCoroutine(
                    QueueCloserRespawnRoutine(previousAnchorDistance, preferredAnchor));
            }
        }

        private IEnumerator QueueCloserRespawnRoutine(float previousAnchorDistance, Transform preferredAnchor)
        {
            float delay = UnityEngine.Random.Range(closerRespawnDelayMin, closerRespawnDelayMax);
            while (delay > 0.0f && isActiveAndEnabled)
            {
                delay -= Time.deltaTime;
                yield return null;
            }

            if (isActiveAndEnabled)
            {
                StalkerNode closerNode = SelectRandomHiddenNode(previousAnchorDistance, preferredAnchor);
                if (closerNode != null)
                {
                    OccupyNode(closerNode);
                }
            }

            queuedRespawnCoroutine = null;
        }

        private StalkerNode SelectRandomHiddenNode(float maximumAnchorDistance, Transform preferredAnchor)
        {
            StalkerNode selectedNode = null;
            int validNodeCount = 0;

            for (int index = 0; index < stalkerNodes.Count; index++)
            {
                StalkerNode candidate = stalkerNodes[index];
                if (candidate == null || candidate.isOccupied || candidate.nodeTransform == null)
                {
                    continue;
                }

                float candidateAnchorDistance = preferredAnchor != null
                    ? Vector3.Distance(candidate.nodeTransform.position, preferredAnchor.position)
                    : candidate.proximityToBooth;
                if ((!float.IsPositiveInfinity(maximumAnchorDistance) &&
                     candidateAnchorDistance >= maximumAnchorDistance) ||
                    IsNodeInDirectView(candidate))
                {
                    continue;
                }

                validNodeCount++;
                if (UnityEngine.Random.Range(0, validNodeCount) == 0)
                {
                    selectedNode = candidate;
                }
            }

            return selectedNode;
        }

        private bool IsNodeInDirectView(StalkerNode node)
        {
            if (playerCamera == null || node == null || node.nodeTransform == null)
            {
                return false;
            }

            Transform cameraTransform = playerCamera.transform;
            Vector3 toNode = node.nodeTransform.position - cameraTransform.position;
            float distanceSqr = toNode.sqrMagnitude;
            if (distanceSqr <= MinimumDistanceSqr)
            {
                return true;
            }

            float cameraHalfFovRadians = playerCamera.fieldOfView * 0.5f * Mathf.Deg2Rad;
            float cameraFovDot = Mathf.Cos(cameraHalfFovRadians);
            return Vector3.Dot(cameraTransform.forward, toNode / Mathf.Sqrt(distanceSqr)) >= cameraFovDot;
        }

        private bool HasUnobstructedGaze(
            Vector3 origin,
            Vector3 direction,
            float distance,
            StalkerNode targetNode)
        {
            RaycastHit hit;
            if (!Physics.Raycast(origin, direction, out hit, distance, gazeOcclusionMask, QueryTriggerInteraction.Ignore))
            {
                return true;
            }

            if (targetNode == null || targetNode.stalkerInstance == null || hit.transform == null)
            {
                return false;
            }

            Transform stalkerTransform = targetNode.stalkerInstance.transform;
            return hit.transform == stalkerTransform || hit.transform.IsChildOf(stalkerTransform);
        }

        private void OccupyNode(StalkerNode node)
        {
            if (node == null || node.nodeTransform == null || stalkerSilhouettePrefab == null)
            {
                return;
            }

            if (node.stalkerInstance == null)
            {
                node.stalkerInstance = Instantiate(
                    stalkerSilhouettePrefab,
                    node.nodeTransform.position,
                    node.nodeTransform.rotation,
                    node.nodeTransform);
            }
            else
            {
                Transform stalkerTransform = node.stalkerInstance.transform;
                stalkerTransform.SetPositionAndRotation(node.nodeTransform.position, node.nodeTransform.rotation);
                stalkerTransform.SetParent(node.nodeTransform, true);
                node.stalkerInstance.SetActive(true);
            }

            if (node.stalkerInstance == null)
            {
                return;
            }

            node.isOccupied = true;
            node.gazeDuration = 0.0f;
            AudioClip spawnClip = UnityEngine.Random.value < 0.5f ? rustleSFX : whisperSFX;
            PlaySpatialOneShot(spawnClip, node.nodeTransform.position);
        }

        private static void ReleaseNode(StalkerNode node)
        {
            if (node == null)
            {
                return;
            }

            node.isOccupied = false;
            node.gazeDuration = 0.0f;
            if (node.stalkerInstance != null)
            {
                node.stalkerInstance.SetActive(false);
            }
        }

        private void RebuildNodeCache()
        {
            for (int index = 0; index < stalkerNodes.Count; index++)
            {
                StalkerNode oldNode = stalkerNodes[index];
                if (oldNode != null && oldNode.stalkerInstance != null)
                {
                    Destroy(oldNode.stalkerInstance);
                }
            }

            stalkerNodes.Clear();
            if (forestNodeTransforms == null)
            {
                return;
            }

            for (int index = 0; index < forestNodeTransforms.Count; index++)
            {
                Transform nodeTransform = forestNodeTransforms[index];
                if (nodeTransform == null || ContainsNodeTransform(nodeTransform))
                {
                    continue;
                }

                stalkerNodes.Add(new StalkerNode
                {
                    nodeTransform = nodeTransform,
                    isOccupied = false,
                    proximityToBooth = guardBoothTransform != null
                        ? Vector3.Distance(nodeTransform.position, guardBoothTransform.position)
                        : float.PositiveInfinity
                });
            }
        }

        private bool ContainsNodeTransform(Transform nodeTransform)
        {
            for (int index = 0; index < stalkerNodes.Count; index++)
            {
                StalkerNode node = stalkerNodes[index];
                if (node != null && node.nodeTransform == nodeTransform)
                {
                    return true;
                }
            }

            return false;
        }

        private void CachePlayerCamera()
        {
            if (playerCamera == null)
            {
                playerCamera = Camera.main;
            }
        }

        private void CacheGazeThreshold()
        {
            gazeDotThreshold = Mathf.Cos(gazeDetectionAngle * Mathf.Deg2Rad);
        }

        private void ConfigureAudioSource()
        {
            if (forestAudioSource != null)
            {
                forestAudioSource.spatialBlend = 1.0f;
            }
        }

        private void PlaySpatialOneShot(AudioClip clip, Vector3 position)
        {
            if (forestAudioSource == null || clip == null)
            {
                return;
            }

            forestAudioSource.transform.position = position;
            forestAudioSource.PlayOneShot(clip);
        }

        private void StartWhisperLoop()
        {
            if (forestAudioSource == null || whisperSFX == null)
            {
                return;
            }

            forestAudioSource.clip = whisperSFX;
            forestAudioSource.loop = true;
            if (!forestAudioSource.isPlaying)
            {
                forestAudioSource.Play();
            }
        }

        private void StopWhisperLoop()
        {
            if (forestAudioSource == null)
            {
                return;
            }

            if (forestAudioSource.loop && forestAudioSource.clip == whisperSFX)
            {
                forestAudioSource.Stop();
                forestAudioSource.clip = null;
            }

            forestAudioSource.loop = false;
        }

        private void ResetAllGazeTimers()
        {
            for (int index = 0; index < stalkerNodes.Count; index++)
            {
                StalkerNode node = stalkerNodes[index];
                if (node != null)
                {
                    node.gazeDuration = 0.0f;
                }
            }
        }

        private void SubscribeToEvents()
        {
            if (eventsSubscribed)
            {
                return;
            }

            GameStateManager.OnPowerCut += HandlePowerCut;
            GameStateManager.OnPowerRestored += HandlePowerRestored;
            RuntimeAnomalyManager.OnAnomalySpawned += HandleAnomalySpawned;
            eventsSubscribed = true;
        }

        private void UnsubscribeFromEvents()
        {
            if (!eventsSubscribed)
            {
                return;
            }

            GameStateManager.OnPowerCut -= HandlePowerCut;
            GameStateManager.OnPowerRestored -= HandlePowerRestored;
            RuntimeAnomalyManager.OnAnomalySpawned -= HandleAnomalySpawned;
            eventsSubscribed = false;
        }

        private void OnValidate()
        {
            gazeDetectionAngle = Mathf.Clamp(gazeDetectionAngle, 0.1f, 90.0f);
            gazeTimeThreshold = Mathf.Max(0.01f, gazeTimeThreshold);
            normalSpawnInterval = Mathf.Max(MinimumInterval, normalSpawnInterval);
            blackoutSpawnInterval = Mathf.Max(MinimumInterval, blackoutSpawnInterval);
            closerRespawnDelayMin = Mathf.Max(0.0f, closerRespawnDelayMin);
            closerRespawnDelayMax = Mathf.Max(closerRespawnDelayMin, closerRespawnDelayMax);
            CacheGazeThreshold();
            ConfigureAudioSource();
        }

        private void OnDrawGizmos()
        {
            if (forestNodeTransforms == null)
            {
                return;
            }

            for (int index = 0; index < forestNodeTransforms.Count; index++)
            {
                Transform nodeTransform = forestNodeTransforms[index];
                if (nodeTransform == null)
                {
                    continue;
                }

                StalkerNode runtimeNode = FindNode(nodeTransform);
                bool isOccupied = runtimeNode != null && runtimeNode.isOccupied;
                if (!isOccupied)
                {
                    Gizmos.color = Color.green;
                    Gizmos.DrawWireSphere(nodeTransform.position, GizmoNodeRadius);
                    continue;
                }

                Gizmos.color = Color.red;
                Gizmos.DrawSphere(nodeTransform.position, GizmoNodeRadius);
                if (guardBoothTransform != null)
                {
                    Vector3 towardBooth = guardBoothTransform.position - nodeTransform.position;
                    if (towardBooth.sqrMagnitude > MinimumDistanceSqr)
                    {
                        Gizmos.DrawRay(nodeTransform.position, towardBooth.normalized * GizmoDirectionLength);
                    }
                }
            }
        }

        private StalkerNode FindNode(Transform nodeTransform)
        {
            for (int index = 0; index < stalkerNodes.Count; index++)
            {
                StalkerNode node = stalkerNodes[index];
                if (node != null && node.nodeTransform == nodeTransform)
                {
                    return node;
                }
            }

            return null;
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
    }
}
