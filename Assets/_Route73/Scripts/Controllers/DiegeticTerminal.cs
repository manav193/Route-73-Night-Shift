using System;
using System.Collections;
using Route73.Core;
using UnityEngine;

namespace Route73.Controllers
{
    /// <summary>Camera focus states for the physical CRT terminal.</summary>
    public enum TerminalState
    {
        Unfocused,
        TransitioningToFocus,
        Focused,
        TransitioningToUnfocus
    }

    /// <summary>Focuses the player camera on the diegetic terminal and exposes its OS UI.</summary>
    [DisallowMultipleComponent]
    public sealed class DiegeticTerminal : MonoBehaviour, IInteractable
    {
        [SerializeField] private Transform cameraTargetPoint;
        [SerializeField] private Camera mainCamera;
        [SerializeField] private MonoBehaviour playerControllerScript;
        [SerializeField] private CanvasGroup terminalOSCanvasGroup;
        [SerializeField] private AudioSource terminalAudioSource;
        [SerializeField] private AudioClip powerOnSFX;
        [SerializeField] private AudioClip exitSFX;
        [SerializeField, Min(0.01f)] private float transitionSpeed = 5.0f;
        [SerializeField, Range(1.0f, 179.0f)] private float targetFOV = 40.0f;
        [SerializeField] private AnimationCurve transitionCurve = AnimationCurve.EaseInOut(0, 0, 1, 1);
        [SerializeField, Min(0.1f)] private float maxReachDistance = 2.5f;

        private Coroutine activeTransitionCoroutine;
        private Vector3 originalCameraPosition;
        private Quaternion originalCameraRotation;
        private float originalFOV;
        private bool terminalPowered = true;
        private bool eventsSubscribed;

        /// <summary>Raised when camera focus begins.</summary>
        public static event Action OnTerminalFocusStarted;

        /// <summary>Raised when camera focus completes.</summary>
        public static event Action OnTerminalFocusAchieved;

        /// <summary>Raised when the player returns to first-person view.</summary>
        public static event Action OnTerminalExited;

        /// <summary>Gets the terminal focus state.</summary>
        public TerminalState CurrentState { get; private set; } = TerminalState.Unfocused;

        private void Awake()
        {
            if (mainCamera == null)
            {
                mainCamera = Camera.main;
            }

            if (terminalOSCanvasGroup != null)
            {
                terminalOSCanvasGroup.alpha = 0.0f;
                terminalOSCanvasGroup.interactable = false;
                terminalOSCanvasGroup.blocksRaycasts = false;
            }
        }

        private void OnEnable()
        {
            if (!eventsSubscribed)
            {
                GameStateManager.OnPowerCut += HandlePowerCut;
                GameStateManager.OnPowerRestored += HandlePowerRestored;
                eventsSubscribed = true;
            }
        }

        private void OnDisable()
        {
            Unsubscribe();
            StopTransition();
            RestoreImmediate();
        }

        private void OnDestroy()
        {
            Unsubscribe();
        }

        private void Update()
        {
            if (CurrentState == TerminalState.Focused && Input.GetKeyDown(KeyCode.Escape))
            {
                BeginUnfocus();
            }
        }

        /// <inheritdoc />
        public bool CanInteract()
        {
            if (!terminalPowered || CurrentState != TerminalState.Unfocused ||
                mainCamera == null || cameraTargetPoint == null)
            {
                return false;
            }

            return (mainCamera.transform.position - transform.position).sqrMagnitude <=
                   maxReachDistance * maxReachDistance;
        }

        /// <inheritdoc />
        public string GetInteractionPrompt()
        {
            return terminalPowered ? "Press [E] to Boot Terminal OS" : "[POWER CUT] Terminal Offline";
        }

        /// <inheritdoc />
        public void Interact()
        {
            if (!CanInteract())
            {
                return;
            }

            originalCameraPosition = mainCamera.transform.position;
            originalCameraRotation = mainCamera.transform.rotation;
            originalFOV = mainCamera.fieldOfView;
            CurrentState = TerminalState.TransitioningToFocus;
            InvokeSafely(OnTerminalFocusStarted);
            PlayOneShot(powerOnSFX);
            StopTransition();
            activeTransitionCoroutine = StartCoroutine(FocusRoutine(true));
        }

