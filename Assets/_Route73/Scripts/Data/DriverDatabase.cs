using System;
using System.Collections.Generic;
using UnityEngine;

namespace Route73.Data
{
    /// <summary>Credential and biometric data presented during driver inspection.</summary>
    [CreateAssetMenu(fileName = "NewDriverData", menuName = "Route 73/Driver Data")]
    public sealed class DriverData : ScriptableObject
    {
        [Header("Credentials")]
        public string driverName = "John Vance";
        public string licensePlate = "R73-8829";
        public string permitNumber = "PERMIT-7392-OK";
        public Sprite photoSprite;
        public Sprite uvWatermarkSprite;

        [Header("Biometrics")]
        public float bodyTemperature = 36.8f;
        public float voicePitch = 1.0f;

        [Header("Anomaly")]
        public bool isAnomalous;
        public string anomalyTypeDescription = "None (Human Verified)";

        /// <summary>Creates an independent runtime copy of this profile.</summary>
        public DriverData Clone()
        {
            DriverData clone = CreateInstance<DriverData>();
            clone.driverName = driverName;
            clone.licensePlate = licensePlate;
            clone.permitNumber = permitNumber;
            clone.photoSprite = photoSprite;
            clone.uvWatermarkSprite = uvWatermarkSprite;
            clone.bodyTemperature = bodyTemperature;
            clone.voicePitch = voicePitch;
            clone.isAnomalous = isAnomalous;
            clone.anomalyTypeDescription = anomalyTypeDescription;
            return clone;
        }
    }

    /// <summary>Supported credential and biometric mutations for Mimic profiles.</summary>
    public enum AnomalyGlitchType
    {
        ThermalDrop,
        UVWatermarkCorrupted,
        PermitMismatch,
        OcularMutation,
        SyntheticVoice
    }

    /// <summary>Generates clean or anomalous runtime driver profiles.</summary>
    [DisallowMultipleComponent]
    public sealed class DriverDatabase : MonoBehaviour
    {
        [SerializeField] private List<DriverData> humanDriverPool = new List<DriverData>();
        [SerializeField] private List<Sprite> corruptedWatermarkSprites = new List<Sprite>();
        [SerializeField] private List<Sprite> anomalousPhotoSprites = new List<Sprite>();

        private readonly List<DriverData> generatedFallbackProfiles = new List<DriverData>();
        private readonly List<DriverData> generatedRuntimeProfiles = new List<DriverData>();

        /// <summary>Gets the active driver database.</summary>
        public static DriverDatabase Instance { get; private set; }

        /// <summary>Raised whenever a profile is generated.</summary>
        public static event Action<DriverData> OnDriverGenerated;

        /// <summary>Gets the most recently generated profile.</summary>
        public DriverData ActiveDriver { get; private set; }

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Debug.LogWarning("A duplicate DriverDatabase was destroyed.", this);
                Destroy(gameObject);
                return;
            }

            Instance = this;
            EnsureFallbackProfiles();
        }

        private void OnDestroy()
        {
            if (Instance == this)
            {
                Instance = null;
            }

            for (int index = 0; index < generatedFallbackProfiles.Count; index++)
            {
                if (generatedFallbackProfiles[index] != null)
                {
                    Destroy(generatedFallbackProfiles[index]);
                }
            }

            for (int index = 0; index < generatedRuntimeProfiles.Count; index++)
            {
                if (generatedRuntimeProfiles[index] != null)
                {
                    Destroy(generatedRuntimeProfiles[index]);
                }
            }

            generatedRuntimeProfiles.Clear();
        }

        /// <summary>Generates a clean human or mutated Mimic profile.</summary>
        public DriverData GenerateDriverProfile(bool isMimic)
        {
            EnsureFallbackProfiles();
            if (humanDriverPool.Count == 0)
            {
                Debug.LogError("No driver profiles are available.", this);
                return null;
            }

            DriverData template = humanDriverPool[UnityEngine.Random.Range(0, humanDriverPool.Count)];
            if (template == null)
            {
                Debug.LogError("The selected driver template is null.", this);
                return null;
            }

            ActiveDriver = template.Clone();
            generatedRuntimeProfiles.Add(ActiveDriver);
            ActiveDriver.isAnomalous = isMimic;
            if (isMimic)
            {
                ApplyRandomMutation(ActiveDriver);
            }
            else
            {
                ActiveDriver.anomalyTypeDescription = "None (Human Verified)";
            }

            InvokeDriverGeneratedSafely(ActiveDriver);
            return ActiveDriver;
        }

        private void ApplyRandomMutation(DriverData profile)
        {
            AnomalyGlitchType mutation = (AnomalyGlitchType)UnityEngine.Random.Range(0, 5);
            profile.anomalyTypeDescription = mutation.ToString();

            switch (mutation)
            {
                case AnomalyGlitchType.ThermalDrop:
                    profile.bodyTemperature = UnityEngine.Random.value < 0.5f ? 14.0f : 44.0f;
                    break;
                case AnomalyGlitchType.UVWatermarkCorrupted:
                    profile.uvWatermarkSprite = GetRandomSprite(corruptedWatermarkSprites);
                    break;
                case AnomalyGlitchType.PermitMismatch:
                    profile.permitNumber = "INVALID-" + UnityEngine.Random.Range(1000, 9999);
                    break;
                case AnomalyGlitchType.OcularMutation:
                    profile.photoSprite = GetRandomSprite(anomalousPhotoSprites);
                    break;
                case AnomalyGlitchType.SyntheticVoice:
                    profile.voicePitch = UnityEngine.Random.value < 0.5f ? 0.5f : 1.6f;
                    break;
            }
        }

        private void EnsureFallbackProfiles()
        {
            if (humanDriverPool == null)
            {
                humanDriverPool = new List<DriverData>();
            }

            for (int index = 0; index < humanDriverPool.Count; index++)
            {
                if (humanDriverPool[index] == null)
                {
                    humanDriverPool[index] = CreateFallbackProfile(index);
                }
            }

            for (int index = humanDriverPool.Count; index < 6; index++)
            {
                humanDriverPool.Add(CreateFallbackProfile(index));
            }
        }

        private DriverData CreateFallbackProfile(int index)
        {
            DriverData profile = ScriptableObject.CreateInstance<DriverData>();
            profile.driverName = "Driver " + (index + 1);
            profile.licensePlate = "R73-" + (8800 + index);
            profile.permitNumber = "PERMIT-73" + (90 + index) + "-OK";
            generatedFallbackProfiles.Add(profile);
            return profile;
        }

        private static Sprite GetRandomSprite(List<Sprite> sprites)
        {
            return sprites != null && sprites.Count > 0
                ? sprites[UnityEngine.Random.Range(0, sprites.Count)]
                : null;
        }

        private void InvokeDriverGeneratedSafely(DriverData profile)
        {
            try
            {
                OnDriverGenerated?.Invoke(profile);
            }
            catch (Exception exception)
            {
                Debug.LogException(exception, this);
            }
        }
    }
}
