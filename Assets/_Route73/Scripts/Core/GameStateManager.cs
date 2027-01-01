using System;
using UnityEngine;

namespace Route73.Core
{
    /// <summary>High-level runtime states for a Route 73 shift.</summary>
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

    /// <summary>Available shift pacing and anomaly scheduling modes.</summary>
    public enum GameMode
    {
        QuickDemo,
        FullCampaign
    }

    /// <summary>
    /// Owns global shift state, game-mode selection, power events, and inspection penalties.
    /// </summary>
    [DisallowMultipleComponent]
    public sealed class GameStateManager : MonoBehaviour
    {
        [Header("Game State")]
        [SerializeField] private GameState currentState = GameState.MainMenu;
        [SerializeField] private GameMode selectedGameMode = GameMode.FullCampaign;

        [Header("Inspection Penalties")]
        [SerializeField, Min(0)] private int falsePositivePenaltyPoints;

        /// <summary>Gets the active game-state manager.</summary>
        public static GameStateManager Instance { get; private set; }

        /// <summary>Raised whenever the high-level game state changes.</summary>
        public static event Action<GameState> OnGameStateChanged;

        /// <summary>Raised when booth power is cut.</summary>
        public static event Action OnPowerCut;

        /// <summary>Raised when booth power is restored.</summary>
        public static event Action OnPowerRestored;

        /// <summary>Raised when a game mode is selected.</summary>
        public static event Action<GameMode> OnGameModeSelected;

        /// <summary>Raised when a configured shift begins.</summary>
        public static event Action OnShiftStarted;

        /// <summary>Raised after the accumulated false-positive penalty changes.</summary>
        public static event Action<int> OnFalsePositivePenaltyChanged;

        /// <summary>Gets the current high-level game state.</summary>
        public GameState CurrentState => currentState;

        /// <summary>Gets the selected shift mode.</summary>
        public GameMode SelectedGameMode => selectedGameMode;

        /// <summary>Gets accumulated false-positive penalty points.</summary>
        public int FalsePositivePenaltyPoints => falsePositivePenaltyPoints;

        private void Awake()
        {
            if (Instance != null && Instance != this)
            {
                Debug.LogWarning("A duplicate GameStateManager was destroyed.", this);
                Destroy(gameObject);
                return;
            }

            Instance = this;
        }

        private void OnDestroy()
        {
            if (Instance == this)
            {
                Instance = null;
            }
        }

        /// <summary>Registers a non-negative false-positive inspection penalty.</summary>
        public void RegisterFalsePositivePenalty(int penaltyAmount)
        {
            if (penaltyAmount <= 0)
            {
                return;
            }

            falsePositivePenaltyPoints += penaltyAmount;
            InvokeSafely(OnFalsePositivePenaltyChanged, falsePositivePenaltyPoints);
        }

        /// <summary>Cuts booth power and broadcasts the outage once.</summary>
        public void TriggerPowerCut()
        {
            if (currentState == GameState.PowerOutage)
            {
                return;
            }

            SetState(GameState.PowerOutage);
            InvokeSafely(OnPowerCut);
        }

        /// <summary>Restores booth power and resumes the active shift.</summary>
        public void RestorePower()
        {
            if (currentState != GameState.PowerOutage)
            {
                return;
            }

            SetState(GameState.NormalShift);
            InvokeSafely(OnPowerRestored);
        }

        /// <summary>Configures deterministic demo or probability-driven campaign behavior.</summary>
        public void ConfigureGameMode(GameMode mode)
        {
            selectedGameMode = mode;
            InvokeSafely(OnGameModeSelected, mode);
        }

        /// <summary>Starts a new shift and clears shift-scoped penalty state.</summary>
        public void StartShift()
        {
            falsePositivePenaltyPoints = 0;
            InvokeSafely(OnFalsePositivePenaltyChanged, falsePositivePenaltyPoints);
            SetState(GameState.NormalShift);
            InvokeSafely(OnShiftStarted);
        }

        private void SetState(GameState state)
        {
            if (currentState == state)
            {
                return;
            }

            currentState = state;
            InvokeSafely(OnGameStateChanged, state);
        }

        private void OnValidate()
        {
            falsePositivePenaltyPoints = Mathf.Max(0, falsePositivePenaltyPoints);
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

        private void InvokeSafely<T>(Action<T> handler, T value)
        {
            try
            {
                handler?.Invoke(value);
            }
            catch (Exception exception)
            {
                Debug.LogException(exception, this);
            }
        }
    }
}
