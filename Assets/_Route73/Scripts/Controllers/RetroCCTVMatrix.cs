using System;
using System.Collections;
using System.Collections.Generic;
using Route73.Core;
using Route73.Data;
using RuntimeAnomalyManager = Route73.Managers.AnomalyManager;
using UnityEngine;

namespace Route73.Controllers
{
    /// <summary>
    /// Defines one physical camera channel in the Guard Booth CCTV matrix.
    /// </summary>
    [Serializable]
    public sealed class CCTVChannel
    {
        /// <summary>The physical scene camera assigned to this channel.</summary>
        public Camera cameraComponent;

        /// <summary>The channel title displayed on the CRT overlay.</summary>
        public string channelName;

        /// <summary>Optional transform describing the camera's installation location.</summary>
        public Transform cameraLocationTransform;

        /// <summary>Whether an active anomaly currently intersects this camera's frustum.</summary>
        public bool isCoveringAnomaly;
    }

    /// <summary>
    /// Controls four manually refreshed CCTV channels, CRT distortion, switch audio,
    /// anomaly interference, and blackout behavior.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class RetroCCTVMatrix : MonoBehaviour
    {
        private const int RequiredChannelCount = 4;
        private const float SwitchBurstDuration = 0.1f;
        private const float MinimumRefreshRate = 1.0f;
        private const float DefaultStaticIntensity = 0.04f;
        private const float DefaultGlitchAmount = 0.0f;
        private const float DefaultScanlineSpeed = 1.0f;
        private const float GlitchedScanlineSpeed = 2.4f;
        private const float MinimumPulseInterval = 0.06f;
        private const float MaximumPulseInterval = 0.18f;

        private static readonly int StaticIntensityProperty = Shader.PropertyToID("_StaticIntensity");
        private static readonly int GlitchAmountProperty = Shader.PropertyToID("_GlitchAmount");
        private static readonly int ScanlineSpeedProperty = Shader.PropertyToID("_ScanlineSpeed");

        [Header("CCTV Channels (Exactly 4)")]
        [SerializeField] private List<CCTVChannel> cctvChannels = new List<CCTVChannel>(RequiredChannelCount);

        [Header("CRT Output")]
        [SerializeField] private RenderTexture sharedRenderTexture;
        [SerializeField] private Material crtScreenMaterial;
        [SerializeField] private TextMesh channelTitleText;

        [Header("CCTV Audio")]
        [SerializeField] private AudioSource cctvAudioSource;
        [SerializeField] private AudioClip cameraSwitchSFX;
        [SerializeField] private AudioClip staticBurstSFX;
        [SerializeField] private AudioClip humLoopSFX;

        [Header("Refresh Configuration")]
        [SerializeField, Min(MinimumRefreshRate)] private float normalRefreshRate = 30.0f;
        [SerializeField, Min(MinimumRefreshRate)] private float glitchedRefreshRate = 12.0f;

        [Header("Interference Configuration")]
        [SerializeField, Range(0.0f, 1.0f)] private float anomalyStaticMinimum = 0.25f;
        [SerializeField, Range(0.0f, 1.0f)] private float anomalyStaticMaximum = 0.7f;
        [SerializeField, Range(0.0f, 1.0f)] private float anomalyGlitchMaximum = 0.85f;
        [SerializeField, Range(1.0f, 2.0f)] private float anomalyHumMultiplier = 1.35f;

        private int activeChannelIndex = -1;
        private float renderAccumulator;
        private float currentStaticIntensity = DefaultStaticIntensity;
        private float baseAudioVolume = 1.0f;
        private bool isPowerCutActive;
        private bool isSwitchBurstActive;
        private bool eventsSubscribed;
        private Coroutine interferenceCoroutine;
        private Coroutine switchBurstCoroutine;

        /// <summary>Raised with the channel index and title after a successful channel switch.</summary>
        public static event Action<int, string> OnCCTVSwitched;

        /// <summary>Raised whenever the normalized CRT interference intensity changes.</summary>
        public static event Action<float> OnCCTVInterferenceChanged;

        /// <summary>Gets the zero-based index of the active channel, or -1 when none is active.</summary>
        public int ActiveChannelIndex => activeChannelIndex;

        private void Awake()
        {
            EnsureFourChannels();
            DisableAllCameraFeeds();
            InitializeMaterial();

            if (cctvAudioSource != null)
            {
                baseAudioVolume = cctvAudioSource.volume;
                cctvAudioSource.spatialBlend = 1.0f;
            }
        }

        private void OnEnable()
        {
            SubscribeToEvents();
            isPowerCutActive = GameStateManager.Instance != null &&
                               GameStateManager.Instance.CurrentState == GameState.PowerOutage;

            if (isPowerCutActive)
            {
                DisableAllCameraFeeds();
                SetStaticIntensity(1.0f);
                SetMaterialFloat(GlitchAmountProperty, 1.0f);
                SetMaterialFloat(ScanlineSpeedProperty, GlitchedScanlineSpeed);
                PlayStaticLoop();
            }
            else
            {
                AttachActiveCameraFeed();
                PlayHumLoop();
            }

            if (interferenceCoroutine == null)
            {
                interferenceCoroutine = StartCoroutine(ApplyAnomalyInterference());
            }
        }

        private void Start()
        {
            if (activeChannelIndex < 0 && cctvChannels.Count > 0)
            {
                SwitchChannel(0);
            }
        }

        private void OnDisable()
        {
            UnsubscribeFromEvents();

            if (interferenceCoroutine != null)
            {
                StopCoroutine(interferenceCoroutine);
                interferenceCoroutine = null;
            }

            if (switchBurstCoroutine != null)
            {
                StopCoroutine(switchBurstCoroutine);
                switchBurstCoroutine = null;
            }

            isSwitchBurstActive = false;
            DisableAllCameraFeeds();
            StopLoopingAudio();
            ResetMaterialState();
        }

        private void OnDestroy()
        {
            UnsubscribeFromEvents();
        }

        private void Update()
        {
            if (isPowerCutActive || !TryGetActiveChannel(out CCTVChannel activeChannel) ||
                activeChannel.cameraComponent == null || sharedRenderTexture == null)
            {
                return;
            }

            float refreshRate = activeChannel.isCoveringAnomaly
                ? glitchedRefreshRate
                : normalRefreshRate;
            float refreshInterval = 1.0f / Mathf.Max(MinimumRefreshRate, refreshRate);
            renderAccumulator += Time.unscaledDeltaTime;

            if (renderAccumulator < refreshInterval)
            {
                return;
            }

            renderAccumulator %= refreshInterval;
            activeChannel.cameraComponent.Render();
        }

        /// <summary>
        /// Switches the CRT output to the requested zero-based CCTV channel.
        /// </summary>
        /// <param name="channelIndex">Index of the channel to activate, from 0 through 3.</param>
        public void SwitchChannel(int channelIndex)
        {
            if (!isActiveAndEnabled)
            {
                Debug.LogWarning("Cannot switch CCTV channels while the matrix is inactive.", this);
                return;
            }

            if (channelIndex < 0 || channelIndex >= cctvChannels.Count)
            {
                Debug.LogError("CCTV channel index is outside the configured four-channel matrix.", this);
                return;
            }

            CCTVChannel nextChannel = cctvChannels[channelIndex];
            if (nextChannel == null || nextChannel.cameraComponent == null)
            {
                Debug.LogError("The requested CCTV channel has no camera assigned.", this);
                return;
            }

            if (activeChannelIndex >= 0 && activeChannelIndex < cctvChannels.Count)
            {
                CCTVChannel previousChannel = cctvChannels[activeChannelIndex];
                if (previousChannel != null && previousChannel.cameraComponent != null)
                {
                    previousChannel.cameraComponent.targetTexture = null;
                    previousChannel.cameraComponent.enabled = false;
                }
            }

            activeChannelIndex = channelIndex;
            renderAccumulator = 0.0f;
            nextChannel.cameraComponent.enabled = false;
            nextChannel.cameraComponent.targetTexture = isPowerCutActive ? null : sharedRenderTexture;

            if (!isPowerCutActive && sharedRenderTexture != null)
            {
                nextChannel.cameraComponent.Render();
            }

            UpdateChannelTitle(nextChannel.channelName);
            PlayOneShot(cameraSwitchSFX);
            StartSwitchBurst();
            InvokeCCTVSwitchedSafely(channelIndex, nextChannel.channelName ?? string.Empty);
        }

        /// <summary>
        /// Sets whether a channel currently contains a Mimic, Stalker, or other
        /// anomaly inside its camera frustum.
        /// </summary>
        /// <param name="channelIndex">Zero-based channel index.</param>
        /// <param name="isCoveringAnomaly">Whether anomaly interference should be active.</param>
        public void SetChannelAnomalyCoverage(int channelIndex, bool isCoveringAnomaly)
        {
            if (channelIndex < 0 || channelIndex >= cctvChannels.Count)
            {
                Debug.LogWarning("Cannot update anomaly coverage for an invalid CCTV channel.", this);
                return;
            }

            CCTVChannel channel = cctvChannels[channelIndex];
            if (channel != null)
            {
                channel.isCoveringAnomaly = isCoveringAnomaly;
            }
        }

        /// <summary>
        /// Sets the normalized static grain intensity on the CRT material.
        /// </summary>
        /// <param name="amount">Normalized intensity from 0 to 1.</param>
        public void SetStaticIntensity(float amount)
        {
            float clampedAmount = Mathf.Clamp01(amount);
            if (Mathf.Approximately(currentStaticIntensity, clampedAmount))
            {
                return;
            }

            currentStaticIntensity = clampedAmount;
            SetMaterialFloat(StaticIntensityProperty, clampedAmount);
            InvokeInterferenceChangedSafely(clampedAmount);
        }

        /// <summary>
        /// Continuously applies randomized CRT and audio interference while the
        /// active channel covers an anomaly.
        /// </summary>
        public IEnumerator ApplyAnomalyInterference()
        {
            float pulseCountdown = 0.0f;

            while (isActiveAndEnabled)
            {
                if (isPowerCutActive || isSwitchBurstActive)
                {
                    yield return null;
                    continue;
                }

                bool anomalyVisible = TryGetActiveChannel(out CCTVChannel activeChannel) &&
                                      activeChannel.isCoveringAnomaly;
                if (!anomalyVisible)
                {
                    SetStaticIntensity(DefaultStaticIntensity);
                    SetMaterialFloat(GlitchAmountProperty, DefaultGlitchAmount);
                    SetMaterialFloat(ScanlineSpeedProperty, DefaultScanlineSpeed);
                    SetAudioVolume(baseAudioVolume);
                    pulseCountdown = 0.0f;
                    yield return null;
                    continue;
                }

                pulseCountdown -= Time.unscaledDeltaTime;
                if (pulseCountdown <= 0.0f)
                {
                    float staticIntensity = UnityEngine.Random.Range(
                        anomalyStaticMinimum,
                        anomalyStaticMaximum);
                    float glitchAmount = UnityEngine.Random.Range(0.15f, anomalyGlitchMaximum);
                    SetStaticIntensity(staticIntensity);
                    SetMaterialFloat(GlitchAmountProperty, glitchAmount);
                    SetMaterialFloat(ScanlineSpeedProperty, GlitchedScanlineSpeed);
                    SetAudioVolume(baseAudioVolume * anomalyHumMultiplier);
                    pulseCountdown = UnityEngine.Random.Range(MinimumPulseInterval, MaximumPulseInterval);
                }

                yield return null;
            }

            interferenceCoroutine = null;
        }

        private void HandlePowerCut()
        {
            isPowerCutActive = true;
            renderAccumulator = 0.0f;
            DisableAllCameraFeeds();
            SetStaticIntensity(1.0f);
            SetMaterialFloat(GlitchAmountProperty, 1.0f);
            SetMaterialFloat(ScanlineSpeedProperty, GlitchedScanlineSpeed);
            PlayStaticLoop();
        }

        private void HandlePowerRestored()
        {
            isPowerCutActive = false;
            AttachActiveCameraFeed();
            ResetMaterialState();
            PlayHumLoop();
        }

        private void HandleAnomalySpawned(DriverData driverData)
        {
            if (!TryGetActiveChannel(out CCTVChannel activeChannel))
            {
                return;
            }

            activeChannel.isCoveringAnomaly = driverData != null && driverData.isAnomalous;
        }

        private void StartSwitchBurst()
        {
            if (switchBurstCoroutine != null)
            {
                StopCoroutine(switchBurstCoroutine);
            }

            switchBurstCoroutine = StartCoroutine(SwitchBurstRoutine());
        }

        private IEnumerator SwitchBurstRoutine()
        {
            isSwitchBurstActive = true;
            PlayOneShot(staticBurstSFX);
            SetStaticIntensity(1.0f);
            SetMaterialFloat(GlitchAmountProperty, 0.8f);

            float remainingDuration = SwitchBurstDuration;
            while (remainingDuration > 0.0f && isActiveAndEnabled)
            {
                remainingDuration -= Time.unscaledDeltaTime;
                yield return null;
            }

            isSwitchBurstActive = false;
            switchBurstCoroutine = null;

            if (isPowerCutActive)
            {
                SetStaticIntensity(1.0f);
                SetMaterialFloat(GlitchAmountProperty, 1.0f);
                yield break;
            }

            bool anomalyVisible = TryGetActiveChannel(out CCTVChannel activeChannel) &&
                                  activeChannel.isCoveringAnomaly;
            SetStaticIntensity(anomalyVisible ? anomalyStaticMinimum : DefaultStaticIntensity);
            SetMaterialFloat(GlitchAmountProperty, anomalyVisible ? 0.15f : DefaultGlitchAmount);
        }

        private bool TryGetActiveChannel(out CCTVChannel channel)
        {
            if (activeChannelIndex >= 0 && activeChannelIndex < cctvChannels.Count)
            {
                channel = cctvChannels[activeChannelIndex];
                return channel != null;
            }

            channel = null;
            return false;
        }

        private void AttachActiveCameraFeed()
        {
            if (!TryGetActiveChannel(out CCTVChannel activeChannel) || activeChannel.cameraComponent == null)
            {
                return;
            }

            activeChannel.cameraComponent.enabled = false;
            activeChannel.cameraComponent.targetTexture = sharedRenderTexture;
            if (sharedRenderTexture != null)
            {
                activeChannel.cameraComponent.Render();
            }
        }

        private void DisableAllCameraFeeds()
        {
            if (cctvChannels == null)
            {
                return;
            }

            for (int index = 0; index < cctvChannels.Count; index++)
            {
                CCTVChannel channel = cctvChannels[index];
                if (channel == null || channel.cameraComponent == null)
                {
                    continue;
                }

                channel.cameraComponent.targetTexture = null;
                channel.cameraComponent.enabled = false;
            }
        }

        private void InitializeMaterial()
        {
            currentStaticIntensity = DefaultStaticIntensity;
            SetMaterialFloat(StaticIntensityProperty, currentStaticIntensity);
            SetMaterialFloat(GlitchAmountProperty, DefaultGlitchAmount);
            SetMaterialFloat(ScanlineSpeedProperty, DefaultScanlineSpeed);
        }

        private void ResetMaterialState()
        {
            SetStaticIntensity(DefaultStaticIntensity);
            SetMaterialFloat(GlitchAmountProperty, DefaultGlitchAmount);
            SetMaterialFloat(ScanlineSpeedProperty, DefaultScanlineSpeed);
            SetAudioVolume(baseAudioVolume);
        }

        private void SetMaterialFloat(int propertyId, float value)
        {
            if (crtScreenMaterial != null && crtScreenMaterial.HasProperty(propertyId))
            {
                crtScreenMaterial.SetFloat(propertyId, value);
            }
        }

        private void UpdateChannelTitle(string channelName)
        {
            if (channelTitleText != null)
            {
                channelTitleText.text = string.IsNullOrEmpty(channelName)
                    ? "CAM -- - NO SIGNAL"
                    : channelName;
            }
        }

        private void PlayOneShot(AudioClip clip)
        {
            if (cctvAudioSource != null && clip != null)
            {
                cctvAudioSource.PlayOneShot(clip);
            }
        }

        private void PlayHumLoop()
        {
            PlayLoop(humLoopSFX, baseAudioVolume);
        }

        private void PlayStaticLoop()
        {
            PlayLoop(staticBurstSFX, baseAudioVolume * anomalyHumMultiplier);
        }

        private void PlayLoop(AudioClip clip, float volume)
        {
            if (cctvAudioSource == null)
            {
                return;
            }

            cctvAudioSource.Stop();
            cctvAudioSource.clip = clip;
            cctvAudioSource.loop = clip != null;
            cctvAudioSource.volume = Mathf.Clamp01(volume);
            if (clip != null)
            {
                cctvAudioSource.Play();
            }
        }

        private void StopLoopingAudio()
        {
            if (cctvAudioSource == null)
            {
                return;
            }

            cctvAudioSource.Stop();
            cctvAudioSource.loop = false;
            cctvAudioSource.clip = null;
            cctvAudioSource.volume = baseAudioVolume;
        }

        private void SetAudioVolume(float volume)
        {
            if (cctvAudioSource != null)
            {
                cctvAudioSource.volume = Mathf.Clamp01(volume);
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
            DocumentScanner.OnDriverDecisionMade += HandleDriverDecision;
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
            DocumentScanner.OnDriverDecisionMade -= HandleDriverDecision;
            eventsSubscribed = false;
        }

        private void EnsureFourChannels()
        {
            if (cctvChannels == null)
            {
                cctvChannels = new List<CCTVChannel>(RequiredChannelCount);
            }

            while (cctvChannels.Count < RequiredChannelCount)
            {
                cctvChannels.Add(new CCTVChannel());
            }

            if (cctvChannels.Count > RequiredChannelCount)
            {
                cctvChannels.RemoveRange(RequiredChannelCount, cctvChannels.Count - RequiredChannelCount);
            }
        }

        private void OnValidate()
        {
            EnsureFourChannels();
            normalRefreshRate = Mathf.Max(MinimumRefreshRate, normalRefreshRate);
            glitchedRefreshRate = Mathf.Clamp(glitchedRefreshRate, MinimumRefreshRate, normalRefreshRate);
            anomalyStaticMinimum = Mathf.Clamp01(anomalyStaticMinimum);
            anomalyStaticMaximum = Mathf.Clamp(anomalyStaticMaximum, anomalyStaticMinimum, 1.0f);
            anomalyGlitchMaximum = Mathf.Clamp01(anomalyGlitchMaximum);
            anomalyHumMultiplier = Mathf.Clamp(anomalyHumMultiplier, 1.0f, 2.0f);
        }

        private void InvokeCCTVSwitchedSafely(int channelIndex, string channelName)
        {
            try
            {
                OnCCTVSwitched?.Invoke(channelIndex, channelName);
            }
            catch (Exception exception)
            {
                Debug.LogException(exception, this);
            }
        }

        private void InvokeInterferenceChangedSafely(float interferenceAmount)
        {
            try
            {
                OnCCTVInterferenceChanged?.Invoke(interferenceAmount);
            }
            catch (Exception exception)
            {
                Debug.LogException(exception, this);
            }
        }
    }
}
 void InvokeInterferenceChangedSafely(float interferenceAmount)
        {
            try
            {
                OnCCTVInterferenceChanged?.Invoke(interferenceAmount);
            }
            catch (Exception exception)
            {
                Debug.LogException(exception, this);
            }
        }
    }
}
