using System;
using System.Collections;
using System.Text;
using Route73.Core;
using TMPro;
using UnityEngine;
using UnityEngine.UI;

namespace Route73.Controllers
{
    /// <summary>Runs the diegetic CRT boot sequence and starts the selected game mode.</summary>
    [DisallowMultipleComponent]
    public sealed class TerminalOSController : MonoBehaviour
    {
        [SerializeField] private TextMeshProUGUI bootTextDisplay;
        [SerializeField] private GameObject modeSelectionPanel;
        [SerializeField] private TextMeshProUGUI modeDescriptionText;
        [SerializeField] private Button quickDemoButton;
        [SerializeField] private Button fullCampaignButton;
        [SerializeField] private AudioSource terminalAudioSource;
        [SerializeField] private AudioClip keyClickSFX;
        [SerializeField] private AudioClip bootCompleteSFX;
        [SerializeField] private AudioClip buttonSelectSFX;
        [SerializeField, Min(0.001f)] private float typingSpeed = 0.03f;
        [SerializeField] private string[] bootSequenceLines =
        {
            "ROUTE 73 INDUSTRIAL OS v4.12 [1998-09-14]",
            "INITIALIZING TOLL BOOTH HARDWARE CONTROLLER...",
            "VERIFYING CCTV MATRIX... OK",
            "LOADING MIMIC DETECTION PROTOCOL... ACTIVE",
            "SYSTEM READY. SELECT OPERATING SHIFT PROFILE."
        };

        private readonly StringBuilder bootBuilder = new StringBuilder(512);
        private Coroutine bootCoroutine;
        private bool eventsSubscribed;
        private bool buttonsBound;

        /// <summary>Raised after a mode is configured and its shift starts.</summary>
        public static event Action<GameMode> OnModeSelectedAndLaunched;

        private void OnEnable()
        {
            Subscribe();
            BindButtons();
        }

        private void OnDisable()
        {
            Unsubscribe();
            UnbindButtons();
            StopBoot();
        }

        private void OnDestroy()
        {
            Unsubscribe();
            UnbindButtons();
        }

        /// <summary>Configures and starts the selected shift mode.</summary>
        public void LaunchMode(GameMode mode)
        {
            PlayOneShot(buttonSelectSFX);
            if (GameStateManager.Instance == null)
            {
                Debug.LogError("Cannot launch a shift without GameStateManager.Instance.", this);
                return;
            }

            GameStateManager.Instance.ConfigureGameMode(mode);
            GameStateManager.Instance.StartShift();
            InvokeModeLaunchedSafely(mode);
        }

        private void HandleTerminalFocusAchieved()
        {
            StopBoot();
            bootCoroutine = StartCoroutine(BootRoutine());
        }

        private void HandleTerminalExited()
        {
            StopBoot();
            if (modeSelectionPanel != null)
            {
                modeSelectionPanel.SetActive(false);
            }
        }

        private IEnumerator BootRoutine()
        {
            bootBuilder.Clear();
            if (bootTextDisplay != null)
            {
                bootTextDisplay.text = string.Empty;
            }

            if (modeSelectionPanel != null)
            {
                modeSelectionPanel.SetActive(false);
            }

            for (int lineIndex = 0; lineIndex < bootSequenceLines.Length; lineIndex++)
            {
                string line = bootSequenceLines[lineIndex] ?? string.Empty;
                for (int characterIndex = 0; characterIndex < line.Length; characterIndex++)
                {
                    bootBuilder.Append(line[characterIndex]);
                    if (bootTextDisplay != null)
                    {
                        bootTextDisplay.SetText(bootBuilder);
                    }

                    PlayOneShot(keyClickSFX);
                    float remaining = typingSpeed;
                    while (remaining > 0.0f)
                    {
                        remaining -= Time.unscaledDeltaTime;
                        yield return null;
                    }
                }

                bootBuilder.Append('\n');
            }

            PlayOneShot(bootCompleteSFX);
            if (modeSelectionPanel != null)
            {
                modeSelectionPanel.SetActive(true);
            }

            bootCoroutine = null;
        }

        private void HandleQuickDemoClicked()
        {
            SetModeDescription("QUICK DEMO: deterministic anomalies on vehicles 2 and 4.");
            LaunchMode(GameMode.QuickDemo);
        }

        private void HandleCampaignClicked()
        {
            SetModeDescription("FULL CAMPAIGN: dynamic hourly anomaly probability.");
            LaunchMode(GameMode.FullCampaign);
        }

        private void SetModeDescription(string description)
        {
            if (modeDescriptionText != null)
            {
                modeDescriptionText.text = description;
            }
        }

        private void BindButtons()
        {
            if (buttonsBound)
            {
                return;
            }

            quickDemoButton?.onClick.AddListener(HandleQuickDemoClicked);
            fullCampaignButton?.onClick.AddListener(HandleCampaignClicked);
            buttonsBound = true;
        }

        private void UnbindButtons()
        {
            if (!buttonsBound)
            {
                return;
            }

            quickDemoButton?.onClick.RemoveListener(HandleQuickDemoClicked);
            fullCampaignButton?.onClick.RemoveListener(HandleCampaignClicked);
            buttonsBound = false;
        }

        private void Subscribe()
        {
            if (eventsSubscribed)
            {
                return;
            }

            DiegeticTerminal.OnTerminalFocusAchieved += HandleTerminalFocusAchieved;
            DiegeticTerminal.OnTerminalExited += HandleTerminalExited;
            eventsSubscribed = true;
        }

        private void Unsubscribe()
        {
            if (!eventsSubscribed)
            {
                return;
            }

            DiegeticTerminal.OnTerminalFocusAchieved -= HandleTerminalFocusAchieved;
            DiegeticTerminal.OnTerminalExited -= HandleTerminalExited;
            eventsSubscribed = false;
        }

        private void StopBoot()
        {
            if (bootCoroutine != null)
            {
                StopCoroutine(bootCoroutine);
                bootCoroutine = null;
            }
        }

        private void PlayOneShot(AudioClip clip)
        {
            if (terminalAudioSource != null && clip != null)
            {
                terminalAudioSource.PlayOneShot(clip);
            }
        }

        private void InvokeModeLaunchedSafely(GameMode mode)
        {
            try
            {
                OnModeSelectedAndLaunched?.Invoke(mode);
            }
            catch (Exception exception)
            {
                Debug.LogException(exception, this);
            }
        }
    }
}
