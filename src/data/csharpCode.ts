import { CSharpCodeFile } from '../types';

export const CSHARP_CODE_FILES: CSharpCodeFile[] = [
  {
    id: 'game_state_manager',
    filename: 'GameStateManager.cs',
    category: 'Core Managers',
    description: 'Central Singleton manager controlling game states, 10 PM - 6 AM night clock, and decoupling systems using C# System.Action events.',
    code: `using System;
using UnityEngine;

namespace Route73.Core
{
    /// <summary>
    /// Enumeration of all valid high-level game states in Route 73: Night Shift.
    /// Used by GameStateManager to drive state transitions safely without hardcoded strings.
    /// </summary>
    public enum GameState
    {
        MainMenu,
        NormalShift,
        InspectionMode,
        PowerOutage,
        BreachEvent,
        GameWon,
        GameOver
    }

    /// <summary>
    /// Dual Game Mode selection driving clock speed, event triggers, and recruiter evaluation summary.
    /// </summary>
    public enum GameMode
    {
        QuickDemo,      // 10-minute fast evaluation slice with 3x clock speed & fixed triggers
        FullCampaign    // Standard 1998 night shift with 1x clock speed & dynamic scaling
    }

    /// <summary>
    /// Core Game State & Time Manager for "Route 73: Night Shift".
    /// Handles the 10:00 PM to 06:00 AM shift lifecycle, time progression, and global event broadcasts.
    /// Fully decoupled via C# Actions/Events to avoid spaghetti dependencies.
    /// </summary>
    public class GameStateManager : MonoBehaviour
    {
        #region Singleton Pattern
        public static GameStateManager Instance { get; private set; }

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Debug.LogWarning("[GameStateManager] Duplicate instance detected! Destroying component.");
                Destroy(gameObject);
                return;
            }

            Instance = this;
            DontDestroyOnLoad(gameObject);
        }
        #endregion

        #region Game State Settings & Properties
        [Header("Game State Configuration")]
        [SerializeField] private GameState currentState = GameState.MainMenu;
        public GameState CurrentState => currentState;

        [Header("Game Mode Settings")]
        [SerializeField] private GameMode selectedGameMode = GameMode.FullCampaign;
        public GameMode SelectedGameMode => selectedGameMode;

        [Header("Shift Clock Settings")]
        [Tooltip("Start hour of shift in 24-hour format (22 = 10:00 PM)")]
        [SerializeField] private int startHour = 22; 

        [Tooltip("End hour of shift in 24-hour format (6 = 06:00 AM)")]
        [SerializeField] private int endHour = 6; 

        [Tooltip("How many in-game minutes pass per 1 real-world second. (Quick Demo = 3.0f, Full Campaign = 1.0f)")]
        [SerializeField] private float inGameMinutesPerRealSecond = 1.0f;

        // Internal Time Counters
        private float currentInGameTimeMinutes; // Minutes since midnight (e.g., 22:00 = 1320 mins)
        private int lastBroadcastHour = -1;
        private bool isShiftActive = false;
        #endregion

        #region C# Events / Actions (Decoupled Architecture)
        /// <summary>
        /// Fired whenever the global GameState changes. Passes (PreviousState, NewState).
        /// </summary>
        public static event Action<GameState, GameState> OnGameStateChanged;

        /// <summary>
        /// Fired at the start of every top-of-the-hour in 24-hour format (22, 23, 0, 1, 2, 3, 4, 5, 6).
        /// </summary>
        public static event Action<int> OnHourPassed;

        /// <summary>
        /// Fired every tick providing formatted time values: (CurrentHour, CurrentMinute).
        /// </summary>
        public static event Action<int, int> OnTimeUpdated;

        /// <summary>
        /// Fired when generator failure or mimic sabotage kills the booth power.
        /// </summary>
        public static event Action OnPowerCut;

        /// <summary>
        /// Fired when the player restores generator power via the fuse panel.
        /// </summary>
        public static event Action OnPowerRestored;

        /// <summary>
        /// Fired when a hostile anomaly/mimic breaches the booth or toll gate.
        /// </summary>
        public static event Action OnBreachStart;

        /// <summary>
        /// Fired when a breach is successfully contained or repelled.
        /// </summary>
        public static event Action OnBreachResolved;

        /// <summary>
        /// Fired at 06:00 AM when the shift concludes. Parameter indicates if secret Tape #0 was uncovered.
        /// </summary>
        public static event Action<bool> OnShiftEnd;

        /// <summary>
        /// Fired when the active GameMode is configured or changed.
        /// </summary>
        public static event Action<GameMode> OnGameModeSelected;
        #endregion

        #region Unity Lifecycle
        private void Start()
        {
            InitializeTime();
        }

        private void Update()
        {
            if (!isShiftActive || currentState == GameState.GameOver || currentState == GameState.GameWon)
                return;

            AdvanceShiftTime(Time.deltaTime);
        }
        #endregion

        #region Time Simulation Logic
        private void InitializeTime()
        {
            // Convert 22:00 (10 PM) into minutes from midnight (22 * 60 = 1320)
            currentInGameTimeMinutes = startHour * 60f;
            lastBroadcastHour = startHour;
        }

        private void AdvanceShiftTime(float deltaTime)
        {
            // Advance in-game time
            currentInGameTimeMinutes += deltaTime * inGameMinutesPerRealSecond;

            // Calculate current 24-hour hour and minute
            int totalMinutes = Mathf.FloorToInt(currentInGameTimeMinutes);
            int hour24 = (totalMinutes / 60) % 24;
            int minute = totalMinutes % 60;

            // Dispatch continuous clock tick event
            OnTimeUpdated?.Invoke(hour24, minute);

            // Check if top-of-the-hour event needs to trigger
            if (hour24 != lastBroadcastHour)
            {
                lastBroadcastHour = hour24;
                Debug.Log($"[GameStateManager] Hour passed: {GetFormattedHour(hour24)}");
                OnHourPassed?.Invoke(hour24);
            }

            // Check Shift End Condition (06:00 AM)
            if (hour24 == endHour && minute == 0)
            {
                CompleteShift();
            }
        }

        private string GetFormattedHour(int hour24)
        {
            int hour12 = hour24 % 12 == 0 ? 12 : hour24 % 12;
            string ampm = hour24 >= 12 && hour24 < 24 ? "PM" : "AM";
            return $"{hour12}:00 {ampm}";
        }
        #endregion

        #region State Management Methods
        /// <summary>
        /// Configures parameters and clock speed based on selected GameMode.
        /// </summary>
        public void ConfigureGameMode(GameMode mode)
        {
            selectedGameMode = mode;

            if (mode == GameMode.QuickDemo)
            {
                inGameMinutesPerRealSecond = 3.0f; // 3x speed (~2.6 mins real shift)
                Debug.Log("[GameStateManager] Configured for QUICK DEMO (3x Clock Speed, Fixed Anomaly Triggers, Recruiter Metrics Summary Enabled)");
            }
            else
            {
                inGameMinutesPerRealSecond = 1.0f; // 1x speed (8 mins real shift)
                Debug.Log("[GameStateManager] Configured for FULL CAMPAIGN (1x Clock Speed, Dynamic Probability Scaling)");
            }

            OnGameModeSelected?.Invoke(mode);
        }

        /// <summary>
        /// Safely changes the active GameState and broadcasts the change event.
        /// </summary>
        public void SetState(GameState newState)
        {
            if (currentState == newState) return;

            GameState oldState = currentState;
            currentState = newState;

            Debug.Log($"[GameStateManager] State Shifted: {oldState} -> {newState}");
            OnGameStateChanged?.Invoke(oldState, newState);
        }

        /// <summary>
        /// Begins the 10 PM - 6 AM night shift.
        /// </summary>
        public void StartShift()
        {
            InitializeTime();
            isShiftActive = true;
            SetState(GameState.NormalShift);
            OnHourPassed?.Invoke(startHour);
        }

        /// <summary>
        /// Triggers a power blackout scenario.
        /// </summary>
        public void TriggerPowerCut()
        {
            if (currentState == GameState.PowerOutage) return;

            SetState(GameState.PowerOutage);
            Debug.LogWarning("[GameStateManager] ALERT: Power Grid Failure!");
            OnPowerCut?.Invoke();
        }

        /// <summary>
        /// Restores electrical power to booth instrumentation.
        /// </summary>
        public void RestorePower()
        {
            if (currentState != GameState.PowerOutage) return;

            Debug.Log("[GameStateManager] Generator Rebooted. Power Restored.");
            SetState(GameState.NormalShift);
            OnPowerRestored?.Invoke();
        }

        /// <summary>
        /// Triggers a high-hazard breach event when a mimic breaches the barrier.
        /// </summary>
        public void TriggerBreach()
        {
            SetState(GameState.BreachEvent);
            Debug.LogError("[GameStateManager] CRITICAL: Mimic Breach Event Initiated!");
            OnBreachStart?.Invoke();
        }

        /// <summary>
        /// Resolves an active breach event.
        /// </summary>
        public void ResolveBreach()
        {
            if (currentState != GameState.BreachEvent) return;

            Debug.Log("[GameStateManager] Breach Neutralized.");
            SetState(GameState.NormalShift);
            OnBreachResolved?.Invoke();
        }

        /// <summary>
        /// Ends the night shift when clock reaches 6:00 AM.
        /// </summary>
        public void CompleteShift()
        {
            isShiftActive = false;
            SetState(GameState.GameWon);

            // Query AnomalyManager to check if Secret Tape #0 was found
            bool hasSecretTape = AnomalyManager.Instance != null && AnomalyManager.Instance.HasFoundTape0;

            Debug.Log($"[GameStateManager] Shift Completed at 06:00 AM! Tape #0 Found: {hasSecretTape}");
            OnShiftEnd?.Invoke(hasSecretTape);
        }

        /// <summary>
        /// Triggers Game Over sequence (e.g. inspector killed by mimic or lethal protocol failure).
        /// </summary>
        public void TriggerGameOver(string cause)
        {
            isShiftActive = false;
            SetState(GameState.GameOver);
            Debug.LogError($"[GameStateManager] GAME OVER: {cause}");
        }
        #endregion
    }
}
`
  },
  {
    id: 'anomaly_manager',
    filename: 'AnomalyManager.cs',
    category: 'Core Managers',
    description: 'Tracks player accuracy, manages mimic anomaly generation with hour-scaling difficulty curves, and tracks Tape #0 discovery.',
    code: `using System;
using System.Collections.Generic;
using UnityEngine;

namespace Route73.Core
{
    /// <summary>
    /// Types of anomalies that can manifest on vehicles or driver documents.
    /// </summary>
    public enum AnomalyType
    {
        None,
        LicensePlateMismatch,
        ExpiredID,
        FacialDistortion,
        UnnaturalThermalSignature,
        AudioFrequencyDistortion,
        MimicIdentityMismatch,
        MirrorReflectionDiscrepancy
    }

    /// <summary>
    /// Severity level of detected anomaly, determining visual intensity & threat level.
    /// </summary>
    public enum AnomalySeverity
    {
        Low,
        Medium,
        High,
        Extreme
    }

    /// <summary>
    /// Container struct holding details of an active vehicle inspection.
    /// </summary>
    [Serializable]
    public struct AnomalyData
    {
        public string VehicleId;
        public AnomalyType Type;
        public AnomalySeverity Severity;
        public bool IsMimic;
        public string LogNotes;
    }

    /// <summary>
    /// Structure holding final score data when a driver inspection is completed.
    /// </summary>
    [Serializable]
    public struct InspectionResult
    {
        public string VehicleId;
        public bool PlayerApproved; // True = Let through, False = Denied/Quarantined
        public bool WasActuallyMimic;
        public bool WasCorrectDecision;
        public AnomalyType AnomalyPresent;
    }

    /// <summary>
    /// Anomaly & Scoring System for "Route 73: Night Shift".
    /// Tracks accuracy (Mimic detection vs Human approval), generates randomized anomalies 
    /// scaling with shift hours, and tracks Tape #0 secret discovery.
    /// </summary>
    public class AnomalyManager : MonoBehaviour
    {
        #region Singleton Pattern
        public static AnomalyManager Instance { get; private set; }

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }

            Instance = this;
            DontDestroyOnLoad(gameObject);
        }
        #endregion

        #region Scoring & Accuracy Tracking
        [Header("Scoring Metrics")]
        [SerializeField] private int totalVehiclesInspected = 0;
        [SerializeField] private int correctApprovals = 0;   // Correctly let human pass
        [SerializeField] private int correctRejections = 0;  // Correctly denied mimic
        [SerializeField] private int falseApprovals = 0;     // CRITICAL ERROR: Let mimic pass!
        [SerializeField] private int falseRejections = 0;    // MINOR ERROR: Denied innocent human

        public int TotalInspected => totalVehiclesInspected;
        public int CorrectApprovals => correctApprovals;
        public int CorrectRejections => correctRejections;
        public int FalseApprovals => falseApprovals;
        public int FalseRejections => falseRejections;

        /// <summary>
        /// Calculates overall player accuracy percentage (0% - 100%).
        /// </summary>
        public float OverallAccuracy
        {
            get
            {
                if (totalVehiclesInspected == 0) return 100f;
                int correctCount = correctApprovals + correctRejections;
                return ((float)correctCount / totalVehiclesInspected) * 100f;
            }
        }
        #endregion

        #region Anomaly Generator Curves
        [Header("Anomaly Probability Scaling")]
        [Tooltip("Base chance (0.0 to 1.0) of a vehicle having an anomaly at 10 PM")]
        [SerializeField] private float baseAnomalyProbability = 0.20f;

        [Tooltip("Max chance (0.0 to 1.0) of a vehicle having an anomaly by 5 AM")]
        [SerializeField] private float maxAnomalyProbability = 0.85f;

        private float currentAnomalyChance;
        private int currentHour24 = 22;
        #endregion

        #region Secret Item Tracking ("Tape #0")
        [Header("Secret Tape #0 State")]
        [SerializeField] private bool hasFoundTape0 = false;
        public bool HasFoundTape0 => hasFoundTape0;
        #endregion

        #region C# Events / Actions
        /// <summary>
        /// Fired when an anomaly is generated for an incoming vehicle.
        /// </summary>
        public static event Action<AnomalyData> OnAnomalySpawned;

        /// <summary>
        /// Fired when the player makes an inspection decision (Approve or Reject).
        /// </summary>
        public static event Action<InspectionResult> OnInspectionSubmitted;

        /// <summary>
        /// Fired whenever accuracy or inspection score changes. Passes float accuracy percentage.
        /// </summary>
        public static event Action<float> OnScoreUpdated;

        /// <summary>
        /// Fired when Tape #0 is collected from the booth desk or hidden drawer.
        /// </summary>
        public static event Action OnTape0Discovered;
        #endregion

        #region Unity Lifecycle & Event Subscriptions
        private void OnEnable()
        {
            // Subscribe to GameStateManager events
            GameStateManager.OnHourPassed += HandleHourPassed;
            GameStateManager.OnGameStateChanged += HandleGameStateChanged;
        }

        private void OnDisable()
        {
            GameStateManager.OnHourPassed -= HandleHourPassed;
            GameStateManager.OnGameStateChanged -= HandleGameStateChanged;
        }

        private void Start()
        {
            UpdateAnomalyProbability(22);
        }
        #endregion

        #region Dynamic Anomaly Generation
        private void HandleHourPassed(int hour24)
        {
            currentHour24 = hour24;
            UpdateAnomalyProbability(hour24);
        }

        private void HandleGameStateChanged(GameState oldState, GameState newState)
        {
            if (newState == GameState.NormalShift)
            {
                Debug.Log("[AnomalyManager] Normal shift resumed. Monitoring toll booth approach.");
            }
        }

        /// <summary>
        /// Updates anomaly occurrence chance based on current hour of the shift.
        /// 10 PM (22) -> ~20%
        /// 02 AM (02) -> ~55%
        /// 05 AM (05) -> ~85%
        /// </summary>
        private void UpdateAnomalyProbability(int hour24)
        {
            // Calculate shift progression (0.0 at 10 PM to 1.0 at 5 AM)
            int hoursElapsed = hour24 >= 22 ? (hour24 - 22) : (hour24 + 2);
            float progress = Mathf.Clamp01(hoursElapsed / 7.0f);

            currentAnomalyChance = Mathf.Lerp(baseAnomalyProbability, maxAnomalyProbability, progress);
            Debug.Log($"[AnomalyManager] Hour {hour24}:00 - Anomaly Spawn Chance set to {currentAnomalyChance * 100:F0}%");
        }

        /// <summary>
        /// Called by Vehicle Inspector system when a new vehicle approaches the inspection barrier.
        /// Determines if vehicle is a mimic or human, and generates an anomaly if rolled.
        /// </summary>
        public AnomalyData GenerateVehicleAnomaly(string vehicleId)
        {
            bool rollForAnomaly = UnityEngine.Random.value <= currentAnomalyChance;

            AnomalyData data = new AnomalyData
            {
                VehicleId = vehicleId,
                Type = AnomalyType.None,
                Severity = AnomalySeverity.Low,
                IsMimic = false,
                LogNotes = "Standard human driver."
            };

            if (rollForAnomaly)
            {
                // Select random anomaly type (excluding None)
                Array types = Enum.GetValues(typeof(AnomalyType));
                AnomalyType randomType = (AnomalyType)types.GetValue(UnityEngine.Random.Range(1, types.Length));

                data.Type = randomType;
                data.IsMimic = true;
                data.Severity = (AnomalySeverity)UnityEngine.Random.Range((int)AnomalySeverity.Low, (int)AnomalySeverity.Extreme + 1);
                data.LogNotes = $"MIMIC DETECTED: Manifesting anomaly [{randomType}] at severity [{data.Severity}]";
            }

            Debug.Log($"[AnomalyManager] Vehicle {vehicleId} Generated. IsMimic: {data.IsMimic}, Anomaly: {data.Type}");
            OnAnomalySpawned?.Invoke(data);
            return data;
        }
        #endregion

        #region Inspection Evaluation Logic
        /// <summary>
        /// Submits the player's inspection decision and updates scoring metrics.
        /// </summary>
        /// <param name="vehicleId">ID of inspected vehicle</param>
        /// <param name="approve">True = Approved Entry, False = Denied / Quarantined</param>
        /// <param name="isActualMimic">Whether vehicle was actually a mimic</param>
        /// <param name="anomalyType">Type of anomaly present</param>
        public void SubmitInspection(string vehicleId, bool approve, bool isActualMimic, AnomalyType anomalyType)
        {
            totalVehiclesInspected++;
            bool wasCorrect = false;

            if (approve)
            {
                if (!isActualMimic)
                {
                    correctApprovals++;
                    wasCorrect = true;
                    Debug.Log($"[AnomalyManager] SUCCESS: Approved innocent human driver. (Vehicle: {vehicleId})");
                }
                else
                {
                    falseApprovals++;
                    wasCorrect = false;
                    Debug.LogError($"[AnomalyManager] DANGER: Approved MIMIC! (Vehicle: {vehicleId}). Triggering power fluctuation!");
                    
                    // Critical mistake: Let mimic into toll zone!
                    // If 2+ false approvals, trigger breach event
                    if (falseApprovals >= 2)
                    {
                        GameStateManager.Instance.TriggerBreach();
                    }
                    else
                    {
                        GameStateManager.Instance.TriggerPowerCut();
                    }
                }
            }
            else // Player rejected / quarantined vehicle
            {
                if (isActualMimic)
                {
                    correctRejections++;
                    wasCorrect = true;
                    Debug.Log($"[AnomalyManager] SUCCESS: Denied access to MIMIC! (Vehicle: {vehicleId})");
                }
                else
                {
                    falseRejections++;
                    wasCorrect = false;
                    Debug.LogWarning($"[AnomalyManager] PENALTY: Turned away innocent human. (Vehicle: {vehicleId})");
                }
            }

            InspectionResult result = new InspectionResult
            {
                VehicleId = vehicleId,
                PlayerApproved = approve,
                WasActuallyMimic = isActualMimic,
                WasCorrectDecision = wasCorrect,
                AnomalyPresent = anomalyType
            };

            OnInspectionSubmitted?.Invoke(result);
            OnScoreUpdated?.Invoke(OverallAccuracy);
        }
        #endregion

        #region Tape #0 Discovery Logic
        /// <summary>
        /// Called when the player interacts with the secret cassette Tape #0 hidden in the booth.
        /// </summary>
        public void DiscoverTape0()
        {
            if (hasFoundTape0) return;

            hasFoundTape0 = true;
            Debug.Log("[AnomalyManager] SECRET UNLOCKED: Tape #0 ('Project Mirror Transmission') acquired!");
            OnTape0Discovered?.Invoke();
        }
        #endregion
    }
}
`
  },
  {
    id: 'vehicle_data',
    filename: 'VehicleData.cs',
    category: 'Data Models',
    description: 'Data structures and ScriptableObject definitions for drivers, license plates, thermal readings, and document records.',
    code: `using System;
using UnityEngine;

namespace Route73.Data
{
    using Route73.Core;

    /// <summary>
    /// Inspection Document fields presented on the clip-board in the booth.
    /// </summary>
    [Serializable]
    public class DriverDocument
    {
        public string DriverName;
        public string IDNumber;
        public string IssueDate;
        public string ExpiryDate;
        public string RegisteredPlate;
        public string ActualVehiclePlate;
        public string EntryPermitCode;
        public float ThermalBodyTempCelsius; // Normal: 36.5 - 37.2 C. Anomalous: <20 C or >42 C
        public float AudioVoicePitchHz;      // Normal: 120 - 200 Hz. Anomalous: Sub-bass or Ultrasonic
        public bool HasMirrorReflection;     // Mimics sometimes lack mirror reflection
        public Sprite DriverPortrait;
    }

    /// <summary>
    /// Complete vehicle instance approaching the inspection barrier.
    /// </summary>
    [Serializable]
    public class VehicleInstance
    {
        public string VehicleId;
        public string ModelName;
        public Color VehicleColor;
        public string PhysicalLicensePlate;
        public DriverDocument DocumentData;
        public AnomalyData ActiveAnomaly;
    }
}
`
  },
  {
    id: 'power_system',
    filename: 'PowerSystem.cs',
    category: 'Systems',
    description: 'Controls electrical power grid, generator fuel, CCTV consumption, and fuse panel reboot minigame upon power cuts.',
    code: `using System;
using UnityEngine;

namespace Route73.Systems
{
    using Route73.Core;

    /// <summary>
    /// Power System for "Route 73: Night Shift".
    /// Listens to GameStateManager.OnPowerCut and OnPowerRestored to manage booth electronics,
    /// CCTV draw, and fuse box reboot minigame.
    /// </summary>
    public class PowerSystem : MonoBehaviour
    {
        [Header("Power Grid Parameters")]
        [SerializeField] private float maxPowerLevel = 100f;
        [SerializeField] private float currentPowerLevel = 100f;
        [SerializeField] private float baseDrainRatePerSec = 0.05f;
        [SerializeField] private float cctvExtraDrainRate = 0.15f;

        [Header("Fuse Reboot Minigame")]
        [SerializeField] private bool isFuseTripped = false;
        [SerializeField] private int requiredBreakerSwitches = 3;
        private int activeBreakersFlipped = 0;

        public float CurrentPower => currentPowerLevel;
        public bool IsPowerOnline => !isFuseTripped && currentPowerLevel > 0f;

        private void OnEnable()
        {
            GameStateManager.OnPowerCut += HandlePowerCut;
            GameStateManager.OnPowerRestored += HandlePowerRestored;
        }

        private void OnDisable()
        {
            GameStateManager.OnPowerCut -= HandlePowerCut;
            GameStateManager.OnPowerRestored -= HandlePowerRestored;
        }

        private void Update()
        {
            if (!IsPowerOnline) return;

            // Drain battery
            float totalDrain = baseDrainRatePerSec;
            currentPowerLevel = Mathf.Max(0f, currentPowerLevel - totalDrain * Time.deltaTime);

            if (currentPowerLevel <= 0f && !isFuseTripped)
            {
                GameStateManager.Instance.TriggerPowerCut();
            }
        }

        private void HandlePowerCut()
        {
            isFuseTripped = true;
            activeBreakersFlipped = 0;
            Debug.LogWarning("[PowerSystem] Emergency Emergency! Flip all 3 Breakers to restore booth lights.");
        }

        private void HandlePowerRestored()
        {
            isFuseTripped = false;
            currentPowerLevel = Mathf.Min(maxPowerLevel, currentPowerLevel + 30f); // Emergency burst
        }

        /// <summary>
        /// Called when player flips a fuse breaker switch in the booth power box.
        /// </summary>
        public void ToggleBreakerSwitch()
        {
            if (!isFuseTripped) return;

            activeBreakersFlipped++;
            Debug.Log($"[PowerSystem] Breaker Flipped ({activeBreakersFlipped}/{requiredBreakerSwitches})");

            if (activeBreakersFlipped >= requiredBreakerSwitches)
            {
                GameStateManager.Instance.RestorePower();
            }
        }
    }
}
`
  },
  {
    id: 'player_interaction',
    filename: 'PlayerInteraction.cs',
    category: 'Systems',
    description: 'First-person Raycast detection system (2.5m range) targeting interactable layer objects, reading IInteractable interface, handling [E] interaction, and toggling [F] UV torch.',
    code: `using System;
using UnityEngine;

namespace Route73.Interaction
{
    using Route73.Core;

    /// <summary>
    /// Contract interface for any interactable object in the booth or toll yard.
    /// Implemented by CCTV Monitors, Document Clipboard, UV Torch, Fuse Box Breakers, and Tape #0.
    /// </summary>
    public interface IInteractable
    {
        /// <summary>
        /// Executes primary interaction logic when player presses [E].
        /// </summary>
        void Interact();

        /// <summary>
        /// Returns dynamic context prompt text (e.g. "Press [E] Inspect Document", "Press [E] Flip Breaker").
        /// </summary>
        string GetInteractionPrompt();

        /// <summary>
        /// Returns whether object can currently be interacted with (e.g. breaker disabled during active power).
        /// </summary>
        bool CanInteract();
    }

    /// <summary>
    /// First-Person Raycast Interaction System & UV Torch Controller for "Route 73: Night Shift".
    /// Detects 'Interactable' layer objects within ~2.5m, reads IInteractable interfaces,
    /// triggers UI prompt events, and handles [E] (Interact) and [F] (UV Torch) keybinds.
    /// </summary>
    public class PlayerInteraction : MonoBehaviour
    {
        #region Serialized Fields & Settings
        [Header("Raycast Configuration")]
        [Tooltip("First-person camera reference used for center-screen raycasting.")]
        [SerializeField] private Camera playerCamera;

        [Tooltip("Maximum distance (in meters) the player can reach to interact with objects.")]
        [SerializeField] private float interactDistance = 2.5f;

        [Tooltip("Layer mask containing interactable booth objects (e.g., Interactable layer).")]
        [SerializeField] private LayerMask interactableLayer;

        [Header("UV Torch Settings")]
        [Tooltip("Light component representing the UV blacklight flashlight.")]
        [SerializeField] private Light uvTorchLight;

        [Tooltip("Default battery drain or UV light intensity setting.")]
        [SerializeField] private float uvTorchIntensity = 2.5f;

        [Header("Crosshair & UI Feedback")]
        [Tooltip("Color of crosshair when targeting an interactable object.")]
        [SerializeField] private Color interactableCrosshairColor = Color.yellow;
        #endregion

        #region Private State
        private IInteractable currentInteractable;
        private GameObject currentTargetObject;
        private bool isUVTorchOn = false;
        private bool isInteractionLocked = false;
        #endregion

        #region C# Events / Actions (Decoupled Architecture)
        /// <summary>
        /// Fired when crosshair targets or leaves an interactable object. Passes (PromptText, IsInteractableActive).
        /// </summary>
        public static event Action<string, bool> OnInteractPromptChanged;

        /// <summary>
        /// Fired when player toggles the UV Blacklight Torch [F]. Passes (IsTorchActive).
        /// </summary>
        public static event Action<bool> OnUVTorchToggled;

        /// <summary>
        /// Fired when an interaction successfully executes. Passes the target IInteractable instance.
        /// </summary>
        public static event Action<IInteractable> OnObjectInteracted;
        #endregion

        #region Unity Lifecycle Methods
        private void Awake()
        {
            if (playerCamera == null)
            {
                playerCamera = Camera.main;
            }

            if (uvTorchLight != null)
            {
                uvTorchLight.enabled = false;
                uvTorchLight.intensity = uvTorchIntensity;
            }
        }

        private void OnEnable()
        {
            GameStateManager.OnGameStateChanged += HandleGameStateChanged;
            GameStateManager.OnPowerCut += HandlePowerCut;
        }

        private void OnDisable()
        {
            GameStateManager.OnGameStateChanged -= HandleGameStateChanged;
            GameStateManager.OnPowerCut -= HandlePowerCut;
        }

        private void Update()
        {
            if (isInteractionLocked) return;

            PerformRaycastCheck();
            HandleInputKeybinds();
        }
        #endregion

        #region First-Person Raycast Logic
        private void PerformRaycastCheck()
        {
            if (playerCamera == null) return;

            // Cast ray directly from center of screen (First-Person viewport center)
            Ray ray = playerCamera.ViewportPointToRay(new Vector3(0.5f, 0.5f, 0f));

            if (Physics.Raycast(ray, out RaycastHit hit, interactDistance, interactableLayer))
            {
                GameObject hitObject = hit.collider.gameObject;

                // Check if hit object implements IInteractable
                IInteractable interactable = hitObject.GetComponent<IInteractable>();
                if (interactable == null)
                {
                    interactable = hitObject.GetComponentInParent<IInteractable>();
                }

                if (interactable != null && interactable.CanInteract())
                {
                    if (currentInteractable != interactable)
                    {
                        currentInteractable = interactable;
                        currentTargetObject = hitObject;

                        string prompt = currentInteractable.GetInteractionPrompt();
                        Debug.Log($"[PlayerInteraction] Hovering: {hitObject.name} | Prompt: {prompt}");
                        OnInteractPromptChanged?.Invoke(prompt, true);
                    }
                    return;
                }
            }

            // Clear target if raycast misses or hits non-interactable
            ClearCurrentTarget();
        }

        private void ClearCurrentTarget()
        {
            if (currentInteractable != null)
            {
                currentInteractable = null;
                currentTargetObject = null;
                OnInteractPromptChanged?.Invoke(string.Empty, false);
            }
        }
        #endregion

        #region Input & Keybind Handlers
        private void HandleInputKeybinds()
        {
            // [E] Key - Interact
            if (Input.GetKeyDown(KeyCode.E))
            {
                TryInteract();
            }

            // [F] Key - Toggle UV Torch
            if (Input.GetKeyDown(KeyCode.F))
            {
                ToggleUVTorch();
            }
        }

        /// <summary>
        /// Attempts to execute interaction with targeted object.
        /// </summary>
        public void TryInteract()
        {
            if (currentInteractable == null || !currentInteractable.CanInteract()) return;

            Debug.Log($"[PlayerInteraction] Executed interaction on [{currentTargetObject.name}]");
            currentInteractable.Interact();
            OnObjectInteracted?.Invoke(currentInteractable);

            // Re-eval prompt after interaction state change
            if (currentInteractable.CanInteract())
            {
                OnInteractPromptChanged?.Invoke(currentInteractable.GetInteractionPrompt(), true);
            }
            else
            {
                ClearCurrentTarget();
            }
        }

        /// <summary>
        /// Toggles UV Blacklight Flashlight to inspect driver documents or hidden wall markings.
        /// </summary>
        public void ToggleUVTorch()
        {
            isUVTorchOn = !isUVTorchOn;

            if (uvTorchLight != null)
            {
                uvTorchLight.enabled = isUVTorchOn;
            }

            Debug.Log($"[PlayerInteraction] UV Blacklight Torch: {(isUVTorchOn ? "ONLINE" : "OFFLINE")}");
            OnUVTorchToggled?.Invoke(isUVTorchOn);
        }
        #endregion

        #region Game State & Power Event Handlers
        private void HandleGameStateChanged(GameState oldState, GameState newState)
        {
            // Disable interaction during Game Over, Victory, or Full Breach cinematic
            isInteractionLocked = (newState == GameState.GameOver || newState == GameState.GameWon);
            if (isInteractionLocked)
            {
                ClearCurrentTarget();
            }
        }

        private void HandlePowerCut()
        {
            // Power cut forces player to use flashlight or reach for fuse box
            Debug.LogWarning("[PlayerInteraction] Power Outage detected! Flashlight / UV Torch recommended.");
        }
        #endregion
    }
}
`
  },
  {
    id: 'cctv_controller',
    filename: 'CCTVController.cs',
    category: 'Systems',
    description: 'Manages 4 CCTV camera views (Gate, Highway, Inspection, Power Room). Subscribes to OnPowerCut for static screen blackouts, allows switching feeds, and modulates noise distortion when anomalies appear.',
    code: `using System;
using System.Collections.Generic;
using UnityEngine;

namespace Route73.Systems
{
    using Route73.Core;

    /// <summary>
    /// Data structure holding information for a single CCTV camera station.
    /// </summary>
    [Serializable]
    public class CCTVCameraFeed
    {
        public string CameraID;
        public string LocationName;
        public Camera UnityCameraComponent;
        public RenderTexture TargetRenderTexture;
        public bool IsCoveringVehicleZone; // True for Inspection Bay or Barrier
        public bool IsCoveringPowerZone;   // True for Generator Room
    }

    /// <summary>
    /// CCTV Monitor & Power Grid Integration Controller for "Route 73: Night Shift".
    /// Controls 4 camera feeds (Gate Barrier, Highway, Inspection Bay, Power Room), handles signal loss / static
    /// during blackouts, and applies static noise distortion when anomalies appear on camera.
    /// </summary>
    public class CCTVController : MonoBehaviour
    {
        #region Serialized Fields & Camera Setup
        [Header("CCTV Feeds (4 Monitor Views)")]
        [SerializeField] private List<CCTVCameraFeed> cameraFeeds = new List<CCTVCameraFeed>();

        [Header("Monitor UI & Materials")]
        [Tooltip("Material applied to desk monitor screen mesh displaying render texture.")]
        [SerializeField] private Material monitorScreenMaterial;

        [Tooltip("Texture displayed when power cuts or signal is destroyed.")]
        [SerializeField] private Texture2D noSignalStaticTexture;

        [Header("Static Noise & Anomaly Distortion")]
        [Tooltip("Base static noise level on active monitor feed (0.0 = clear, 1.0 = heavy static).")]
        [Range(0f, 1f)]
        [SerializeField] private float baseStaticIntensity = 0.05f;

        [Tooltip("Static noise spike when an anomaly/mimic is present in view.")]
        [Range(0f, 1f)]
        [SerializeField] private float anomalyStaticSpike = 0.65f;

        [Header("Audio Feedback")]
        [SerializeField] private AudioSource monitorAudioSource;
        [SerializeField] private AudioClip cameraSwitchClickSound;
        [SerializeField] private AudioClip staticBuzzLoopSound;
        #endregion

        #region Private State
        private int currentCameraIndex = 0;
        private bool isPowerOnline = true;
        private bool hasActiveAnomalyInView = false;
        private float currentStaticIntensity = 0.05f;
        #endregion

        #region C# Events / Actions (Decoupled Architecture)
        /// <summary>
        /// Fired when active CCTV camera view changes. Passes (CameraIndex, LocationName).
        /// </summary>
        public static event Action<int, string> OnCameraSwitched;

        /// <summary>
        /// Fired when static distortion level on active feed shifts. Passes float (0.0 to 1.0).
        /// </summary>
        public static event Action<float> OnStaticIntensityChanged;

        /// <summary>
        /// Fired when CCTV monitor signal drops (Power Cut or Sabotage). Passes bool (IsSignalLost).
        /// </summary>
        public static event Action<bool> OnSignalStateChanged;
        #endregion

        #region Unity Lifecycle Methods
        private void OnEnable()
        {
            GameStateManager.OnPowerCut += HandlePowerCut;
            GameStateManager.OnPowerRestored += HandlePowerRestored;
            AnomalyManager.OnAnomalySpawned += HandleAnomalySpawned;
            AnomalyManager.OnInspectionSubmitted += HandleInspectionSubmitted;
            Tape0Secret.OnCCTVStaticDistortionTriggered += HandleTape0Distortion;
        }

        private void OnDisable()
        {
            GameStateManager.OnPowerCut -= HandlePowerCut;
            GameStateManager.OnPowerRestored -= HandlePowerRestored;
            AnomalyManager.OnAnomalySpawned -= HandleAnomalySpawned;
            AnomalyManager.OnInspectionSubmitted -= HandleInspectionSubmitted;
            Tape0Secret.OnCCTVStaticDistortionTriggered -= HandleTape0Distortion;
        }

        private void Start()
        {
            InitializeDefaultFeeds();
            SwitchToCamera(0);
        }

        private void Update()
        {
            if (!isPowerOnline) return;

            // Dynamically calculate static intensity based on active anomaly proximity
            float targetStatic = hasActiveAnomalyInView && cameraFeeds[currentCameraIndex].IsCoveringVehicleZone
                ? anomalyStaticSpike
                : baseStaticIntensity;

            currentStaticIntensity = Mathf.Lerp(currentStaticIntensity, targetStatic, Time.deltaTime * 3f);
            OnStaticIntensityChanged?.Invoke(currentStaticIntensity);

            // Update monitor material shader properties if assigned
            if (monitorScreenMaterial != null)
            {
                monitorScreenMaterial.SetFloat("_StaticIntensity", currentStaticIntensity);
            }
        }
        #endregion

        #region Initialization
        private void InitializeDefaultFeeds()
        {
            if (cameraFeeds == null || cameraFeeds.Count == 0)
            {
                Debug.LogWarning("[CCTVController] No camera feeds assigned! Auto-populating 4 default feeds.");
                cameraFeeds = new List<CCTVCameraFeed>
                {
                    new CCTVCameraFeed { CameraID = "CAM-01", LocationName = "Gate Barrier", IsCoveringVehicleZone = true, IsCoveringPowerZone = false },
                    new CCTVCameraFeed { CameraID = "CAM-02", LocationName = "Highway Approach", IsCoveringVehicleZone = false, IsCoveringPowerZone = false },
                    new CCTVCameraFeed { CameraID = "CAM-03", LocationName = "Inspection Bay", IsCoveringVehicleZone = true, IsCoveringPowerZone = false },
                    new CCTVCameraFeed { CameraID = "CAM-04", LocationName = "Power / Generator Room", IsCoveringVehicleZone = false, IsCoveringPowerZone = true }
                };
            }
        }
        #endregion

        #region Camera Switching Logic
        /// <summary>
        /// Switches active CCTV feed to specified index (0: Gate, 1: Highway, 2: Inspection Bay, 3: Power Room).
        /// </summary>
        public void SwitchToCamera(int index)
        {
            if (cameraFeeds == null || cameraFeeds.Count == 0) return;

            int clampedIndex = Mathf.Clamp(index, 0, cameraFeeds.Count - 1);
            currentCameraIndex = clampedIndex;

            // Disable all cameras except active feed to optimize rendering performance
            for (int i = 0; i < cameraFeeds.Count; i++)
            {
                if (cameraFeeds[i].UnityCameraComponent != null)
                {
                    cameraFeeds[i].UnityCameraComponent.enabled = (i == clampedIndex && isPowerOnline);
                }
            }

            // Apply active RenderTexture to desk monitor screen
            if (isPowerOnline && monitorScreenMaterial != null && cameraFeeds[clampedIndex].TargetRenderTexture != null)
            {
                monitorScreenMaterial.SetTexture("_MainTex", cameraFeeds[clampedIndex].TargetRenderTexture);
            }

            // Play audio click feedback
            if (monitorAudioSource != null && cameraSwitchClickSound != null)
            {
                monitorAudioSource.PlayOneShot(cameraSwitchClickSound);
            }

            CCTVCameraFeed activeFeed = cameraFeeds[clampedIndex];
            Debug.Log($"[CCTVController] Active Feed Switched: [{activeFeed.CameraID}] - {activeFeed.LocationName}");

            OnCameraSwitched?.Invoke(clampedIndex, activeFeed.LocationName);
        }

        /// <summary>
        /// Cycles to next CCTV camera view.
        /// </summary>
        public void NextCamera()
        {
            int nextIndex = (currentCameraIndex + 1) % cameraFeeds.Count;
            SwitchToCamera(nextIndex);
        }

        /// <summary>
        /// Cycles to previous CCTV camera view.
        /// </summary>
        public void PreviousCamera()
        {
            int prevIndex = (currentCameraIndex - 1 + cameraFeeds.Count) % cameraFeeds.Count;
            SwitchToCamera(prevIndex);
        }
        #endregion

        #region Power & Anomaly Event Handlers
        private void HandlePowerCut()
        {
            isPowerOnline = false;

            // Turn off all cameras
            foreach (var feed in cameraFeeds)
            {
                if (feed.UnityCameraComponent != null)
                    feed.UnityCameraComponent.enabled = false;
            }

            // Set screen texture to NO SIGNAL / Static texture
            if (monitorScreenMaterial != null && noSignalStaticTexture != null)
            {
                monitorScreenMaterial.SetTexture("_MainTex", noSignalStaticTexture);
            }

            Debug.LogWarning("[CCTVController] Power Outage! CCTV Monitors displaying NO SIGNAL static.");
            OnSignalStateChanged?.Invoke(true);
        }

        private void HandlePowerRestored()
        {
            isPowerOnline = true;
            Debug.Log("[CCTVController] Generator Power Restored. Restoring CCTV camera feeds.");
            OnSignalStateChanged?.Invoke(false);
            SwitchToCamera(currentCameraIndex);
        }

        private void HandleAnomalySpawned(AnomalyData anomaly)
        {
            hasActiveAnomalyInView = anomaly.IsMimic && anomaly.Type != AnomalyType.None;
            if (hasActiveAnomalyInView)
            {
                Debug.LogWarning($"[CCTVController] MIMIC ANOMALY IN APPROACH! Interfacing static noise on CCTV feeds.");
            }
        }

        private void HandleInspectionSubmitted(InspectionResult result)
        {
            hasActiveAnomalyInView = false;
        }

        private void HandleTape0Distortion(float duration)
        {
            StartCoroutine(ApplyTemporaryCCTVStatic(duration));
        }

        private System.Collections.IEnumerator ApplyTemporaryCCTVStatic(float duration)
        {
            float originalStatic = currentStaticIntensity;
            currentStaticIntensity = 0.95f; // Heavy transmission interference
            Debug.LogWarning($"[CCTVController] Tape #0 playback interfering with CCTV video signal for {duration} seconds!");

            yield return new WaitForSeconds(duration);

            currentStaticIntensity = originalStatic;
        }
        #endregion
    }
}
`
  },
  {
    id: 'document_scanner',
    filename: 'DocumentScanner.cs',
    category: 'Systems',
    description: 'Vehicle & driver inspection controller displaying ID photo, license plate, thermal temp, and blacklight UV watermark. Handles Approve & Deny inspection submissions.',
    code: `using System;
using UnityEngine;
using UnityEngine.UI;
using TMPro;

namespace Route73.Systems
{
    using Route73.Core;
    using Route73.Data;
    using Route73.Interaction;

    /// <summary>
    /// Vehicle & Driver Inspection Controller for "Route 73: Night Shift".
    /// Displays driver credentials (ID Photo, License Plate, Thermal Temp, UV Watermark),
    /// responds to PlayerInteraction.OnUVTorchToggled to toggle UV security mark visibility,
    /// and handles Approve / Deny decisions linked to AnomalyManager.SubmitInspection().
    /// </summary>
    public class DocumentScanner : MonoBehaviour
    {
        #region Serialized UI References
        [Header("Document UI Displays")]
        [SerializeField] private Image driverPhotoDisplay;
        [SerializeField] private TextMeshProUGUI driverNameText;
        [SerializeField] private TextMeshProUGUI idNumberText;
        [SerializeField] private TextMeshProUGUI licensePlateText;
        [SerializeField] private TextMeshProUGUI thermalTempText;
        [SerializeField] private Image uvWatermarkOverlay;

        [Header("Thermal & UV Visual Settings")]
        [Tooltip("Color used for normal thermal readings (~36.5 - 37.2 C).")]
        [SerializeField] private Color normalThermalColor = Color.green;

        [Tooltip("Color used for abnormal mimic thermal readings (<20 C or >40 C).")]
        [SerializeField] private Color abnormalThermalColor = Color.red;

        [Header("Audio Feedback")]
        [SerializeField] private AudioSource scannerAudioSource;
        [SerializeField] private AudioClip approveStampSound;
        [SerializeField] private AudioClip denyStampSound;
        [SerializeField] private AudioClip uvScanBuzzSound;
        #endregion

        #region Private State
        private VehicleInstance currentVehicle;
        private bool isUVTorchActive = false;
        private bool isDocumentLoaded = false;
        #endregion

        #region C# Events / Actions
        /// <summary>
        /// Fired when document scanning is updated or vehicle inspection starts. Passes (VehicleID, IsLoaded).
        /// </summary>
        public static event Action<string, bool> OnDocumentScanUpdated;

        /// <summary>
        /// Fired when player approves entry. Passes VehicleId.
        /// </summary>
        public static event Action<string> OnVehicleApproved;

        /// <summary>
        /// Fired when player denies entry / quarantines driver. Passes VehicleId.
        /// </summary>
        public static event Action<string> OnVehicleDenied;
        #endregion

        #region Unity Lifecycle & Subscriptions
        private void OnEnable()
        {
            PlayerInteraction.OnUVTorchToggled += HandleUVTorchToggled;
            AnomalyManager.OnAnomalySpawned += HandleAnomalySpawned;
        }

        private void OnDisable()
        {
            PlayerInteraction.OnUVTorchToggled -= HandleUVTorchToggled;
            AnomalyManager.OnAnomalySpawned -= HandleAnomalySpawned;
        }

        private void Start()
        {
            ClearDisplay();
        }
        #endregion

        #region Inspection Initialization
        /// <summary>
        /// Loads incoming vehicle document credentials into booth display.
        /// Integrates directly with AnomalyManager data.
        /// </summary>
        public void LoadVehicleDocument(VehicleInstance vehicle)
        {
            if (vehicle == null || vehicle.DocumentData == null)
            {
                Debug.LogWarning("[DocumentScanner] Cannot load null vehicle or document data!");
                ClearDisplay();
                return;
            }

            currentVehicle = vehicle;
            isDocumentLoaded = true;

            DriverDocument doc = vehicle.DocumentData;

            // Update UI fields
            if (driverNameText != null) driverNameText.text = $"NAME: {doc.DriverName}";
            if (idNumberText != null) idNumberText.text = $"ID NO: {doc.IDNumber}";
            if (licensePlateText != null) licensePlateText.text = $"PLATE: {doc.ActualVehiclePlate}";

            if (driverPhotoDisplay != null)
            {
                driverPhotoDisplay.sprite = doc.DriverPortrait;
                driverPhotoDisplay.enabled = (doc.DriverPortrait != null);
            }

            // Thermal Reading display
            if (thermalTempText != null)
            {
                float temp = doc.ThermalBodyTempCelsius;
                thermalTempText.text = $"TEMP: {temp:F1}°C";
                
                // Highlight anomalous body temperature
                bool isNormalTemp = (temp >= 36.0f && temp <= 37.5f);
                thermalTempText.color = isNormalTemp ? normalThermalColor : abnormalThermalColor;
            }

            // UV Watermark setup (Only visible when UV Torch is active)
            UpdateUVWatermarkVisibility();

            Debug.Log($"[DocumentScanner] Credentials Loaded for Driver [{doc.DriverName}] - Vehicle Plate [{doc.ActualVehiclePlate}]");
            OnDocumentScanUpdated?.Invoke(vehicle.VehicleId, true);
        }

        public void ClearDisplay()
        {
            currentVehicle = null;
            isDocumentLoaded = false;

            if (driverNameText != null) driverNameText.text = "NAME: ---";
            if (idNumberText != null) idNumberText.text = "ID NO: ---";
            if (licensePlateText != null) licensePlateText.text = "PLATE: ---";
            if (thermalTempText != null) thermalTempText.text = "TEMP: --.-°C";
            if (driverPhotoDisplay != null) driverPhotoDisplay.enabled = false;
            if (uvWatermarkOverlay != null) uvWatermarkOverlay.enabled = false;

            OnDocumentScanUpdated?.Invoke(string.Empty, false);
        }
        #endregion

        #region UV Torch Interaction
        private void HandleUVTorchToggled(bool isTorchOn)
        {
            isUVTorchActive = isTorchOn;
            UpdateUVWatermarkVisibility();

            if (isUVTorchActive && isDocumentLoaded && scannerAudioSource != null && uvScanBuzzSound != null)
            {
                scannerAudioSource.PlayOneShot(uvScanBuzzSound, 0.4f);
            }
        }

        private void UpdateUVWatermarkVisibility()
        {
            if (uvWatermarkOverlay == null) return;

            // Watermark is ONLY visible if player has turned on UV Blacklight Flashlight [F]
            bool shouldShowWatermark = isDocumentLoaded && isUVTorchActive;
            uvWatermarkOverlay.enabled = shouldShowWatermark;

            if (shouldShowWatermark)
            {
                Debug.Log("[DocumentScanner] UV Watermark revealed under blacklight spectrum.");
            }
        }
        #endregion

        #region Inspection Decision Handlers
        /// <summary>
        /// Executes Approve Entry action when player presses [APPROVE] button on clipboard console.
        /// </summary>
        public void ApproveEntry()
        {
            if (!isDocumentLoaded || currentVehicle == null)
            {
                Debug.LogWarning("[DocumentScanner] No active vehicle document to approve!");
                return;
            }

            Debug.Log($"[DocumentScanner] [APPROVE] Stamped for Vehicle ID: {currentVehicle.VehicleId}");

            if (scannerAudioSource != null && approveStampSound != null)
            {
                scannerAudioSource.PlayOneShot(approveStampSound);
            }

            // Submit decision to AnomalyManager Singleton
            if (AnomalyManager.Instance != null)
            {
                AnomalyManager.Instance.SubmitInspection(
                    currentVehicle.VehicleId,
                    approve: true,
                    isActualMimic: currentVehicle.ActiveAnomaly.IsMimic,
                    anomalyType: currentVehicle.ActiveAnomaly.Type
                );
            }

            OnVehicleApproved?.Invoke(currentVehicle.VehicleId);
            ClearDisplay();
        }

        /// <summary>
        /// Executes Deny / Quarantine Entry action when player presses [DENY] button on console.
        /// </summary>
        public void DenyEntry()
        {
            if (!isDocumentLoaded || currentVehicle == null)
            {
                Debug.LogWarning("[DocumentScanner] No active vehicle document to deny!");
                return;
            }

            Debug.LogError($"[DocumentScanner] [DENY] Stamped for Vehicle ID: {currentVehicle.VehicleId}. Quarantining driver!");

            if (scannerAudioSource != null && denyStampSound != null)
            {
                scannerAudioSource.PlayOneShot(denyStampSound);
            }

            // Submit decision to AnomalyManager Singleton
            if (AnomalyManager.Instance != null)
            {
                AnomalyManager.Instance.SubmitInspection(
                    currentVehicle.VehicleId,
                    approve: false,
                    isActualMimic: currentVehicle.ActiveAnomaly.IsMimic,
                    anomalyType: currentVehicle.ActiveAnomaly.Type
                );
            }

            OnVehicleDenied?.Invoke(currentVehicle.VehicleId);
            ClearDisplay();
        }
        #endregion

        #region Event Subscriptions
        private void HandleAnomalySpawned(AnomalyData data)
        {
            // Auto-construct mock vehicle data if instantiated in test scene
            if (currentVehicle == null || currentVehicle.VehicleId != data.VehicleId)
            {
                DriverDocument testDoc = new DriverDocument
                {
                    DriverName = data.IsMimic ? "UNIDENTIFIED SUBJECT" : "MARCUS VANCE",
                    IDNumber = data.IsMimic ? "ERR-990-1973" : "R73-8821-4A",
                    ActualVehiclePlate = data.VehicleId,
                    ThermalBodyTempCelsius = data.IsMimic && data.Type == AnomalyType.UnnaturalThermalSignature ? 14.2f : 36.8f,
                    DriverPortrait = null
                };

                VehicleInstance testVehicle = new VehicleInstance
                {
                    VehicleId = data.VehicleId,
                    ModelName = "Sedan 1971",
                    DocumentData = testDoc,
                    ActiveAnomaly = data
                };

                LoadVehicleDocument(testVehicle);
            }
        }
        #endregion
    }
}
`
  },
  {
    id: 'fusebox_minigame',
    filename: 'FuseBoxMinigame.cs',
    category: 'Systems',
    description: 'Utility Room Power Panel Fuse Box Minigame implementing IInteractable. Triggered on power cuts; requires sequential breaker toggle or lever hold to reboot power.',
    code: `using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Route73.Systems
{
    using Route73.Core;
    using Route73.Interaction;

    /// <summary>
    /// Utility Room Power Panel Fuse Box Minigame for "Route 73: Night Shift".
    /// Implements IInteractable so player can click/press [E] on the utility panel during power blackouts.
    /// Requires toggling 4 breaker switches in the correct target sequence or holding down the master reboot lever.
    /// Calls GameStateManager.Instance.RestorePower() upon successful minigame completion.
    /// </summary>
    public class FuseBoxMinigame : MonoBehaviour, IInteractable
    {
        #region Serialized Fields & Breaker Config
        [Header("Breaker Panel Configuration")]
        [Tooltip("Total number of breaker switches on panel (Default: 4).")]
        [SerializeField] private int totalBreakers = 4;

        [Tooltip("Required switch sequence index (e.g. Breakers 2 -> 0 -> 3 -> 1). Left empty for auto-generated sequence.")]
        [SerializeField] private List<int> requiredSequence = new List<int>();

        [Header("Master Reboot Lever Option")]
        [Tooltip("If true, requires holding reboot lever down for rebootHoldDuration seconds instead of sequence.")]
        [SerializeField] private bool useHoldLeverMode = false;

        [Tooltip("Duration in seconds the player must hold the reboot lever.")]
        [SerializeField] private float rebootHoldDuration = 3.0f;

        [Header("Audio Feedback")]
        [SerializeField] private AudioSource fuseBoxAudioSource;
        [SerializeField] private AudioClip switchFlipSound;
        [SerializeField] private AudioClip sparkSound;
        [SerializeField] private AudioClip powerGridHumSound;
        #endregion

        #region Private State
        private bool isPowerCutActive = false;
        private bool[] breakerStates;
        private List<int> playerInputSequence = new List<int>();
        private float currentHoldTimer = 0f;
        private bool isHoldingLever = false;
        private bool isMinigameCompleted = false;
        #endregion

        #region C# Events / Actions
        /// <summary>
        /// Fired when breaker switch state changes. Passes (BreakerIndex, IsOn).
        /// </summary>
        public static event Action<int, bool> OnBreakerToggled;

        /// <summary>
        /// Fired when sequence progress changes. Passes (CurrentStep, TotalSteps).
        /// </summary>
        public static event Action<int, int> OnSequenceProgressUpdated;

        /// <summary>
        /// Fired when player makes an incorrect sequence toggle, resetting breakers.
        /// </summary>
        public static event Action OnSequenceFailed;

        /// <summary>
        /// Fired when power restoration sequence is completed.
        /// </summary>
        public static event Action OnFuseBoxRestored;
        #endregion

        #region Unity Lifecycle & Event Subscriptions
        private void Awake()
        {
            breakerStates = new bool[totalBreakers];
            GenerateDefaultSequenceIfNeeded();
        }

        private void OnEnable()
        {
            GameStateManager.OnPowerCut += HandlePowerCut;
            GameStateManager.OnPowerRestored += HandlePowerRestored;
        }

        private void OnDisable()
        {
            GameStateManager.OnPowerCut -= HandlePowerCut;
            GameStateManager.OnPowerRestored -= HandlePowerRestored;
        }

        private void Update()
        {
            if (isPowerCutActive && useHoldLeverMode && isHoldingLever)
            {
                currentHoldTimer += Time.deltaTime;
                float progress = Mathf.Clamp01(currentHoldTimer / rebootHoldDuration);
                OnSequenceProgressUpdated?.Invoke(Mathf.FloorToInt(progress * 100), 100);

                if (currentHoldTimer >= rebootHoldDuration && !isMinigameCompleted)
                {
                    CompletePowerRestoration();
                }
            }
        }
        #endregion

        #region Sequence Setup
        private void GenerateDefaultSequenceIfNeeded()
        {
            if (requiredSequence == null || requiredSequence.Count == 0)
            {
                requiredSequence = new List<int> { 1, 3, 0, 2 }; // Default sequence
            }
        }

        private void HandlePowerCut()
        {
            isPowerCutActive = true;
            isMinigameCompleted = false;
            currentHoldTimer = 0f;
            playerInputSequence.Clear();

            // Trip all breakers off
            for (int i = 0; i < breakerStates.Length; i++)
            {
                breakerStates[i] = false;
            }

            Debug.LogWarning("[FuseBoxMinigame] FUSE BOX TRIPPED! Sequence required to reboot booth power.");
            OnSequenceProgressUpdated?.Invoke(0, requiredSequence.Count);
        }

        private void HandlePowerRestored()
        {
            isPowerCutActive = false;
            isHoldingLever = false;
            currentHoldTimer = 0f;
        }
        #endregion

        #region IInteractable Implementation
        public bool CanInteract()
        {
            // Panel is interactable when power is cut and minigame is not yet solved
            return isPowerCutActive && !isMinigameCompleted;
        }

        public string GetInteractionPrompt()
        {
            if (!isPowerCutActive) return string.Empty;

            if (useHoldLeverMode)
            {
                return "Press [E] Hold Master Reboot Lever";
            }
            return $"Press [E] Flip Breaker Panel ({playerInputSequence.Count}/{requiredSequence.Count})";
        }

        public void Interact()
        {
            if (!CanInteract()) return;

            if (useHoldLeverMode)
            {
                // Start or advance lever hold
                isHoldingLever = true;
                if (fuseBoxAudioSource != null && powerGridHumSound != null)
                {
                    fuseBoxAudioSource.PlayOneShot(powerGridHumSound, 0.5f);
                }
            }
            else
            {
                // Toggle next breaker switch in sequence
                int nextTargetBreaker = requiredSequence[playerInputSequence.Count];
                ToggleBreaker(nextTargetBreaker);
            }
        }
        #endregion

        #region Sequence Logic
        /// <summary>
        /// Flips specified breaker index (0 to totalBreakers - 1).
        /// </summary>
        public void ToggleBreaker(int breakerIndex)
        {
            if (!isPowerCutActive || isMinigameCompleted) return;

            if (breakerIndex < 0 || breakerIndex >= totalBreakers) return;

            breakerStates[breakerIndex] = !breakerStates[breakerIndex];

            if (fuseBoxAudioSource != null && switchFlipSound != null)
            {
                fuseBoxAudioSource.PlayOneShot(switchFlipSound);
            }

            OnBreakerToggled?.Invoke(breakerIndex, breakerStates[breakerIndex]);

            // Check sequence order
            int expectedIndex = requiredSequence[playerInputSequence.Count];

            if (breakerIndex == expectedIndex)
            {
                playerInputSequence.Add(breakerIndex);
                Debug.Log($"[FuseBoxMinigame] Correct Breaker [{breakerIndex}] flipped! ({playerInputSequence.Count}/{requiredSequence.Count})");
                OnSequenceProgressUpdated?.Invoke(playerInputSequence.Count, requiredSequence.Count);

                if (playerInputSequence.Count >= requiredSequence.Count)
                {
                    CompletePowerRestoration();
                }
            }
            else
            {
                // Sequence error - spark & reset!
                Debug.LogError($"[FuseBoxMinigame] INCORRECT BREAKER [{breakerIndex}]! Grid sparked and reset!");

                if (fuseBoxAudioSource != null && sparkSound != null)
                {
                    fuseBoxAudioSource.PlayOneShot(sparkSound);
                }

                ResetBreakers();
            }
        }

        private void ResetBreakers()
        {
            playerInputSequence.Clear();
            for (int i = 0; i < breakerStates.Length; i++)
            {
                breakerStates[i] = false;
            }

            OnSequenceFailed?.Invoke();
            OnSequenceProgressUpdated?.Invoke(0, requiredSequence.Count);
        }

        private void CompletePowerRestoration()
        {
            isMinigameCompleted = true;
            isPowerCutActive = false;

            Debug.Log("[FuseBoxMinigame] SUCCESS! Generator grid re-engaged. Restoring booth power...");
            OnFuseBoxRestored?.Invoke();

            if (fuseBoxAudioSource != null && powerGridHumSound != null)
            {
                fuseBoxAudioSource.PlayOneShot(powerGridHumSound);
            }

            // Restore power via GameStateManager Singleton
            if (GameStateManager.Instance != null)
            {
                GameStateManager.Instance.RestorePower();
            }
        }
        #endregion
    }
}
`
  },
  {
    id: 'tape0_secret',
    filename: 'Tape0Secret.cs',
    category: 'Systems',
    description: 'Secret item & cassette VCR player system implementing IInteractable. Unlocks desk drawer with key, collects Tape #0, plays analog audio log, and distorts CCTV screens for 5 seconds.',
    code: `using System;
using System.Collections;
using UnityEngine;

namespace Route73.Systems
{
    using Route73.Core;
    using Route73.Interaction;

    /// <summary>
    /// Secret Item & Cassette Player System for "Route 73: Night Shift".
    /// Implements IInteractable to handle a two-stage secret discovery:
    /// Stage A: Unlocking the hidden desk drawer using key requirement or interaction.
    /// Stage B: Collecting Tape #0 and inserting it into the VCR/Cassette player on the guard desk.
    /// Playing Tape #0 fires OnTape0Played, calls AnomalyManager.Instance.DiscoverTape0(),
    /// and temporarily distorts CCTV screens for 5 seconds.
    /// </summary>
    public class Tape0Secret : MonoBehaviour, IInteractable
    {
        #region Serialized Fields & Configuration
        [Header("Secret Tape State")]
        [Tooltip("If true, drawer must be unlocked before Tape #0 can be collected.")]
        [SerializeField] private bool isDrawerLocked = true;

        [Tooltip("Does the player hold the drawer key? (Can be toggled by picking up desk key).")]
        [SerializeField] private bool hasDrawerKey = false;

        [Tooltip("Has Tape #0 been collected into inventory?")]
        [SerializeField] private bool isTapeCollected = false;

        [Tooltip("Has Tape #0 been inserted into the VCR Cassette Player?")]
        [SerializeField] private bool isTapeInserted = false;

        [Header("Cassette VCR Player & Audio")]
        [SerializeField] private AudioSource cassetteAudioSource;
        [SerializeField] private AudioClip drawerUnlockSound;
        [SerializeField] private AudioClip tapeInsertSound;
        [SerializeField] private AudioClip classifiedStaticAudioLog;

        [Header("CCTV Screen Distortion Effect")]
        [Tooltip("Duration in seconds that CCTV screens distort upon playing Tape #0.")]
        [SerializeField] private float cctvDistortionDuration = 5.0f;
        #endregion

        #region C# Events / Actions
        /// <summary>
        /// Fired when the secret desk drawer is unlocked.
        /// </summary>
        public static event Action OnDrawerUnlocked;

        /// <summary>
        /// Fired when Tape #0 is collected from the unlocked drawer.
        /// </summary>
        public static event Action OnTape0Collected;

        /// <summary>
        /// Fired when Tape #0 is inserted and begins playing on the cassette player. Passes audio log length.
        /// </summary>
        public static event Action<float> OnTape0Played;

        /// <summary>
        /// Fired to trigger temporary 5-second CCTV screen distortion.
        /// </summary>
        public static event Action<float> OnCCTVStaticDistortionTriggered;
        #endregion

        #region IInteractable Implementation
        public bool CanInteract()
        {
            // Can interact if drawer is locked, tape is uncollected, or tape needs insertion
            return !isTapeInserted;
        }

        public string GetInteractionPrompt()
        {
            if (isDrawerLocked)
            {
                return hasDrawerKey ? "Press [E] Unlock Drawer with Desk Key" : "Locked Drawer (Requires Desk Key)";
            }

            if (!isTapeCollected)
            {
                return "Press [E] Take Cassette Tape #0 ('Project Mirror')";
            }

            if (!isTapeInserted)
            {
                return "Press [E] Insert Tape #0 into Guard VCR Player";
            }

            return string.Empty;
        }

        public void Interact()
        {
            if (!CanInteract()) return;

            // Stage 1: Unlock Drawer
            if (isDrawerLocked)
            {
                if (hasDrawerKey)
                {
                    UnlockDrawer();
                }
                else
                {
                    Debug.LogWarning("[Tape0Secret] Desk drawer is locked tight. Search for the desk key in the booth!");
                }
                return;
            }

            // Stage 2: Collect Tape #0
            if (!isTapeCollected)
            {
                CollectTape();
                return;
            }

            // Stage 3: Insert & Play Tape #0
            if (!isTapeInserted)
            {
                PlayTapeInVCR();
            }
        }
        #endregion

        #region Secret Sequence Logic
        /// <summary>
        /// Key pickup trigger to grant player the desk key.
        /// </summary>
        public void PickUpDeskKey()
        {
            hasDrawerKey = true;
            Debug.Log("[Tape0Secret] Desk Key acquired! Can now unlock secret drawer.");
        }

        private void UnlockDrawer()
        {
            isDrawerLocked = false;
            Debug.Log("[Tape0Secret] Drawer unlocked with Desk Key!");

            if (cassetteAudioSource != null && drawerUnlockSound != null)
            {
                cassetteAudioSource.PlayOneShot(drawerUnlockSound);
            }

            OnDrawerUnlocked?.Invoke();
        }

        private void CollectTape()
        {
            isTapeCollected = true;
            Debug.Log("[Tape0Secret] Cassette Tape #0 ('1973 Transmission') collected into hands!");

            // Inform AnomalyManager of secret discovery
            if (AnomalyManager.Instance != null)
            {
                AnomalyManager.Instance.DiscoverTape0();
            }

            OnTape0Collected?.Invoke();
        }

        private void PlayTapeInVCR()
        {
            isTapeInserted = true;
            Debug.Log("[Tape0Secret] Tape #0 inserted into VCR! Playing classified audio log...");

            if (cassetteAudioSource != null && tapeInsertSound != null)
            {
                cassetteAudioSource.PlayOneShot(tapeInsertSound);
            }

            if (cassetteAudioSource != null && classifiedStaticAudioLog != null)
            {
                cassetteAudioSource.PlayOneShot(classifiedStaticAudioLog);
            }

            float logLength = classifiedStaticAudioLog != null ? classifiedStaticAudioLog.length : 12.0f;
            OnTape0Played?.Invoke(logLength);

            // Temporarily distort CCTV monitors for 5 seconds
            TriggerCCTVDistortion();
        }

        private void TriggerCCTVDistortion()
        {
            Debug.LogWarning($"[Tape0Secret] Transmitting high-frequency feedback to CCTV monitors for {cctvDistortionDuration}s!");
            OnCCTVStaticDistortionTriggered?.Invoke(cctvDistortionDuration);
        }
        #endregion
    }
}
`
  },
  {
    id: 'main_menu_manager',
    filename: 'MainMenuManager.cs',
    category: 'UI Systems',
    description: 'Manages Main Menu dual-mode selection (Quick Demo vs Full Campaign), dynamic descriptions, settings toggle, and shift launch.',
    code: `using System;
using UnityEngine;
using UnityEngine.UI;
using TMPro;
using UnityEngine.EventSystems;
using UnityEngine.SceneManagement;

namespace Route73.UI
{
    using Route73.Core;

    /// <summary>
    /// UI Controller for the "Route 73: Night Shift" Main Menu.
    /// Manages dual-mode selection (Quick Demo vs Full Campaign), dynamic mode descriptions,
    /// settings panel toggle, and launching game shifts via GameStateManager.
    /// </summary>
    public class MainMenuManager : MonoBehaviour
    {
        #region UI References
        [Header("Mode Selection Buttons")]
        [SerializeField] private Button quickDemoButton;
        [SerializeField] private Button fullCampaignButton;
        [SerializeField] private Button settingsButton;
        [SerializeField] private Button quitButton;

        [Header("Dynamic Description Panel")]
        [SerializeField] private TextMeshProUGUI modeTitleText;
        [SerializeField] private TextMeshProUGUI modeDescriptionText;
        [SerializeField] private TextMeshProUGUI modeSpecDetailsText;
        [SerializeField] private GameObject descriptionPanel;

        [Header("Settings & Sub-Panels")]
        [SerializeField] private GameObject settingsPanel;
        [SerializeField] private Slider masterVolumeSlider;
        [SerializeField] private Toggle crtScanlinesToggle;

        [Header("Scene Transition")]
        [Tooltip("Name of the main toll booth game scene")]
        [SerializeField] private string gameSceneName = "Route73_TollBooth";
        [SerializeField] private CanvasGroup mainMenuCanvasGroup;
        #endregion

        #region Mode Description Constants
        private const string DEMO_TITLE = "QUICK DEMO / RECRUITER MODE";
        private const string DEMO_DESC = "A condensed 10-minute fast evaluation slice engineered specifically for portfolio reviewers and technical recruiters.";
        private const string DEMO_SPECS = "• 3x Clock Speed (Accelerated Shift)\n• Fixed Event Triggers (Guaranteed Anomaly Sequence)\n• Recruiter Metrics & Code Architecture Summary at 06:00 AM";

        private const string CAMPAIGN_TITLE = "FULL CAMPAIGN (1998 NIGHT SHIFT)";
        private const string CAMPAIGN_DESC = "The complete 1998 psychological horror experience. Manage incoming drivers, power outages, and uncover the secret of Site 73.";
        private const string CAMPAIGN_SPECS = "• 1x Real-Time Speed (Standard Shift Pacing)\n• Dynamic Anomaly Spawns (20% → 85% Scaling Curve)\n• Full Narrative Lore, VHS Tapes, & Multiple Endings";
        #endregion

        #region Events
        /// <summary>
        /// Fired when a game mode is launched from the main menu. Passes selected GameMode.
        /// </summary>
        public static event Action<GameMode> OnGameModeLaunched;
        #endregion

        private GameMode selectedMode = GameMode.QuickDemo;

        private void Start()
        {
            SetupButtonListeners();
            DisplayModeInfo(GameMode.QuickDemo); // Default highlight
        }

        private void SetupButtonListeners()
        {
            if (quickDemoButton != null)
            {
                quickDemoButton.onClick.AddListener(() => LaunchMode(GameMode.QuickDemo));
                AddHoverTrigger(quickDemoButton, () => DisplayModeInfo(GameMode.QuickDemo));
            }

            if (fullCampaignButton != null)
            {
                fullCampaignButton.onClick.AddListener(() => LaunchMode(GameMode.FullCampaign));
                AddHoverTrigger(fullCampaignButton, () => DisplayModeInfo(GameMode.FullCampaign));
            }

            if (settingsButton != null)
            {
                settingsButton.onClick.AddListener(ToggleSettingsPanel);
            }

            if (quitButton != null)
            {
                quitButton.onClick.AddListener(QuitGame);
            }
        }

        private void AddHoverTrigger(Button button, UnityEngine.Events.UnityAction onHover)
        {
            EventTrigger trigger = button.gameObject.GetComponent<EventTrigger>();
            if (trigger == null) trigger = button.gameObject.AddComponent<EventTrigger>();

            EventTrigger.Entry entry = new EventTrigger.Entry
            {
                eventID = EventTriggerType.PointerEnter
            };
            entry.callback.AddListener((data) => { onHover.Invoke(); });
            trigger.triggers.Add(entry);
        }

        public void DisplayModeInfo(GameMode mode)
        {
            selectedMode = mode;
            if (descriptionPanel != null) descriptionPanel.SetActive(true);

            if (mode == GameMode.QuickDemo)
            {
                if (modeTitleText != null) modeTitleText.text = DEMO_TITLE;
                if (modeDescriptionText != null) modeDescriptionText.text = DEMO_DESC;
                if (modeSpecDetailsText != null) modeSpecDetailsText.text = DEMO_SPECS;
            }
            else
            {
                if (modeTitleText != null) modeTitleText.text = CAMPAIGN_TITLE;
                if (modeDescriptionText != null) modeDescriptionText.text = CAMPAIGN_DESC;
                if (modeSpecDetailsText != null) modeSpecDetailsText.text = CAMPAIGN_SPECS;
            }
        }

        public void LaunchMode(GameMode mode)
        {
            Debug.Log($"[MainMenuManager] Launching Mode: {mode}");

            // Configure GameStateManager with chosen mode
            if (GameStateManager.Instance != null)
            {
                GameStateManager.Instance.ConfigureGameMode(mode);
            }

            // Broadcast event
            OnGameModeLaunched?.Invoke(mode);

            // Transition UI / Load Scene
            if (mainMenuCanvasGroup != null)
            {
                mainMenuCanvasGroup.interactable = false;
                mainMenuCanvasGroup.blocksRaycasts = false;
            }

            if (GameStateManager.Instance != null)
            {
                GameStateManager.Instance.StartShift();
            }
            else
            {
                SceneManager.LoadScene(gameSceneName);
            }
        }

        public void ToggleSettingsPanel()
        {
            if (settingsPanel != null)
            {
                settingsPanel.SetActive(!settingsPanel.activeSelf);
            }
        }

        public void QuitGame()
        {
            Debug.Log("[MainMenuManager] Quitting Route 73...");
            #if UNITY_EDITOR
            UnityEditor.EditorApplication.isPlaying = false;
            #else
            Application.Quit();
            #endif
        }
    }
}
`
  },
  {
    id: 'driver_database',
    filename: 'DriverDatabase.cs',
    category: 'Data Models',
    description: 'Dynamic Driver Database & Biometric Glitch Engine implementing DriverData ScriptableObject, Singleton manager, 6 human driver profiles, and Mimic Mutator.',
    code: `using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Route73.Data
{
    /// <summary>
    /// Data Container class representing a 1998 driver credential profile.
    /// Can be stored as a ScriptableObject asset or instantiated at runtime.
    /// </summary>
    [CreateAssetMenu(fileName = "NewDriverData", menuName = "Route 73/Driver Data")]
    public class DriverData : ScriptableObject
    {
        [Header("Credential Core Information")]
        public string driverName = "John Vance";
        public string licensePlate = "R73-8829";
        public string permitNumber = "PERMIT-7392-OK";
        public Sprite photoSprite;
        public Sprite uvWatermarkSprite;

        [Header("Biometric Properties")]
        [Tooltip("Body temperature in degrees Celsius (Standard human: 36.5°C - 37.5°C)")]
        public float bodyTemperature = 36.8f;

        [Tooltip("Voice pitch multiplier (Standard human: 0.95f - 1.05f)")]
        public float voicePitch = 1.0f;

        [Header("Anomalous Status")]
        public bool isAnomalous = false;
        public string anomalyTypeDescription = "None (Human Verified)";

        /// <summary>
        /// Creates a deep copy of this DriverData instance to prevent modifying inspector asset templates.
        /// </summary>
        public DriverData Clone()
        {
            DriverData clone = ScriptableObject.CreateInstance<DriverData>();
            clone.driverName = this.driverName;
            clone.licensePlate = this.licensePlate;
            clone.permitNumber = this.permitNumber;
            clone.photoSprite = this.photoSprite;
            clone.uvWatermarkSprite = this.uvWatermarkSprite;
            clone.bodyTemperature = this.bodyTemperature;
            clone.voicePitch = this.voicePitch;
            clone.isAnomalous = this.isAnomalous;
            clone.anomalyTypeDescription = this.anomalyTypeDescription;
            return clone;
        }
    }

    /// <summary>
    /// Mutation Enum types for Mimic Imposter Generation.
    /// </summary>
    public enum AnomalyGlitchType
    {
        ThermalDrop,           // Uncanny cold (<18°C) or fever (>42°C)
        UVWatermarkCorrupted,  // Missing or corrupted security watermark
        PermitMismatch,        // Invalid highway permit format
        OcularMutation,        // Pupil or facial anomaly on photograph
        SyntheticVoice         // Unnatural pitch distortion (0.5f or 1.6f)
    }

    /// <summary>
    /// Dynamic Driver Database & Biometric Glitch Engine for "Route 73: Night Shift".
    /// Singleton manager holding human driver profiles and generating anomalous Mimic imposters
    /// with realistic 1998 credential glitches.
    /// </summary>
    public class DriverDatabase : MonoBehaviour
    {
        #region Singleton
        public static DriverDatabase Instance { get; private set; }

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Destroy(gameObject);
                return;
            }
            Instance = this;
            InitializeDefaultPool();
        }
        #endregion

        #region Inspector Pools
        [Header("Human Driver Pool")]
        [Tooltip("Master pool of at least 6 valid human driver profiles.")]
        [SerializeField] private List<DriverData> humanDriverPool = new List<DriverData>();

        [Header("Anomalous Glitch Sprites")]
        [Tooltip("Sprites showing broken, missing, or glitched UV stamps.")]
        [SerializeField] private List<Sprite> corruptedWatermarkSprites = new List<Sprite>();

        [Tooltip("Sprites showing ocular mutations, uncanny pupil shifts, or distorted faces.")]
        [SerializeField] private List<Sprite> anomalousPhotoSprites = new List<Sprite>();
        #endregion

        #region Private State
        private DriverData activeDriver;
        #endregion

        #region C# Public Static Events
        /// <summary>
        /// Fired whenever a new driver profile is generated for inspection.
        /// </summary>
        public static event Action<DriverData> OnDriverGenerated;
        #endregion

        #region Core Mutator Logic
        /// <summary>
        /// Generates a DriverData profile.
        /// If isMimic is false: Clones a clean human profile.
        /// If isMimic is true: Clones a human profile and applies 1-2 biometric anomalies.
        /// </summary>
        public DriverData GenerateDriverProfile(bool isMimic)
        {
            if (humanDriverPool == null || humanDriverPool.Count == 0)
            {
                Debug.LogWarning("[DriverDatabase] Human Driver Pool is empty! Initializing default fallback profiles.");
                InitializeDefaultPool();
            }

            // Select random base profile & deep clone
            int randomIndex = UnityEngine.Random.Range(0, humanDriverPool.Count);
            DriverData baseProfile = humanDriverPool[randomIndex];
            DriverData generatedProfile = baseProfile.Clone();

            if (!isMimic)
            {
                generatedProfile.isAnomalous = false;
                generatedProfile.anomalyTypeDescription = "None (Human Verified)";
                activeDriver = generatedProfile;
                OnDriverGenerated?.Invoke(activeDriver);
                return activeDriver;
            }

            // Apply Mimic Mutations (1 or 2 distinct anomalies)
            generatedProfile.isAnomalous = true;
            int numMutations = UnityEngine.Random.Range(1, 3);
            List<AnomalyGlitchType> availableGlitches = new List<AnomalyGlitchType>
            {
                AnomalyGlitchType.ThermalDrop,
                AnomalyGlitchType.UVWatermarkCorrupted,
                AnomalyGlitchType.PermitMismatch,
                AnomalyGlitchType.OcularMutation,
                AnomalyGlitchType.SyntheticVoice
            };

            List<string> appliedDescriptions = new List<string>();

            for (int i = 0; i < numMutations; i++)
            {
                if (availableGlitches.Count == 0) break;

                int glitchIndex = UnityEngine.Random.Range(0, availableGlitches.Count);
                AnomalyGlitchType selectedGlitch = availableGlitches[glitchIndex];
                availableGlitches.RemoveAt(glitchIndex);

                switch (selectedGlitch)
                {
                    case AnomalyGlitchType.ThermalDrop:
                        float coldTemp = UnityEngine.Random.Range(10.0f, 18.0f);
                        generatedProfile.bodyTemperature = coldTemp;
                        appliedDescriptions.Add($"Hypothermic Signature ({coldTemp:F1}°C)");
                        break;

                    case AnomalyGlitchType.UVWatermarkCorrupted:
                        if (corruptedWatermarkSprites != null && corruptedWatermarkSprites.Count > 0)
                        {
                            int sprIdx = UnityEngine.Random.Range(0, corruptedWatermarkSprites.Count);
                            generatedProfile.uvWatermarkSprite = corruptedWatermarkSprites[sprIdx];
                        }
                        else
                        {
                            generatedProfile.uvWatermarkSprite = null;
                        }
                        appliedDescriptions.Add("Corrupted / Missing UV Stamp");
                        break;

                    case AnomalyGlitchType.PermitMismatch:
                        string[] invalidPermits = { "S73-ERR-00", "VOID-PERMIT-98", "MIMIC-SIG-73", "DENIED-EXPIRED" };
                        generatedProfile.permitNumber = invalidPermits[UnityEngine.Random.Range(0, invalidPermits.Length)];
                        appliedDescriptions.Add($"Mismatched Permit ID ({generatedProfile.permitNumber})");
                        break;

                    case AnomalyGlitchType.OcularMutation:
                        if (anomalousPhotoSprites != null && anomalousPhotoSprites.Count > 0)
                        {
                            int photoIdx = UnityEngine.Random.Range(0, anomalousPhotoSprites.Count);
                            generatedProfile.photoSprite = anomalousPhotoSprites[photoIdx];
                        }
                        appliedDescriptions.Add("Ocular / Facial Pupil Mutation");
                        break;

                    case AnomalyGlitchType.SyntheticVoice:
                        float distortedPitch = (UnityEngine.Random.value > 0.5f) ? UnityEngine.Random.Range(0.45f, 0.65f) : UnityEngine.Random.Range(1.55f, 1.75f);
                        generatedProfile.voicePitch = distortedPitch;
                        appliedDescriptions.Add($"Synthetic Voice Pitch ({distortedPitch:F2}x)");
                        break;
                }
            }

            generatedProfile.anomalyTypeDescription = string.Join(" + ", appliedDescriptions);
            activeDriver = generatedProfile;

            Debug.LogWarning($"[DriverDatabase] MIMIC GENERATED: {generatedProfile.driverName} | Anomaly: {generatedProfile.anomalyTypeDescription}");
            OnDriverGenerated?.Invoke(activeDriver);

            return activeDriver;
        }

        /// <summary>
        /// Returns the currently active driver profile generated for inspection.
        /// </summary>
        public DriverData GetActiveDriver()
        {
            return activeDriver;
        }

        private void InitializeDefaultPool()
        {
            if (humanDriverPool != null && humanDriverPool.Count >= 6) return;

            humanDriverPool = new List<DriverData>();

            string[] names = { "John Vance", "Elena Rostova", "Marcus Miller", "Sarah Jenkins", "David Kross", "Claire Bennet" };
            string[] plates = { "R73-8829", "S73-4012", "A98-5521", "B73-9023", "K73-1102", "C98-7734" };
            string[] permits = { "S73-PERMIT-01", "S73-PERMIT-02", "S73-PERMIT-03", "S73-PERMIT-04", "S73-PERMIT-05", "S73-PERMIT-06" };

            for (int i = 0; i < names.Length; i++)
            {
                DriverData data = ScriptableObject.CreateInstance<DriverData>();
                data.driverName = names[i];
                data.licensePlate = plates[i];
                data.permitNumber = permits[i];
                data.bodyTemperature = UnityEngine.Random.Range(36.5f, 37.3f);
                data.voicePitch = UnityEngine.Random.Range(0.98f, 1.02f);
                data.isAnomalous = false;
                data.anomalyTypeDescription = "None (Human Verified)";
                humanDriverPool.Add(data);
            }
        }
        #endregion
    }
}
`
  },
  {
    id: 'retro_cctv_renderer',
    filename: 'RetroCCTVRenderer.cs',
    category: 'UI Systems',
    description: 'URP CRT shader controller, phosphor glow tinting, vehicle headlight rain particle overlays, and camera static interference near Mimics.',
    code: `using System;
using UnityEngine;
using UnityEngine.UI;

namespace Route73.TechnicalArt
{
    using Route73.Core;
    using Route73.Systems;

    /// <summary>
    /// Technical Art Controller for the 1998 CCTV Terminal in Unity URP.
    /// Manages CRT scanline pass materials, phosphor tinting (Amber/Green), static noise grain,
    /// dynamic rain/headlight overlays when vehicles approach, and static spikes near Mimics.
    /// </summary>
    public class RetroCCTVRenderer : MonoBehaviour
    {
        #region Material & Shader Properties
        [Header("CRT Material & Shader References")]
        [SerializeField] private Material crtPostProcessMaterial;
        [SerializeField] private RawImage cctvDisplayRawImage;

        [Header("CRT Aesthetic Colors")]
        [SerializeField] private Color greenPhosphorTint = new Color(0.2f, 1.0f, 0.4f, 1.0f);
        [SerializeField] private Color amberPhosphorTint = new Color(1.0f, 0.7f, 0.1f, 1.0f);
        [SerializeField] private Color blackoutColor = new Color(0.05f, 0.05f, 0.05f, 1.0f);

        [Header("Distortion Parameters")]
        [Range(0f, 1f)] [SerializeField] private float defaultStaticNoiseIntensity = 0.08f;
        [Range(0f, 1f)] [SerializeField] private float mimicStaticDistortionIntensity = 0.75f;
        [Range(0f, 1f)] [SerializeField] private float scanlineDensity = 0.5f;

        [Header("Vehicle Approaching Visual Overlays")]
        [SerializeField] private ParticleSystem rainParticleSystem;
        [SerializeField] private Light vehicleHeadlightSpotlight;
        [SerializeField] private AnimationCurve headlightFlickerCurve;
        #endregion

        private bool isMimicInActiveView = false;
        private bool isPowerCutActive = false;
        private float currentStaticLevel = 0.08f;

        private void OnEnable()
        {
            GameStateManager.OnPowerCut += HandlePowerCut;
            GameStateManager.OnPowerRestored += HandlePowerRestored;
            AnomalyManager.OnAnomalySpawned += HandleAnomalySpawned;
            CCTVController.OnCameraSwitched += HandleCameraSwitched;
        }

        private void OnDisable()
        {
            GameStateManager.OnPowerCut -= HandlePowerCut;
            GameStateManager.OnPowerRestored -= HandlePowerRestored;
            AnomalyManager.OnAnomalySpawned -= HandleAnomalySpawned;
            CCTVController.OnCameraSwitched -= HandleCameraSwitched;
        }

        private void Start()
        {
            ApplyCRTMaterialSettings(greenPhosphorTint, defaultStaticNoiseIntensity);
        }

        private void Update()
        {
            if (isPowerCutActive) return;

            // Animate CRT scanline jitter
            if (crtPostProcessMaterial != null)
            {
                float time = Time.time;
                crtPostProcessMaterial.SetFloat("_ScanlineOffset", (time * 12f) % 1.0f);

                // Smoothly lerp static intensity based on Mimic proximity
                float targetStatic = isMimicInActiveView ? mimicStaticDistortionIntensity : defaultStaticNoiseIntensity;
                currentStaticLevel = Mathf.Lerp(currentStaticLevel, targetStatic, Time.deltaTime * 5f);
                crtPostProcessMaterial.SetFloat("_NoiseIntensity", currentStaticLevel);
            }

            // Headlight flicker animation when vehicle is present
            if (vehicleHeadlightSpotlight != null && vehicleHeadlightSpotlight.enabled)
            {
                float flicker = headlightFlickerCurve.Evaluate(Time.time % 1.0f);
                vehicleHeadlightSpotlight.intensity = Mathf.Lerp(2.5f, 4.0f, flicker);
            }
        }

        private void ApplyCRTMaterialSettings(Color phosphorColor, float noiseLevel)
        {
            if (crtPostProcessMaterial == null) return;

            crtPostProcessMaterial.SetColor("_PhosphorColor", phosphorColor);
            crtPostProcessMaterial.SetFloat("_NoiseIntensity", noiseLevel);
            crtPostProcessMaterial.SetFloat("_ScanlineDensity", scanlineDensity);
        }

        private void HandlePowerCut()
        {
            isPowerCutActive = true;
            ApplyCRTMaterialSettings(blackoutColor, 0.95f); // Blackout heavy noise

            if (vehicleHeadlightSpotlight != null) vehicleHeadlightSpotlight.enabled = false;
            Debug.Log("[RetroCCTVRenderer] Power Cut applied to CCTV renderer.");
        }

        private void HandlePowerRestored()
        {
            isPowerCutActive = false;
            ApplyCRTMaterialSettings(greenPhosphorTint, defaultStaticNoiseIntensity);
            Debug.Log("[RetroCCTVRenderer] Power Restored to CCTV renderer.");
        }

        private void HandleAnomalySpawned(AnomalyType type, AnomalySeverity severity)
        {
            // If Anomaly is active, increase CCTV static interference on Gate Camera (CAM 01)
            isMimicInActiveView = (type != AnomalyType.None);
        }

        private void HandleCameraSwitched(int newCamIndex)
        {
            // Flash camera switch static impulse
            if (crtPostProcessMaterial != null)
            {
                crtPostProcessMaterial.SetFloat("_NoiseImpulse", 1.0f);
            }

            // Phosphor color varies slightly per camera feed
            Color targetColor = (newCamIndex == 4) ? amberPhosphorTint : greenPhosphorTint;
            ApplyCRTMaterialSettings(targetColor, currentStaticLevel);
        }
    }
}
`
  },
  {
    id: 'guard_desk_ui_controller',
    filename: 'GuardDeskUIController.cs',
    category: 'UI Systems',
    description: '1998 Guard Desk UI controller managing heavy Red/Green physical desk switches, mechanical audio triggers, and UV blacklight overlay toggles.',
    code: `using System;
using UnityEngine;
using UnityEngine.UI;
using TMPro;

namespace Route73.UI
{
    using Route73.Core;
    using Route73.Systems;

    /// <summary>
    /// UI Controller for the 1998 Industrial Guard Desk in "Route 73: Night Shift".
    /// Controls tactile desk interactions: Heavy Red (Deny/Quarantine) and Green (Approve) physical desk switches,
    /// mechanical button audio hooks, monospaced terminal styling, and blacklight UV watermark reveals on documents.
    /// </summary>
    public class GuardDeskUIController : MonoBehaviour
    {
        #region UI Switches & Buttons
        [Header("Physical Desk Switches")]
        [SerializeField] private Button approveDeskSwitch;  // Heavy Green Switch
        [SerializeField] private Button denyDeskSwitch;     // Heavy Red Switch
        [SerializeField] private Image greenSwitchLight;
        [SerializeField] private Image redSwitchLight;

        [Header("Document Viewer & UV Torch Overlay")]
        [SerializeField] private Image driverPhotoDisplay;
        [SerializeField] private TextMeshProUGUI driverNameText;
        [SerializeField] private TextMeshProUGUI licensePlateText;
        [SerializeField] private TextMeshProUGUI thermalTemperatureText;
        [SerializeField] private Image uvWatermarkOverlayImage; // Revealed under UV Torch ([F])

        [Header("Terminal Monospaced Display")]
        [SerializeField] private TextMeshProUGUI terminalStatusText;
        [SerializeField] private GameObject crtMonitorBezelFrame;

        [Header("Audio Triggers")]
        [SerializeField] private AudioSource mechanicalSwitchAudioSource;
        [SerializeField] private AudioClip switchPressClip;
        [SerializeField] private AudioClip uvTorchToggleClip;
        #endregion

        #region Internal State
        private bool isUVTorchActive = false;
        private bool isDocumentLoaded = false;
        #endregion

        private void OnEnable()
        {
            PlayerInteraction.OnUVTorchToggled += HandleUVTorchToggled;
            DocumentScanner.OnInspectionSubmitted += HandleInspectionSubmitted;
        }

        private void OnDisable()
        {
            PlayerInteraction.OnUVTorchToggled -= HandleUVTorchToggled;
            DocumentScanner.OnInspectionSubmitted -= HandleInspectionSubmitted;
        }

        private void Start()
        {
            SetupDeskSwitchListeners();
            UpdateUVWatermarkVisibility();
            SetTerminalStatus("WAITING FOR VEHICLE APPROACH... [ROUTE 73 TOLL GATE]");
        }

        private void SetupDeskSwitchListeners()
        {
            if (approveDeskSwitch != null)
            {
                approveDeskSwitch.onClick.AddListener(() => OnDeskSwitchPressed(approved: true));
            }

            if (denyDeskSwitch != null)
            {
                denyDeskSwitch.onClick.AddListener(() => OnDeskSwitchPressed(approved: false));
            }
        }

        private void OnDeskSwitchPressed(bool approved)
        {
            PlayMechanicalSound(switchPressClip);

            // Animate switch lights
            if (approved && greenSwitchLight != null)
            {
                greenSwitchLight.color = Color.green;
                Invoke(nameof(ResetSwitchLights), 0.5f);
            }
            else if (!approved && redSwitchLight != null)
            {
                redSwitchLight.color = Color.red;
                Invoke(nameof(ResetSwitchLights), 0.5f);
            }

            string actionLabel = approved ? "VERIFIED & PASSED" : "DENIED / QUARANTINED";
            SetTerminalStatus($"DECISION RECORDED: {actionLabel}");

            Debug.Log($"[GuardDeskUIController] Physical Desk Switch Triggered: Approved={approved}");
        }

        private void ResetSwitchLights()
        {
            if (greenSwitchLight != null) greenSwitchLight.color = new Color(0f, 0.5f, 0f, 1f);
            if (redSwitchLight != null) redSwitchLight.color = new Color(0.5f, 0f, 0f, 1f);
        }

        private void HandleUVTorchToggled(bool isTorchOn)
        {
            isUVTorchActive = isTorchOn;
            PlayMechanicalSound(uvTorchToggleClip);
            UpdateUVWatermarkVisibility();

            SetTerminalStatus(isTorchOn ? "UV BLACKLIGHT TORCH: [ACTIVE]" : "UV BLACKLIGHT TORCH: [OFF]");
        }

        private void UpdateUVWatermarkVisibility()
        {
            if (uvWatermarkOverlayImage == null) return;

            // UV Watermark is ONLY visible when UV torch is toggled ON and a document is loaded
            bool shouldShow = isUVTorchActive && isDocumentLoaded;
            uvWatermarkOverlayImage.gameObject.SetActive(shouldShow);
        }

        public void PopulateDriverDocument(string name, string plate, float temp, bool hasValidUV)
        {
            isDocumentLoaded = true;

            if (driverNameText != null) driverNameText.text = $"NAME: {name}";
            if (licensePlateText != null) licensePlateText.text = $"PLATE: {plate}";
            if (thermalTemperatureText != null)
            {
                thermalTemperatureText.text = $"TEMP: {temp:F1}°C";
                thermalTemperatureText.color = (temp < 20.0f) ? Color.cyan : Color.white;
            }

            UpdateUVWatermarkVisibility();
            SetTerminalStatus($"DOCUMENT LOADED: {name} | CHECK CREDENTIALS");
        }

        private void HandleInspectionSubmitted(bool approved, bool wasCorrect)
        {
            isDocumentLoaded = false;
            UpdateUVWatermarkVisibility();
        }

        public void SetTerminalStatus(string statusMessage)
        {
            if (terminalStatusText != null)
            {
                terminalStatusText.text = $"> 1998 SITE-73 TERMINAL\n> {statusMessage}";
            }
        }

        private void PlayMechanicalSound(AudioClip clip)
        {
            if (mechanicalSwitchAudioSource != null && clip != null)
            {
                mechanicalSwitchAudioSource.PlayOneShot(clip);
            }
        }
    }
}
`
  },
  {
    id: 'diegetic_terminal',
    filename: 'DiegeticTerminal.cs',
    category: 'Systems',
    description: 'Physical CRT Terminal Interaction & Dynamic Camera Lock Engine implementing IInteractable, camera Lerp/FOV zoom, and ESC key focus release.',
    code: `using System;
using System.Collections;
using UnityEngine;

namespace Route73.Interaction
{
    using Route73.Core;

    /// <summary>
    /// Internal Terminal State Machine for smooth camera focus and movement decoupling.
    /// </summary>
    public enum TerminalState
    {
        Unfocused,              // First-Person 3D movement active
        TransitioningToFocus,   // Camera lerping towards CRT monitor
        Focused,                // Camera locked on CRT screen; mouse unlocked for OS interaction
        TransitioningToUnfocus  // Camera returning to First-Person player head
    }

    /// <summary>
    /// Diegetic CRT Terminal Controller & Dynamic Camera Lock Engine for "Route 73: Night Shift".
    /// Implements IInteractable to allow the player to walk up to the booth CRT monitor, press [E] to focus,
    /// smoothly lerp the camera position/rotation/FOV, unlock the OS cursor, and exit cleanly via [ESC].
    /// </summary>
    public class DiegeticTerminal : MonoBehaviour, IInteractable
    {
        #region Inspector References
        [Header("Camera & Target Points")]
        [Tooltip("Transform marker placed in front of the CRT screen defining camera target position & alignment.")]
        [SerializeField] private Transform cameraTargetPoint;

        [Tooltip("Main First-Person camera reference. Defaults to Camera.main if null.")]
        [SerializeField] private Camera mainCamera;

        [Tooltip("First-person movement/look script to disable while interacting with the CRT terminal.")]
        [SerializeField] private MonoBehaviour playerControllerScript;

        [Header("Terminal OS UI")]
        [Tooltip("CanvasGroup controlling 2D OS Terminal UI overlays rendered over the monitor screen.")]
        [SerializeField] private CanvasGroup terminalOSCanvasGroup;

        [Header("Audio Configurations")]
        [SerializeField] private AudioSource terminalAudioSource;
        [SerializeField] private AudioClip powerOnSFX;
        [SerializeField] private AudioClip exitSFX;

        [Header("Camera Transition Parameters")]
        [Tooltip("Speed multiplier for camera interpolation toward/away from the monitor.")]
        [SerializeField] private float transitionSpeed = 5.0f;

        [Tooltip("Target Field of View (FOV) when focused on the screen for immersive monitor fill.")]
        [SerializeField] private float targetFOV = 40.0f;

        [Tooltip("Easing curve for smooth start and finish camera movement.")]
        [SerializeField] private AnimationCurve transitionCurve = AnimationCurve.EaseInOut(0f, 0f, 1f, 1f);

        [Header("Interaction Limits")]
        [Tooltip("Maximum interaction reach distance (in meters).")]
        [SerializeField] private float maxReachDistance = 2.5f;
        #endregion

        #region Private State
        private TerminalState currentState = TerminalState.Unfocused;
        public TerminalState CurrentState => currentState;

        private Vector3 originalCameraPosition;
        private Quaternion originalCameraRotation;
        private float originalFOV;
        private Coroutine activeTransitionCoroutine;
        private bool isTerminalPowered = true;
        #endregion

        #region C# Public Static Events
        /// <summary>
        /// Fired when camera transition toward the CRT screen begins.
        /// </summary>
        public static event Action OnTerminalFocusStarted;

        /// <summary>
        /// Fired when camera completes transition and locks onto the screen.
        /// </summary>
        public static event Action OnTerminalFocusAchieved;

        /// <summary>
        /// Fired when player exits terminal view [ESC] and camera returns to First-Person mode.
        /// </summary>
        public static event Action OnTerminalExited;
        #endregion

        #region Unity Lifecycle Methods
        private void Awake()
        {
            if (mainCamera == null)
            {
                mainCamera = Camera.main;
            }

            if (mainCamera != null)
            {
                originalCameraPosition = mainCamera.transform.localPosition;
                originalCameraRotation = mainCamera.transform.localRotation;
                originalFOV = mainCamera.fieldOfView;
            }

            if (terminalOSCanvasGroup != null)
            {
                terminalOSCanvasGroup.alpha = 0f;
                terminalOSCanvasGroup.interactable = false;
                terminalOSCanvasGroup.blocksRaycasts = false;
            }
        }

        private void OnEnable()
        {
            GameStateManager.OnPowerCut += HandlePowerCut;
            GameStateManager.OnPowerRestored += HandlePowerRestored;
        }

        private void OnDisable()
        {
            GameStateManager.OnPowerCut -= HandlePowerCut;
            GameStateManager.OnPowerRestored -= HandlePowerRestored;
            StopActiveTransition();
        }

        private void OnDestroy()
        {
            GameStateManager.OnPowerCut -= HandlePowerCut;
            GameStateManager.OnPowerRestored -= HandlePowerRestored;
        }

        private void Update()
        {
            // Exit Terminal Focus on [ESC] keypress
            if (currentState == TerminalState.Focused && Input.GetKeyDown(KeyCode.Escape))
            {
                ExitTerminalFocus();
            }
        }
        #endregion

        #region IInteractable Interface Implementation
        /// <summary>
        /// Checks if player can interact with CRT terminal.
        /// Requires Unfocused state, terminal power, and valid references.
        /// </summary>
        public bool CanInteract()
        {
            return isTerminalPowered && 
                   currentState == TerminalState.Unfocused && 
                   cameraTargetPoint != null && 
                   mainCamera != null;
        }

        /// <summary>
        /// Dynamic UI interaction prompt text.
        /// </summary>
        public string GetInteractionPrompt()
        {
            if (!isTerminalPowered) return "[POWER CUT] Terminal Offline";
            return "Press [E] to Boot Terminal OS";
        }

        /// <summary>
        /// Executes physical terminal interaction, locking camera onto CRT monitor.
        /// </summary>
        public void Interact()
        {
            if (!CanInteract()) return;

            // Update stored player head position prior to lerping
            if (mainCamera != null)
            {
                originalCameraPosition = mainCamera.transform.position;
                originalCameraRotation = mainCamera.transform.rotation;
                originalFOV = mainCamera.fieldOfView;
            }

            currentState = TerminalState.TransitioningToFocus;

            // Disable 3D First-Person controller
            if (playerControllerScript != null)
            {
                playerControllerScript.enabled = false;
            }

            // Play power-on audio
            PlayAudio(powerOnSFX);

            // Broadcast focus start event
            OnTerminalFocusStarted?.Invoke();

            // Start smooth camera interpolation coroutine
            StopActiveTransition();
            activeTransitionCoroutine = StartCoroutine(TransitionCameraToTerminal());
        }
        #endregion

        #region Camera Interpolation Coroutines
        private IEnumerator TransitionCameraToTerminal()
        {
            float elapsed = 0f;
            float duration = 1.0f / Mathf.Max(0.1f, transitionSpeed);

            Vector3 startPos = mainCamera.transform.position;
            Quaternion startRot = mainCamera.transform.rotation;
            float startFOV = mainCamera.fieldOfView;

            while (elapsed < duration)
            {
                elapsed += Time.deltaTime;
                float normalizedTime = Mathf.Clamp01(elapsed / duration);
                float curveValue = transitionCurve != null ? transitionCurve.Evaluate(normalizedTime) : normalizedTime;

                mainCamera.transform.position = Vector3.Lerp(startPos, cameraTargetPoint.position, curveValue);
                mainCamera.transform.rotation = Quaternion.Slerp(startRot, cameraTargetPoint.rotation, curveValue);
                mainCamera.fieldOfView = Mathf.Lerp(startFOV, targetFOV, curveValue);

                yield return null;
            }

            // Ensure exact snap at end of transition
            mainCamera.transform.position = cameraTargetPoint.position;
            mainCamera.transform.rotation = cameraTargetPoint.rotation;
            mainCamera.fieldOfView = targetFOV;

            // Lock completed: Update state and unlock mouse cursor
            currentState = TerminalState.Focused;
            Cursor.lockState = CursorLockMode.None;
            Cursor.visible = true;

            // Fade in OS UI Canvas
            if (terminalOSCanvasGroup != null)
            {
                terminalOSCanvasGroup.alpha = 1.0f;
                terminalOSCanvasGroup.interactable = true;
                terminalOSCanvasGroup.blocksRaycasts = true;
            }

            Debug.Log("[DiegeticTerminal] Camera locked onto CRT Monitor. Mouse cursor unlocked for OS operation.");
            OnTerminalFocusAchieved?.Invoke();
        }

        private void ExitTerminalFocus()
        {
            if (currentState != TerminalState.Focused) return;

            currentState = TerminalState.TransitioningToUnfocus;

            // Fade out OS UI Canvas
            if (terminalOSCanvasGroup != null)
            {
                terminalOSCanvasGroup.alpha = 0.0f;
                terminalOSCanvasGroup.interactable = false;
                terminalOSCanvasGroup.blocksRaycasts = false;
            }

            // Lock cursor back to game view
            Cursor.lockState = CursorLockMode.Locked;
            Cursor.visible = false;

            // Play exit audio
            PlayAudio(exitSFX);

            // Start return coroutine
            StopActiveTransition();
            activeTransitionCoroutine = StartCoroutine(TransitionCameraToPlayer());
        }

        private IEnumerator TransitionCameraToPlayer()
        {
            float elapsed = 0f;
            float duration = 1.0f / Mathf.Max(0.1f, transitionSpeed);

            Vector3 startPos = mainCamera.transform.position;
            Quaternion startRot = mainCamera.transform.rotation;
            float startFOV = mainCamera.fieldOfView;

            while (elapsed < duration)
            {
                elapsed += Time.deltaTime;
                float normalizedTime = Mathf.Clamp01(elapsed / duration);
                float curveValue = transitionCurve != null ? transitionCurve.Evaluate(normalizedTime) : normalizedTime;

                mainCamera.transform.position = Vector3.Lerp(startPos, originalCameraPosition, curveValue);
                mainCamera.transform.rotation = Quaternion.Slerp(startRot, originalCameraRotation, curveValue);
                mainCamera.fieldOfView = Mathf.Lerp(startFOV, originalFOV, curveValue);

                yield return null;
            }

            // Snap back to original player head state
            mainCamera.transform.position = originalCameraPosition;
            mainCamera.transform.rotation = originalCameraRotation;
            mainCamera.fieldOfView = originalFOV;

            // Re-enable first-person movement/look controller
            if (playerControllerScript != null)
            {
                playerControllerScript.enabled = true;
            }

            currentState = TerminalState.Unfocused;
            Debug.Log("[DiegeticTerminal] Returned to 3D First-Person view. Movement controls restored.");
            OnTerminalExited?.Invoke();
        }

        private void StopActiveTransition()
        {
            if (activeTransitionCoroutine != null)
            {
                StopCoroutine(activeTransitionCoroutine);
                activeTransitionCoroutine = null;
            }
        }
        #endregion

        #region Audio & Power Event Handlers
        private void PlayAudio(AudioClip clip)
        {
            if (terminalAudioSource != null && clip != null)
            {
                terminalAudioSource.PlayOneShot(clip);
            }
        }

        private void HandlePowerCut()
        {
            isTerminalPowered = false;

            // Force exit if player is currently operating terminal when blackout hits
            if (currentState == TerminalState.Focused || currentState == TerminalState.TransitioningToFocus)
            {
                Debug.LogWarning("[DiegeticTerminal] Blackout occurred! Forcing camera exit from terminal.");
                ExitTerminalFocus();
            }
        }

        private void HandlePowerRestored()
        {
            isTerminalPowered = true;
            Debug.Log("[DiegeticTerminal] Power restored to terminal screen.");
        }
        #endregion
    }
}
`
  },
  {
    id: 'terminal_os_controller',
    filename: 'TerminalOSController.cs',
    category: 'UI Systems',
    description: '1998 DOS Terminal Bootup & Mode Selector Engine handling green-phosphor character typing boot sequence, dynamic mode hover specs, and shift launching.',
    code: `using System;
using System.Collections;
using UnityEngine;
using UnityEngine.UI;
using TMPro;
using UnityEngine.EventSystems;

namespace Route73.UI
{
    using Route73.Core;
    using Route73.Interaction;

    /// <summary>
    /// 1998 DOS Terminal Bootup & Mode Selector Engine for "Route 73: Night Shift".
    /// Handles green-phosphor CRT DOS typing boot sequence upon focusing the terminal,
    /// dynamic mode hover specifications, and launching shifts via GameStateManager.
    /// </summary>
    public class TerminalOSController : MonoBehaviour
    {
        #region Inspector References
        [Header("UI Display Components")]
        [Tooltip("TextMeshPro component for the 1998 DOS green-phosphor typing boot sequence.")]
        [SerializeField] private TextMeshProUGUI bootTextDisplay;

        [Tooltip("Panel containing mode selection buttons; revealed upon boot completion.")]
        [SerializeField] private GameObject modeSelectionPanel;

        [Tooltip("Text component displaying specifications for the hovered game mode.")]
        [SerializeField] private TextMeshProUGUI modeDescriptionText;

        [Header("Mode Selection Buttons")]
        [SerializeField] private Button quickDemoButton;
        [SerializeField] private Button fullCampaignButton;

        [Header("Audio Configurations")]
        [SerializeField] private AudioSource terminalAudioSource;
        [SerializeField] private AudioClip keyClickSFX;
        [SerializeField] private AudioClip bootCompleteSFX;
        [SerializeField] private AudioClip buttonSelectSFX;

        [Header("DOS Boot Configuration")]
        [Tooltip("Delay in seconds between typing individual characters.")]
        [SerializeField] private float typingSpeed = 0.03f;

        [Tooltip("1998 DOS startup sequence lines printed during boot.")]
        [SerializeField] private string[] bootSequenceLines = new string[]
        {
            "ROUTE 73 INDUSTRIAL OS v4.12 [1998-09-14]",
            "COPYRIGHT (C) 1998 ROUTE 73 TOLL AUTHORITY. ALL RIGHTS RESERVED.",
            "----------------------------------------------------------------",
            "INITIALIZING TOLL BOOTH HARDWARE CONTROLLER...",
            "CHECKING CCTV CAMERA CHANNELS [CAM 01 - CAM 04]... OK.",
            "VERIFYING FUSE SWITCH BOARD STATUS... 4/4 BREAKER CIRCUITS ENGAGED.",
            "LOADING ANOMALOUS MIMIC DETECTION PROTOCOL... ACTIVE.",
            "CONNECTING SITE-73 DRIVER DATABASE... OK.",
            "----------------------------------------------------------------",
            "SYSTEM READY. SELECT OPERATING SHIFT PROFILE BELOW:"
        };
        #endregion

        #region Private State
        private bool hasCompletedBootSequence = false;
        private Coroutine activeBootCoroutine;
        #endregion

        #region Mode Description Constants
        private const string DEMO_HOVER_DESC = "MODE 01: QUICK DEMO / RECRUITER SLICE\n" +
                                               "• Shift Clock Speed: 3x (Accelerated 10-Minute Evaluation)\n" +
                                               "• Fixed Event Spawns (Guaranteed Anomaly Sequence)\n" +
                                               "• Recruiter Metrics & Architecture Summary at 06:00 AM";

        private const string CAMPAIGN_HOVER_DESC = "MODE 02: FULL CAMPAIGN (1998 NIGHT SHIFT)\n" +
                                                   "• Shift Clock Speed: 1x Real-Time Pacing\n" +
                                                   "• Dynamic Anomaly Probability Engine (20% → 85% Curve)\n" +
                                                   "• Full Narrative Lore, Tape #0 VHS Puzzles & Multiple Endings";
        #endregion

        #region Public Events
        /// <summary>
        /// Fired when a game mode is selected and launched from the CRT OS terminal.
        /// </summary>
        public static event Action<GameMode> OnModeSelectedAndLaunched;
        #endregion

        #region Unity Lifecycle & Events
        private void Awake()
        {
            if (modeSelectionPanel != null)
            {
                modeSelectionPanel.SetActive(false);
            }

            if (modeDescriptionText != null)
            {
                modeDescriptionText.text = "HOVER OVER A MODE BELOW TO INSPECT SHIFT SPECIFICATIONS.";
            }
        }

        private void OnEnable()
        {
            DiegeticTerminal.OnTerminalFocusAchieved += HandleTerminalFocusAchieved;
            DiegeticTerminal.OnTerminalExited += HandleTerminalExited;

            SetupButtonHoverTriggers();
            SetupButtonClickListeners();
        }

        private void OnDisable()
        {
            DiegeticTerminal.OnTerminalFocusAchieved -= HandleTerminalFocusAchieved;
            DiegeticTerminal.OnTerminalExited -= HandleTerminalExited;

            StopActiveBootSequence();
        }

        private void OnDestroy()
        {
            DiegeticTerminal.OnTerminalFocusAchieved -= HandleTerminalFocusAchieved;
            DiegeticTerminal.OnTerminalExited -= HandleTerminalExited;
        }
        #endregion

        #region Event Handlers
        private void HandleTerminalFocusAchieved()
        {
            Debug.Log("[TerminalOSController] Terminal focus achieved.");

            if (!hasCompletedBootSequence)
            {
                StopActiveBootSequence();
                activeBootCoroutine = StartCoroutine(RunBootSequence());
            }
            else
            {
                if (modeSelectionPanel != null)
                {
                    modeSelectionPanel.SetActive(true);
                }
            }
        }

        private void HandleTerminalExited()
        {
            Debug.Log("[TerminalOSController] Terminal exited.");
            if (modeSelectionPanel != null)
            {
                modeSelectionPanel.SetActive(false);
            }
            StopActiveBootSequence();
        }
        #endregion

        #region DOS Bootup Coroutine
        private IEnumerator RunBootSequence()
        {
            if (bootTextDisplay != null)
            {
                bootTextDisplay.text = "";
            }

            if (modeSelectionPanel != null)
            {
                modeSelectionPanel.SetActive(false);
            }

            foreach (string line in bootSequenceLines)
            {
                for (int i = 0; i < line.Length; i++)
                {
                    if (bootTextDisplay != null)
                    {
                        bootTextDisplay.text += line[i];
                    }

                    // Play key click sound with slight pitch variance
                    if (terminalAudioSource != null && keyClickSFX != null && line[i] != ' ')
                    {
                        terminalAudioSource.pitch = UnityEngine.Random.Range(0.92f, 1.08f);
                        terminalAudioSource.PlayOneShot(keyClickSFX, 0.3f);
                    }

                    yield return new WaitForSeconds(typingSpeed);
                }

                if (bootTextDisplay != null)
                {
                    bootTextDisplay.text += "\n";
                }

                yield return new WaitForSeconds(typingSpeed * 2.5f); // Pause briefly between lines
            }

            // Restore audio source pitch
            if (terminalAudioSource != null)
            {
                terminalAudioSource.pitch = 1.0f;
            }

            PlayAudio(bootCompleteSFX);
            hasCompletedBootSequence = true;

            // Activate Mode Selection Panel
            if (modeSelectionPanel != null)
            {
                modeSelectionPanel.SetActive(true);
            }

            Debug.Log("[TerminalOSController] DOS Bootup sequence complete. Mode selection UI activated.");
        }

        private void StopActiveBootSequence()
        {
            if (activeBootCoroutine != null)
            {
                StopCoroutine(activeBootCoroutine);
                activeBootCoroutine = null;
            }
            if (terminalAudioSource != null)
            {
                terminalAudioSource.pitch = 1.0f;
            }
        }
        #endregion

        #region Button Listeners & Hover Setup
        private void SetupButtonClickListeners()
        {
            if (quickDemoButton != null)
            {
                quickDemoButton.onClick.RemoveAllListeners();
                quickDemoButton.onClick.AddListener(() => LaunchMode(GameMode.QuickDemo));
            }

            if (fullCampaignButton != null)
            {
                fullCampaignButton.onClick.RemoveAllListeners();
                fullCampaignButton.onClick.AddListener(() => LaunchMode(GameMode.FullCampaign));
            }
        }

        private void SetupButtonHoverTriggers()
        {
            if (quickDemoButton != null)
            {
                AddHoverTrigger(quickDemoButton, () => DisplayModeDescription(DEMO_HOVER_DESC));
            }

            if (fullCampaignButton != null)
            {
                AddHoverTrigger(fullCampaignButton, () => DisplayModeDescription(CAMPAIGN_HOVER_DESC));
            }
        }

        private void AddHoverTrigger(Button button, Action onHover)
        {
            EventTrigger trigger = button.gameObject.GetComponent<EventTrigger>();
            if (trigger == null)
            {
                trigger = button.gameObject.AddComponent<EventTrigger>();
            }

            EventTrigger.Entry entry = new EventTrigger.Entry
            {
                eventID = EventTriggerType.PointerEnter
            };
            entry.callback.AddListener((data) => { onHover?.Invoke(); });
            trigger.triggers.Add(entry);
        }

        private void DisplayModeDescription(string description)
        {
            if (modeDescriptionText != null)
            {
                modeDescriptionText.text = description;
            }
        }

        public void LaunchMode(GameMode mode)
        {
            Debug.Log($"[TerminalOSController] Launching Game Shift Mode: {mode}");
            PlayAudio(buttonSelectSFX);

            // Configure GameStateManager with chosen execution profile
            if (GameStateManager.Instance != null)
            {
                GameStateManager.Instance.ConfigureGameMode(mode);
                GameStateManager.Instance.StartShift();
            }
            else
            {
                Debug.LogWarning("[TerminalOSController] GameStateManager.Instance is null! Proceeding with fallback launch.");
            }

            // Broadcast mode launch event
            OnModeSelectedAndLaunched?.Invoke(mode);

            // Hide terminal OS panel as camera unlocks back to 3D view
            if (modeSelectionPanel != null)
            {
                modeSelectionPanel.SetActive(false);
            }
        }

        private void PlayAudio(AudioClip clip)
        {
            if (terminalAudioSource != null && clip != null)
            {
                terminalAudioSource.PlayOneShot(clip);
            }
        }
        #endregion
    }
}
`
  },
  {
    id: 'guard_booth_world_setup',
    filename: 'GuardBoothWorldSetup.cs',
    category: 'Environment',
    description: '3D Guard Booth Environment Systems Manager handling 3m x 3m x 2.5m booth layout, level design transform anchors, Editor Gizmos sightlines, and interior lighting state machine.',
    code: `using System;
using System.Collections;
using UnityEngine;

namespace Route73.Environment
{
    using Route73.Core;

    /// <summary>
    /// Dynamic Interior Lighting State for 3D Guard Booth Environment.
    /// </summary>
    public enum BoothLightingState
    {
        Normal,            // Warm yellow desk lamp, CRT glow active, overhead ambient light ON
        PowerCut,          // Overhead & desk lamp OFF, CRT screen flickering, Emergency Red Beacon pulsating
        UVOverloadActive   // High-intensity Purple/Blacklight radiation active across booth
    }

    /// <summary>
    /// Level Design & Environment Systems Manager for "Route 73: Night Shift".
    /// Programmatically manages the 3D Guard Booth interior (3m x 3m x 2.5m) environment layout,
    /// transform anchor gizmos, window sightlines, interior light sources, and emergency lighting state machine.
    /// </summary>
    public class GuardBoothWorldSetup : MonoBehaviour
    {
        #region Inspector Boundary & Transform Anchors
        [Header("3D Booth Dimensions")]
        [Tooltip("Internal dimensions of the Guard Booth (Width x Length x Height in meters).")]
        [SerializeField] private Vector3 boothDimensions = new Vector3(3.0f, 3.0f, 2.5f);

        [Header("Transform Anchors (Level Design Anchors)")]
        [Tooltip("Anchor position for the main guard console desk.")]
        [SerializeField] private Transform deskAnchor;

        [Tooltip("Anchor position for the Diegetic CRT Monitor.")]
        [SerializeField] private Transform crtTerminalAnchor;

        [Tooltip("Anchor position for the Narrative Desk Radio.")]
        [SerializeField] private Transform deskRadioAnchor;

        [Tooltip("Anchor position for the locked desk drawer containing Tape #0.")]
        [SerializeField] private Transform tape0LockboxAnchor;

        [Tooltip("Anchor position on ceiling for Emergency UV Overload Lamp.")]
        [SerializeField] private Transform uvOverloadLampAnchor;

        [Tooltip("Anchor position for the main vehicle inspection window (West Wall).")]
        [SerializeField] private Transform inspectionWindowAnchor;

        [Tooltip("Anchor position for doorway leading to exterior Utility Room path (East Wall).")]
        [SerializeField] private Transform boothExitDoorAnchor;
        #endregion

        #region Inspector Light References
        [Header("Lighting Components")]
        [Tooltip("Warm yellow desk lamp light component.")]
        [SerializeField] private Light deskLampLight;

        [Tooltip("Overhead ambient room ceiling light component.")]
        [SerializeField] private Light overheadRoomLight;

        [Tooltip("Diegetic CRT Screen point light component.")]
        [SerializeField] private Light crtScreenGlowLight;

        [Tooltip("Emergency Red Beacon light component mounted on booth wall.")]
        [SerializeField] private Light emergencyBeaconLight;

        [Tooltip("Ceiling UV Overload Lamp light component.")]
        [SerializeField] private Light uvOverloadLampLight;

        [Header("Audio Configurations")]
        [SerializeField] private AudioSource environmentAudioSource;
        [SerializeField] private AudioClip powerCutAlarmSFX;
        [SerializeField] private AudioClip uvHumSFX;
        #endregion

        #region Private State
        private BoothLightingState currentLightingState = BoothLightingState.Normal;
        public BoothLightingState CurrentLightingState => currentLightingState;

        private Coroutine activeLightingCoroutine;
        private float originalDeskLightIntensity;
        private float originalOverheadIntensity;
        private float originalCRTGlowIntensity;
        #endregion

        #region Public Events
        /// <summary>
        /// Fired when booth lighting state changes.
        /// </summary>
        public static event Action<BoothLightingState> OnBoothLightingStateChanged;
        #endregion

        #region Unity Lifecycle Methods
        private void Awake()
        {
            CacheOriginalLightSettings();
        }

        private void OnEnable()
        {
            GameStateManager.OnPowerCut += HandlePowerCut;
            GameStateManager.OnPowerRestored += HandlePowerRestored;
        }

        private void OnDisable()
        {
            GameStateManager.OnPowerCut -= HandlePowerCut;
            GameStateManager.OnPowerRestored -= HandlePowerRestored;
            StopActiveLightingCoroutine();
        }

        private void OnDestroy()
        {
            GameStateManager.OnPowerCut -= HandlePowerCut;
            GameStateManager.OnPowerRestored -= HandlePowerRestored;
        }

        private void Start()
        {
            // Set initial state
            SetLightingState(BoothLightingState.Normal);
        }
        #endregion

        #region Public Lighting State Engine
        /// <summary>
        /// Sets the booth interior lighting state machine and executes smooth coroutine transitions.
        /// </summary>
        public void SetLightingState(BoothLightingState newState)
        {
            currentLightingState = newState;
            StopActiveLightingCoroutine();

            switch (newState)
            {
                case BoothLightingState.Normal:
                    activeLightingCoroutine = StartCoroutine(TransitionToNormalLighting());
                    break;

                case BoothLightingState.PowerCut:
                    activeLightingCoroutine = StartCoroutine(RunPowerCutLighting());
                    break;

                case BoothLightingState.UVOverloadActive:
                    activeLightingCoroutine = StartCoroutine(TransitionToUVOverloadLighting());
                    break;
            }

            Debug.Log($"[GuardBoothWorldSetup] Interior Booth Lighting State set to: {newState}");
            OnBoothLightingStateChanged?.Invoke(newState);
        }
        #endregion

        #region Lighting Coroutines
        private void CacheOriginalLightSettings()
        {
            if (deskLampLight != null) originalDeskLightIntensity = deskLampLight.intensity;
            if (overheadRoomLight != null) originalOverheadIntensity = overheadRoomLight.intensity;
            if (crtScreenGlowLight != null) originalCRTGlowIntensity = crtScreenGlowLight.intensity;
        }

        private IEnumerator TransitionToNormalLighting()
        {
            float elapsed = 0f;
            float duration = 1.0f;

            if (uvOverloadLampLight != null) uvOverloadLampLight.enabled = false;
            if (emergencyBeaconLight != null) emergencyBeaconLight.enabled = false;

            if (deskLampLight != null) deskLampLight.enabled = true;
            if (overheadRoomLight != null) overheadRoomLight.enabled = true;
            if (crtScreenGlowLight != null) crtScreenGlowLight.enabled = true;

            float startDesk = deskLampLight != null ? deskLampLight.intensity : 0f;
            float startOverhead = overheadRoomLight != null ? overheadRoomLight.intensity : 0f;

            while (elapsed < duration)
            {
                elapsed += Time.deltaTime;
                float t = Mathf.Clamp01(elapsed / duration);

                if (deskLampLight != null) deskLampLight.intensity = Mathf.Lerp(startDesk, originalDeskLightIntensity, t);
                if (overheadRoomLight != null) overheadRoomLight.intensity = Mathf.Lerp(startOverhead, originalOverheadIntensity, t);
                if (crtScreenGlowLight != null) crtScreenGlowLight.intensity = Mathf.Lerp(crtScreenGlowLight.intensity, originalCRTGlowIntensity, t);

                yield return null;
            }
        }

        private IEnumerator RunPowerCutLighting()
        {
            // Immediate blackout on primary lights
            if (deskLampLight != null) deskLampLight.intensity = 0f;
            if (overheadRoomLight != null) overheadRoomLight.intensity = 0f;
            if (uvOverloadLampLight != null) uvOverloadLampLight.enabled = false;

            if (emergencyBeaconLight != null)
            {
                emergencyBeaconLight.enabled = true;
                emergencyBeaconLight.color = Color.red;
            }

            if (environmentAudioSource != null && powerCutAlarmSFX != null)
            {
                environmentAudioSource.PlayOneShot(powerCutAlarmSFX);
            }

            // Pulsate Emergency Beacon at 1.5 Hz with CRT static flickering
            while (currentLightingState == BoothLightingState.PowerCut)
            {
                float pulse = (Mathf.Sin(Time.time * Mathf.PI * 2.0f * 1.5f) + 1.0f) * 0.5f; // 1.5 Hz sine
                if (emergencyBeaconLight != null)
                {
                    emergencyBeaconLight.intensity = Mathf.Lerp(0.2f, 2.5f, pulse);
                }

                // CRT screen static flicker
                if (crtScreenGlowLight != null)
                {
                    crtScreenGlowLight.intensity = UnityEngine.Random.Range(0.05f, 0.4f);
                }

                yield return null;
            }
        }

        private IEnumerator TransitionToUVOverloadLighting()
        {
            if (deskLampLight != null) deskLampLight.intensity = originalDeskLightIntensity * 0.2f; // Dimmed
            if (overheadRoomLight != null) overheadRoomLight.intensity = 0f;
            if (emergencyBeaconLight != null) emergencyBeaconLight.enabled = false;

            if (uvOverloadLampLight != null)
            {
                uvOverloadLampLight.enabled = true;
                uvOverloadLampLight.color = new Color(0.55f, 0.0f, 1.0f); // Intense UV Purple
                uvOverloadLampLight.intensity = 4.0f;
            }

            if (environmentAudioSource != null && uvHumSFX != null)
            {
                environmentAudioSource.PlayOneShot(uvHumSFX);
            }

            yield return null;
        }

        private void StopActiveLightingCoroutine()
        {
            if (activeLightingCoroutine != null)
            {
                StopCoroutine(activeLightingCoroutine);
                activeLightingCoroutine = null;
            }
        }
        #endregion

        #region Event Handlers
        private void HandlePowerCut()
        {
            SetLightingState(BoothLightingState.PowerCut);
        }

        private void HandlePowerRestored()
        {
            SetLightingState(BoothLightingState.Normal);
        }
        #endregion

        #region Editor Gizmos Visualization
        private void OnDrawGizmos()
        {
            // Draw Guard Booth Wireframe Boundary
            Gizmos.color = Color.green;
            Gizmos.DrawWireCube(transform.position + new Vector3(0, boothDimensions.y / 2.0f, 0), boothDimensions);

            // Draw Transform Anchors with Color Coding
            DrawAnchorGizmo(deskAnchor, "Desk Anchor", Color.white);
            DrawAnchorGizmo(crtTerminalAnchor, "CRT Terminal Anchor", Color.cyan);
            DrawAnchorGizmo(deskRadioAnchor, "Desk Radio Anchor", Color.gray);
            DrawAnchorGizmo(tape0LockboxAnchor, "Tape #0 Lockbox Anchor", Color.yellow);
            DrawAnchorGizmo(uvOverloadLampAnchor, "UV Overload Lamp Anchor", new Color(0.6f, 0.0f, 1.0f));
            DrawAnchorGizmo(inspectionWindowAnchor, "Inspection Window Anchor", Color.blue);
            DrawAnchorGizmo(boothExitDoorAnchor, "Booth Exit Door Anchor", Color.red);

            // Draw Sightline Rays from Inspection Window toward Vehicle Approach Lane (West)
            if (inspectionWindowAnchor != null)
            {
                Gizmos.color = Color.yellow;
                Vector3 startPos = inspectionWindowAnchor.position;
                Vector3 sightlineDir = -inspectionWindowAnchor.right * 12.0f; // West approach ray
                Gizmos.DrawRay(startPos, sightlineDir);
                Gizmos.DrawWireSphere(startPos + sightlineDir, 0.5f); // Vehicle stop point marker
            }
        }

        private void DrawAnchorGizmo(Transform anchor, string labelText, Color color)
        {
            if (anchor == null) return;

            Gizmos.color = color;
            Gizmos.DrawWireSphere(anchor.position, 0.15f);
            Gizmos.DrawRay(anchor.position, anchor.forward * 0.4f);

#if UNITY_EDITOR
            UnityEditor.Handles.Label(anchor.position + Vector3.up * 0.25f, labelText);
#endif
        }
        #endregion
    }
}
`
  },
  {
    id: 'utility_fuse_box_controller',
    filename: 'UtilityFuseBoxController.cs',
    category: 'Systems',
    description: 'Exterior Utility Room Fuse Box Controller & 4-breaker sequential power restoration minigame implementing IInteractable and GameStateManager integration.',
    code: `using System;
using System.Collections;
using System.Collections.Generic;
using UnityEngine;

namespace Route73.Systems
{
    using Route73.Core;

    /// <summary>
    /// Minigame State Machine for the Exterior Utility Room Fuse Box.
    /// </summary>
    public enum FuseBoxState
    {
        PoweredNormal,      // Power grid active, fuse box closed/locked
        TrippedWaiting,     // Power cut active, box door open, breakers flipped DOWN (Red LEDs)
        PlayerInteracting,  // Player inspecting fuse box, mouse cursor unlocked/active
        PowerRestored       // Correct breaker sequence completed, power surge triggered, grid online
    }

    /// <summary>
    /// Data structure representing an individual physical circuit breaker switch inside the Fuse Box.
    /// </summary>
    [System.Serializable]
    public class FuseBreaker
    {
        [Tooltip("Pivot transform of the physical breaker lever switch.")]
        public Transform breakerSwitchTransform;

        [Tooltip("Indicator point light above the breaker (Red = Off/Tripped, Green = Active/On).")]
        public Light indicatorLED;

        [Tooltip("Current position state of the breaker switch lever.")]
        public bool isFlipped = false;

        [Tooltip("Assigned sequence index (0 to 3) in the active randomized power restoration order.")]
        public int requiredSequenceIndex = 0;
    }

    /// <summary>
    /// Exterior Utility Room & Fuse Box Minigame Engine for "Route 73: Night Shift".
    /// Implements IInteractable to handle physical inspection when power cuts occur.
    /// Manages a randomized 4-breaker sequence puzzle to reboot the facility power grid.
    /// </summary>
    public class UtilityFuseBoxController : MonoBehaviour, IInteractable
    {
        #region Inspector Fields & Serialized Components
        [Header("Breaker Panel Configuration")]
        [Tooltip("List of exactly 4 circuit breaker switch configurations inside the panel.")]
        [SerializeField] private List<FuseBreaker> breakerList = new List<FuseBreaker>(4);

        [Tooltip("Door transform of the physical fuse box panel.")]
        [SerializeField] private Transform boxDoorTransform;

        [Tooltip("Particle system for electrical spark FX triggered on sequence failure.")]
        [SerializeField] private ParticleSystem sparkParticleFX;

        [Header("Audio Configurations")]
        [SerializeField] private AudioSource fuseAudioSource;
        [SerializeField] private AudioClip switchClickSFX;
        [SerializeField] private AudioClip errorBuzzSFX;
        [SerializeField] private AudioClip powerSurgeSFX;

        [Header("Interaction Constraints")]
        [Tooltip("Maximum interaction reach distance in meters.")]
        [SerializeField] private float maxInteractionDistance = 2.0f;

        [Tooltip("First-person player transform reference for distance checking.")]
        [SerializeField] private Transform playerTransform;
        #endregion

        #region Private State
        private FuseBoxState currentState = FuseBoxState.PoweredNormal;
        public FuseBoxState CurrentState => currentState;

        private List<int> randomizedSequence = new List<int> { 0, 1, 2, 3 };
        private int currentSequenceStep = 0;
        private Coroutine doorRotationCoroutine;
        #endregion

        #region Unity Lifecycle Methods
        private void Awake()
        {
            if (fuseAudioSource == null)
            {
                fuseAudioSource = GetComponent<AudioSource>();
            }

            // Ensure baseline state
            ResetAllBreakers();
        }

        private void OnEnable()
        {
            GameStateManager.OnPowerCut += HandlePowerCut;
            GameStateManager.OnPowerRestored += HandlePowerRestored;
        }

        private void OnDisable()
        {
            GameStateManager.OnPowerCut -= HandlePowerCut;
            GameStateManager.OnPowerRestored -= HandlePowerRestored;
            StopDoorCoroutine();
        }

        private void OnDestroy()
        {
            GameStateManager.OnPowerCut -= HandlePowerCut;
            GameStateManager.OnPowerRestored -= HandlePowerRestored;
        }
        #endregion

        #region IInteractable Interface Implementation
        /// <summary>
        /// Returns whether the player can currently interact with the fuse box panel.
        /// </summary>
        public bool CanInteract()
        {
            // Only interactable during power outages
            if (GameStateManager.Instance != null && GameStateManager.Instance.CurrentState != GameState.PowerOutage)
            {
                return false;
            }

            if (currentState == GameState.PowerRestored)
            {
                return false;
            }

            // Distance check
            if (playerTransform != null)
            {
                float distance = Vector3.Distance(transform.position, playerTransform.position);
                if (distance > maxInteractionDistance) return false;
            }

            return true;
        }

        /// <summary>
        /// Returns dynamic context interaction prompt text for HUD display.
        /// </summary>
        public string GetInteractionPrompt()
        {
            return "Press [E] to Inspect Fuse Box Panel";
        }

        /// <summary>
        /// Executes interaction logic when player presses [E] while targeting fuse box.
        /// </summary>
        public void Interact()
        {
            if (!CanInteract()) return;

            // Open fuse box door
            RotateDoor(true);

            // Unlock mouse cursor for breaker panel interaction
            Cursor.lockState = CursorLockMode.None;
            Cursor.visible = true;

            currentState = FuseBoxState.PlayerInteracting;
            Debug.Log("[UtilityFuseBoxController] Player interacting with exterior Fuse Box panel.");
        }
        #endregion

        #region Breaker Flip Mechanics
        /// <summary>
        /// Call when player clicks a breaker lever in the UI/3D panel view.
        /// </summary>
        /// <param name="breakerIndex">Index of breaker (0 to 3)</param>
        public void FlipBreaker(int breakerIndex)
        {
            if (breakerIndex < 0 || breakerIndex >= breakerList.Count) return;
            FuseBreaker breaker = breakerList[breakerIndex];

            if (breaker.isFlipped) return; // Prevent double flipping

            // Play mechanical switch click
            if (fuseAudioSource != null && switchClickSFX != null)
            {
                fuseAudioSource.PlayOneShot(switchClickSFX);
            }

            // Rotate physical lever 40 degrees UP
            if (breaker.breakerSwitchTransform != null)
            {
                breaker.breakerSwitchTransform.localRotation = Quaternion.Euler(-40.0f, 0f, 0f);
            }
            breaker.isFlipped = true;

            // Verify sequence
            int expectedBreakerIndex = (randomizedSequence.Count > currentSequenceStep) ? randomizedSequence[currentSequenceStep] : -1;

            if (breakerIndex == expectedBreakerIndex)
            {
                // Correct breaker in sequence!
                if (breaker.indicatorLED != null)
                {
                    breaker.indicatorLED.color = Color.green;
                    breaker.indicatorLED.enabled = true;
                }

                currentSequenceStep++;
                Debug.Log($"[UtilityFuseBoxController] Breaker {breakerIndex + 1} flipped correctly! Sequence Progress: {currentSequenceStep}/4");

                // Check if all 4 breakers flipped in correct order
                if (currentSequenceStep >= 4)
                {
                    OnSequenceCompleted();
                }
            }
            else
            {
                // Incorrect sequence breaker clicked!
                OnSequenceFailed();
            }
        }

        private void OnSequenceCompleted()
        {
            if (fuseAudioSource != null && powerSurgeSFX != null)
            {
                fuseAudioSource.PlayOneShot(powerSurgeSFX);
            }

            currentState = FuseBoxState.PowerRestored;

            // Lock mouse cursor back to First Person view
            Cursor.lockState = CursorLockMode.Locked;
            Cursor.visible = false;

            RotateDoor(false);

            // Trigger Power Restoration across facility
            if (GameStateManager.Instance != null)
            {
                GameStateManager.Instance.RestorePower();
            }

            Debug.Log("[UtilityFuseBoxController] SUCCESS: All breakers activated in sequence! Power grid restored.");
        }

        private void OnSequenceFailed()
        {
            if (fuseAudioSource != null && errorBuzzSFX != null)
            {
                fuseAudioSource.PlayOneShot(errorBuzzSFX);
            }

            if (sparkParticleFX != null)
            {
                sparkParticleFX.Play();
            }

            Debug.LogWarning($"[UtilityFuseBoxController] SEQUENCE FAILURE at step {currentSequenceStep + 1}! Electrical arc triggered. Resetting panel.");
            ResetAllBreakers();
        }

        private void ResetAllBreakers()
        {
            currentSequenceStep = 0;

            for (int i = 0; i < breakerList.Count; i++)
            {
                FuseBreaker breaker = breakerList[i];
                breaker.isFlipped = false;

                // Rotate lever back DOWN (0 degrees)
                if (breaker.breakerSwitchTransform != null)
                {
                    breaker.breakerSwitchTransform.localRotation = Quaternion.identity;
                }

                // Set LED to Red (Tripped)
                if (breaker.indicatorLED != null)
                {
                    breaker.indicatorLED.color = Color.red;
                    breaker.indicatorLED.enabled = (currentState == FuseBoxState.TrippedWaiting || currentState == FuseBoxState.PlayerInteracting);
                }
            }
        }

        private void GenerateRandomSequence()
        {
            randomizedSequence = new List<int> { 0, 1, 2, 3 };

            // Fisher-Yates shuffle
            for (int i = randomizedSequence.Count - 1; i > 0; i--)
            {
                int randomIndex = UnityEngine.Random.Range(0, i + 1);
                int temp = randomizedSequence[i];
                randomizedSequence[i] = randomizedSequence[randomIndex];
                randomizedSequence[randomIndex] = temp;
            }

            // Assign indices to breakers
            for (int i = 0; i < breakerList.Count; i++)
            {
                breakerList[i].requiredSequenceIndex = randomizedSequence.IndexOf(i);
            }

            Debug.Log($"[UtilityFuseBoxController] Power Cut Sequence Generated: Breaker [{randomizedSequence[0] + 1}] -> [{randomizedSequence[1] + 1}] -> [{randomizedSequence[2] + 1}] -> [{randomizedSequence[3] + 1}]");
        }
        #endregion

        #region Door Motion Engine
        private void RotateDoor(bool open)
        {
            if (boxDoorTransform == null) return;

            StopDoorCoroutine();
            Quaternion targetRot = open ? Quaternion.Euler(0f, -110f, 0f) : Quaternion.identity;
            doorRotationCoroutine = StartCoroutine(AnimateDoorRotation(targetRot));
        }

        private IEnumerator AnimateDoorRotation(Quaternion targetRotation)
        {
            float elapsed = 0f;
            float duration = 0.5f;
            Quaternion startRot = boxDoorTransform.localRotation;

            while (elapsed < duration)
            {
                elapsed += Time.deltaTime;
                boxDoorTransform.localRotation = Quaternion.Slerp(startRot, targetRotation, elapsed / duration);
                yield return null;
            }

            boxDoorTransform.localRotation = targetRotation;
        }

        private void StopDoorCoroutine()
        {
            if (doorRotationCoroutine != null)
            {
                StopCoroutine(doorRotationCoroutine);
                doorRotationCoroutine = null;
            }
        }
        #endregion

        #region Event Handlers
        private void HandlePowerCut()
        {
            currentState = FuseBoxState.TrippedWaiting;
            GenerateRandomSequence();
            ResetAllBreakers();
            RotateDoor(true);

            Debug.LogWarning("[UtilityFuseBoxController] POWER CUT DETECTED! Breakers tripped. Panel door opened.");
        }

        private void HandlePowerRestored()
        {
            currentState = FuseBoxState.PoweredNormal;
            RotateDoor(false);
        }
        #endregion
    }
}
`
  }
];


