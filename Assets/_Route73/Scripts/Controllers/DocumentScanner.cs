using System;
using System.Collections;
using Route73.Core;
using Route73.Data;
using Route73.Environment;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Route73.Controllers
{
    /// <summary>
    /// Presents driver credentials at the Guard Booth inspection desk, controls
    /// UV watermark inspection, and submits approve or quarantine decisions.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class DocumentScanner : MonoBehaviour
    {
        private const float MinimumTransitionDuration = 0.01f;
        private const float PoweredDocumentAlpha = 1.0f;
        private const float UnpoweredDocumentAlpha = 0.22f;

        private static readonly int UVOpacityProperty = Shader.PropertyToID("_UVOpacity");
        private static readonly int EmissionColorProperty = Shader.PropertyToID("_EmissionColor");
        private static readonly int BaseColorProperty = Shader.PropertyToID("_BaseColor");

        [Header("Document UI / Mesh References")]
        [SerializeField] private Image driverPhotoDisplay;
        [SerializeField] private Image uvWatermarkDisplay;
        [SerializeField] private TextMeshProUGUI driverNameText;
        [SerializeField] private TextMeshProUGUI permitNumberText;
        [SerializeField] private TextMeshProUGUI idNumberText;
        [SerializeField] private TextMeshProUGUI thermalTempText;
        [SerializeField] private GameObject documentContainer;
        [SerializeField] private CanvasGroup documentCanvasGroup;

        [Header("UV Blacklight Configuration")]
        [SerializeField] private Light uvTorchLight;
        [SerializeField] private Material uvWatermarkMaterial;
        [SerializeField] private Color uvActiveColor = new Color(0.6f, 0.0f, 1.0f, 1.0f);
        [SerializeField, Min(MinimumTransitionDuration)] private float uvFadeDuration = 0.2f;

        [Header("Document Motion")]
        [SerializeField, Min(MinimumTransitionDuration)] private float documentSlideDuration = 0.25f;
        [SerializeField] private Vector3 hiddenDocumentOffset = new Vector3(0.0f, -80.0f, 0.0f);

        [Header("Player Input")]
        [SerializeField] private bool allowKeyboardUVToggle = true;
        [SerializeField] private bool isPlayerAtDesk = true;

        [Header("Audio References")]
        [SerializeField] private AudioSource documentAudioSource;
        [SerializeField] private AudioClip paperSlideSFX;
        [SerializeField] private AudioClip uvToggleSFX;
        [SerializeField] private AudioClip approveSwitchSFX;
        [SerializeField] private AudioClip denySwitchSFX;

        private DriverData currentDriverData;
        private Coroutine uvFadeCoroutine;
        private Coroutine documentSlideCoroutine;
        private Vector3 visibleDocumentLocalPosition;
        private float currentUVIntensity;
        private bool isUVActive;
        private bool isPowerCutActive;
        private bool decisionSubmitted;
        private bool eventsSubscribed;
        private bool documentPositionCached;

        /// <summary>
        /// Raised after an inspection decision. True means approved; false means denied.
        /// </summary>
        public static event Action<bool, DriverData> OnDriverDecisionMade;

        /// <summary>Raised whenever the UV torch changes between its on and off states.</summary>
        public static event Action<bool> OnUVToggleChanged;

        /// <summary>Gets the driver profile currently displayed at the desk.</summary>
        public DriverData CurrentDriverData => currentDriverData;

        /// <summary>Gets whether the UV inspection torch is currently active.</summary>
        public bool IsUVActive => isUVActive;

        private void Awake()
        {
            CacheDocumentPresentationState();
            ConfigureUVPresentation();
            SetUVState(false, false, true);
        }

        private void OnEnable()
        {
            SubscribeToEvents();
            isPowerCutActive = GameStateManager.Instance != null &&
                               GameStateManager.Instance.CurrentState == GameState.PowerOutage;
            ApplyDocumentPowerState();
        }

        private void OnDisable()
        {
            UnsubscribeFromEvents();

            if (uvFadeCoroutine != null)
            {
                StopCoroutine(uvFadeCoroutine);
                uvFadeCoroutine = null;
            }

            if (documentSlideCoroutine != null)
            {
                StopCoroutine(documentSlideCoroutine);
                documentSlideCoroutine = null;
            }

            SetUVState(false, false, true);
        }

        private void OnDestroy()
        {
            UnsubscribeFromEvents();
        }

        private void Update()
        {
            if (allowKeyboardUVToggle && isPlayerAtDesk && currentDriverData != null &&
                documentContainer != null && documentContainer.activeInHierarchy &&
                Input.GetKeyDown(KeyCode.F))
            {
                ToggleUVLight();
            }
        }

        /// <summary>
        /// Populates and presents the inspection documents for an arriving driver.
        /// </summary>
        /// <param name="data">Driver data to display.</param>
        public void PopulateDriverDocuments(DriverData data)
        {
            if (data == null)
            {
                Debug.LogError("Cannot populate inspection documents with null DriverData.", this);
                ClearDocumentFields();
                return;
            }

            currentDriverData = data;
            decisionSubmitted = false;

            SetText(driverNameText, data.driverName);
            SetText(permitNumberText, data.permitNumber);
            SetText(idNumberText, data.licensePlate);
            if (thermalTempText != null)
            {
                thermalTempText.SetText("{0:0.0} °C", data.bodyTemperature);
            }

            if (driverPhotoDisplay != null)
            {
                driverPhotoDisplay.sprite = data.photoSprite;
                driverPhotoDisplay.enabled = data.photoSprite != null;
            }

            if (uvWatermarkDisplay != null)
            {
                uvWatermarkDisplay.sprite = data.uvWatermarkSprite;
                uvWatermarkDisplay.enabled = data.uvWatermarkSprite != null;
            }

            ResetDocumentPosition();
            if (documentContainer != null)
            {
                documentContainer.SetActive(true);
            }

            ApplyDocumentPowerState();
            SetUVState(false, true, true);
            PlayOneShot(paperSlideSFX);
        }

        /// <summary>
        /// Toggles the physical UV torch and smoothly fades the security watermark.
        /// </summary>
        public void ToggleUVLight()
        {
            if (!isActiveAndEnabled || currentDriverData == null || isPowerCutActive)
            {
                return;
            }

            SetUVState(!isUVActive, true, false);
            PlayOneShot(uvToggleSFX);
        }

        /// <summary>Approves the displayed driver and raises the highway barrier.</summary>
        public void ApproveDriver()
        {
            if (!CanSubmitDecision())
            {
                return;
            }

            HighwayApproachController highwayController = HighwayApproachController.Instance;
            if (highwayController == null)
            {
                Debug.LogError("Cannot approve the driver because no HighwayApproachController is active.", this);
                return;
            }

            PlayOneShot(approveSwitchSFX);
            highwayController.RaiseBarrier();
            decisionSubmitted = true;
            InvokeDriverDecisionSafely(true, currentDriverData);
            PlayOneShot(paperSlideSFX);
            HideDocuments();
        }

        /// <summary>Denies the displayed driver and locks the highway barrier for quarantine.</summary>
        public void DenyDriver()
        {
            if (!CanSubmitDecision())
            {
                return;
            }

            HighwayApproachController highwayController = HighwayApproachController.Instance;
            if (highwayController == null)
            {
                Debug.LogError("Cannot quarantine the driver because no HighwayApproachController is active.", this);
                return;
            }

            PlayOneShot(denySwitchSFX);
            highwayController.LockBarrierDown();
            decisionSubmitted = true;
            InvokeDriverDecisionSafely(false, currentDriverData);
            PlayOneShot(paperSlideSFX);
            HideDocuments();
        }

        /// <summary>Sets whether keyboard UV input is currently allowed at the inspection desk.</summary>
        /// <param name="playerAtDesk">True while the player is positioned at the desk.</param>
        public void SetPlayerAtDesk(bool playerAtDesk)
        {
            isPlayerAtDesk = playerAtDesk;
            if (!isPlayerAtDesk && isUVActive)
            {
                SetUVState(false, true, false);
            }
        }

        private bool CanSubmitDecision()
        {
            if (currentDriverData == null)
            {
                Debug.LogWarning("There is no driver document awaiting a decision.", this);
                return false;
            }

            if (decisionSubmitted)
            {
                Debug.LogWarning("A decision has already been submitted for the current driver.", this);
                return false;
            }

            return true;
        }

        private void SetUVState(bool active, bool notifyListeners, bool immediate)
        {
            bool stateChanged = isUVActive != active;
            isUVActive = active;

            if (uvTorchLight != null)
            {
                uvTorchLight.enabled = active;
                uvTorchLight.color = uvActiveColor;
            }

            if (uvFadeCoroutine != null)
            {
                StopCoroutine(uvFadeCoroutine);
                uvFadeCoroutine = null;
            }

            float targetIntensity = active ? 1.0f : 0.0f;
            if (immediate || !isActiveAndEnabled)
            {
                ApplyUVIntensity(targetIntensity);
            }
            else
            {
                uvFadeCoroutine = StartCoroutine(FadeUVRoutine(targetIntensity));
            }

            if (notifyListeners && stateChanged)
            {
                InvokeUVToggleSafely(active);
            }
        }

        private IEnumerator FadeUVRoutine(float targetIntensity)
        {
            float startingIntensity = currentUVIntensity;
            float elapsed = 0.0f;

            while (elapsed < uvFadeDuration && isActiveAndEnabled)
            {
                elapsed += Time.unscaledDeltaTime;
                float progress = Mathf.Clamp01(elapsed / uvFadeDuration);
                ApplyUVIntensity(Mathf.SmoothStep(startingIntensity, targetIntensity, progress));
                yield return null;
            }

            ApplyUVIntensity(targetIntensity);
            uvFadeCoroutine = null;
        }

        private void ApplyUVIntensity(float intensity)
        {
            currentUVIntensity = Mathf.Clamp01(intensity);

            if (uvWatermarkMaterial != null)
            {
                if (uvWatermarkMaterial.HasProperty(UVOpacityProperty))
                {
                    uvWatermarkMaterial.SetFloat(UVOpacityProperty, currentUVIntensity);
                }

                Color emissionColor = new Color(
                    uvActiveColor.r * currentUVIntensity,
                    uvActiveColor.g * currentUVIntensity,
                    uvActiveColor.b * currentUVIntensity,
                    currentUVIntensity);
                if (uvWatermarkMaterial.HasProperty(EmissionColorProperty))
                {
                    uvWatermarkMaterial.SetColor(EmissionColorProperty, emissionColor);
                }

                if (uvWatermarkMaterial.HasProperty(BaseColorProperty))
                {
                    uvWatermarkMaterial.SetColor(BaseColorProperty, emissionColor);
                }
            }

            if (uvWatermarkDisplay != null)
            {
                Color displayColor = uvActiveColor;
                displayColor.a = currentUVIntensity;
                uvWatermarkDisplay.color = displayColor;
            }
        }

        private void HideDocuments()
        {
            SetUVState(false, true, false);

            if (documentContainer == null)
            {
                currentDriverData = null;
                return;
            }

            if (documentSlideCoroutine != null)
            {
                StopCoroutine(documentSlideCoroutine);
            }

            documentSlideCoroutine = StartCoroutine(HideDocumentsRoutine());
        }

        private IEnumerator HideDocumentsRoutine()
        {
            Transform documentTransform = documentContainer.transform;
            Vector3 startingPosition = documentTransform.localPosition;
            Vector3 targetPosition = visibleDocumentLocalPosition + hiddenDocumentOffset;
            float elapsed = 0.0f;

            while (elapsed < documentSlideDuration && documentContainer != null)
            {
                elapsed += Time.unscaledDeltaTime;
                float progress = Mathf.Clamp01(elapsed / documentSlideDuration);
                documentTransform.localPosition = Vector3.LerpUnclamped(
                    startingPosition,
                    targetPosition,
                    Mathf.SmoothStep(0.0f, 1.0f, progress));
                yield return null;
            }

            if (documentContainer != null)
            {
                documentContainer.SetActive(false);
                documentTransform.localPosition = visibleDocumentLocalPosition;
            }

            currentDriverData = null;
            documentSlideCoroutine = null;
        }

        private void HandleVehicleArrivedAtBooth(DriverData driverData)
        {
            PopulateDriverDocuments(driverData);
        }

        private void HandlePowerCut()
        {
            isPowerCutActive = true;
            SetUVState(false, true, true);
            ApplyDocumentPowerState();
        }

        private void HandlePowerRestored()
        {
            isPowerCutActive = false;
            ApplyDocumentPowerState();
        }

        private void ApplyDocumentPowerState()
        {
            if (documentCanvasGroup != null)
            {
                documentCanvasGroup.alpha = isPowerCutActive
                    ? UnpoweredDocumentAlpha
                    : PoweredDocumentAlpha;
            }
        }

        private void CacheDocumentPresentationState()
        {
            if (documentContainer == null)
            {
                return;
            }

            visibleDocumentLocalPosition = documentContainer.transform.localPosition;
            documentPositionCached = true;

            if (documentCanvasGroup == null)
            {
                documentCanvasGroup = documentContainer.GetComponent<CanvasGroup>();
                if (documentCanvasGroup == null)
                {
                    documentCanvasGroup = documentContainer.AddComponent<CanvasGroup>();
                }
            }
        }

        private void ResetDocumentPosition()
        {
            if (documentSlideCoroutine != null)
            {
                StopCoroutine(documentSlideCoroutine);
                documentSlideCoroutine = null;
            }

            if (!documentPositionCached)
            {
                CacheDocumentPresentationState();
            }

            if (documentContainer != null && documentPositionCached)
            {
                documentContainer.transform.localPosition = visibleDocumentLocalPosition;
            }
        }

        private void ConfigureUVPresentation()
        {
            if (uvWatermarkDisplay != null && uvWatermarkMaterial != null)
            {
                uvWatermarkDisplay.material = uvWatermarkMaterial;
            }

            if (uvTorchLight != null)
            {
                uvTorchLight.color = uvActiveColor;
            }
        }

        private void ClearDocumentFields()
        {
            currentDriverData = null;
            decisionSubmitted = false;
            SetText(driverNameText, string.Empty);
            SetText(permitNumberText, string.Empty);
            SetText(idNumberText, string.Empty);
            SetText(thermalTempText, string.Empty);

            if (driverPhotoDisplay != null)
            {
                driverPhotoDisplay.sprite = null;
                driverPhotoDisplay.enabled = false;
            }

            if (uvWatermarkDisplay != null)
            {
                uvWatermarkDisplay.sprite = null;
                uvWatermarkDisplay.enabled = false;
            }

            SetUVState(false, false, true);
        }

        private static void SetText(TextMeshProUGUI textField, string value)
        {
            if (textField != null)
            {
                textField.text = value ?? string.Empty;
            }
        }

        private void PlayOneShot(AudioClip clip)
        {
            if (documentAudioSource != null && clip != null)
            {
                documentAudioSource.PlayOneShot(clip);
            }
        }

        private void SubscribeToEvents()
        {
            if (eventsSubscribed)
            {
                return;
            }

            HighwayApproachController.OnVehicleArrivedAtBooth += HandleVehicleArrivedAtBooth;
            GameStateManager.OnPowerCut += HandlePowerCut;
            GameStateManager.OnPowerRestored += HandlePowerRestored;
            eventsSubscribed = true;
        }

        private void UnsubscribeFromEvents()
        {
            if (!eventsSubscribed)
            {
                return;
            }

            HighwayApproachController.OnVehicleArrivedAtBooth -= HandleVehicleArrivedAtBooth;
            GameStateManager.OnPowerCut -= HandlePowerCut;
            GameStateManager.OnPowerRestored -= HandlePowerRestored;
            eventsSubscribed = false;
        }

        private void OnValidate()
        {
            uvFadeDuration = Mathf.Max(MinimumTransitionDuration, uvFadeDuration);
            documentSlideDuration = Mathf.Max(MinimumTransitionDuration, documentSlideDuration);

            if (uvTorchLight != null)
            {
                uvTorchLight.color = uvActiveColor;
            }
        }

        private void InvokeDriverDecisionSafely(bool approved, DriverData driverData)
        {
            try
            {
                OnDriverDecisionMade?.Invoke(approved, driverData);
            }
            catch (Exception exception)
            {
                Debug.LogException(exception, this);
            }
        }

        private void InvokeUVToggleSafely(bool active)
        {
            try
            {
                OnUVToggleChanged?.Invoke(active);
            }
            catch (Exception exception)
            {
                Debug.LogException(exception, this);
            }
        }
    }
}