        /// <summary>Begins returning the camera from terminal focus.</summary>
        public void BeginUnfocus()
        {
            if (CurrentState != TerminalState.Focused)
            {
                return;
            }

            CurrentState = TerminalState.TransitioningToUnfocus;
            PlayOneShot(exitSFX);
            StopTransition();
            activeTransitionCoroutine = StartCoroutine(FocusRoutine(false));
        }

        private IEnumerator FocusRoutine(bool focus)
        {
            Vector3 startPosition = mainCamera.transform.position;
            Quaternion startRotation = mainCamera.transform.rotation;
            float startFOV = mainCamera.fieldOfView;
            Vector3 endPosition = focus ? cameraTargetPoint.position : originalCameraPosition;
            Quaternion endRotation = focus ? cameraTargetPoint.rotation : originalCameraRotation;
            float endFOV = focus ? targetFOV : originalFOV;
            float progress = 0.0f;

            if (playerControllerScript != null)
            {
                playerControllerScript.enabled = false;
            }

            while (progress < 1.0f && mainCamera != null)
            {
                progress = Mathf.Min(1.0f, progress + Time.unscaledDeltaTime * transitionSpeed);
                float eased = transitionCurve != null ? transitionCurve.Evaluate(progress) : progress;
                mainCamera.transform.SetPositionAndRotation(
                    Vector3.LerpUnclamped(startPosition, endPosition, eased),
                    Quaternion.SlerpUnclamped(startRotation, endRotation, eased));
                mainCamera.fieldOfView = Mathf.LerpUnclamped(startFOV, endFOV, eased);
                yield return null;
            }

            activeTransitionCoroutine = null;
            if (focus)
            {
                CurrentState = TerminalState.Focused;
                SetCanvasVisible(true);
                Cursor.lockState = CursorLockMode.None;
                Cursor.visible = true;
                InvokeSafely(OnTerminalFocusAchieved);
            }
            else
            {
                CurrentState = TerminalState.Unfocused;
                SetCanvasVisible(false);
                if (playerControllerScript != null)
                {
                    playerControllerScript.enabled = true;
                }

                Cursor.lockState = CursorLockMode.Locked;
                Cursor.visible = false;
                InvokeSafely(OnTerminalExited);
            }
        }

        private void HandlePowerCut()
        {
            terminalPowered = false;
            if (CurrentState != TerminalState.Unfocused)
            {
                StopTransition();
                RestoreImmediate();
                InvokeSafely(OnTerminalExited);
            }
        }

        private void HandlePowerRestored()
        {
            terminalPowered = true;
        }

        private void RestoreImmediate()
        {
            bool wasFocusedOrTransitioning = CurrentState != TerminalState.Unfocused;
            if (mainCamera != null && wasFocusedOrTransitioning)
            {
                mainCamera.transform.SetPositionAndRotation(originalCameraPosition, originalCameraRotation);
                mainCamera.fieldOfView = originalFOV;
            }

            CurrentState = TerminalState.Unfocused;
            SetCanvasVisible(false);
            if (playerControllerScript != null)
            {
                playerControllerScript.enabled = true;
            }

            if (wasFocusedOrTransitioning)
            {
                Cursor.lockState = CursorLockMode.Locked;
                Cursor.visible = false;
            }
        }

        private void SetCanvasVisible(bool visible)
        {
            if (terminalOSCanvasGroup == null)
            {
                return;
            }

            terminalOSCanvasGroup.alpha = visible ? 1.0f : 0.0f;
            terminalOSCanvasGroup.interactable = visible;
            terminalOSCanvasGroup.blocksRaycasts = visible;
        }

        private void StopTransition()
        {
            if (activeTransitionCoroutine != null)
            {
                StopCoroutine(activeTransitionCoroutine);
                activeTransitionCoroutine = null;
            }
        }

        private void PlayOneShot(AudioClip clip)
        {
            if (terminalAudioSource != null && clip != null)
            {
                terminalAudioSource.PlayOneShot(clip);
            }
        }

        private void Unsubscribe()
        {
            if (!eventsSubscribed)
            {
                return;
            }

            GameStateManager.OnPowerCut -= HandlePowerCut;
            GameStateManager.OnPowerRestored -= HandlePowerRestored;
            eventsSubscribed = false;
        }

        private void InvokeSafely(Action handler)
        {
            try
            {
                handler?.Invoke();
            }
            catch (Exception exception)
            {
                Debug.LogException(exception, this);
            }
        }
    }
}
