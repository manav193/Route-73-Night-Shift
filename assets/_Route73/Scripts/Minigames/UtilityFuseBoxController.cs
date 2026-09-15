using System;
using System.Collections.Generic;
using Route73.Core;
using UnityEngine;

namespace Route73.Minigames
{
    /// <summary>Runtime states for the Utility Room fuse box.</summary>
    public enum FuseBoxState
    {
        PoweredNormal,
        TrippedWaiting,
        PlayerInteracting,
        PowerRestored
    }

    /// <summary>Scene references and state for one physical breaker.</summary>
    [Serializable]
    public sealed class FuseBreaker
    {
        public Transform breakerSwitchTransform;
        public Light indicatorLED;
        public bool isFlipped;
        public int requiredSequenceIndex;
    }

    /// <summary>Runs the four-breaker power restoration minigame.</summary>
    [DisallowMultipleComponent]
    public sealed class UtilityFuseBoxController : MonoBehaviour, IInteractable
    {
        private const int RequiredBreakerCount = 4;

        [SerializeField] private List<FuseBreaker> breakerList = new List<FuseBreaker>(RequiredBreakerCount);
        [SerializeField] private Transform boxDoorTransform;
        [SerializeField] private ParticleSystem sparkParticleFX;
        [SerializeField] private AudioSource fuseAudioSource;
        [SerializeField] private AudioClip switchClickSFX;
        [SerializeField] private AudioClip errorBuzzSFX;
        [SerializeField] private AudioClip powerSurgeSFX;
        [SerializeField, Min(0.1f)] private float maxInteractionDistance = 2.0f;
        [SerializeField] private Transform playerTransform;

        private readonly int[] randomizedSequence = { 0, 1, 2, 3 };
        private int currentSequenceStep;
        private bool eventsSubscribed;

        /// <summary>Gets the current fuse-box state.</summary>
        public FuseBoxState CurrentState { get; private set; } = FuseBoxState.PoweredNormal;

        private void Awake()
        {
            EnsureFourBreakers();
            ResetBreakers(false);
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
        }

        private void OnDestroy()
        {
            Unsubscribe();
        }

        /// <inheritdoc />
        public bool CanInteract()
        {
            if (CurrentState != FuseBoxState.TrippedWaiting &&
                CurrentState != FuseBoxState.PlayerInteracting)
            {
                return false;
            }

            return playerTransform == null ||
                   (playerTransform.position - transform.position).sqrMagnitude <=
                   maxInteractionDistance * maxInteractionDistance;
        }

        /// <inheritdoc />
        public string GetInteractionPrompt()
        {
            return CurrentState == FuseBoxState.PoweredNormal
                ? "Fuse Box [POWER ONLINE]"
                : "Press [E] to Inspect Fuse Box Panel";
        }

        /// <inheritdoc />
        public void Interact()
        {
            if (CanInteract())
            {
                CurrentState = FuseBoxState.PlayerInteracting;
            }
        }

        /// <summary>Attempts to flip a breaker in the current restoration sequence.</summary>
        public void FlipBreaker(int breakerIndex)
        {
            if (CurrentState != FuseBoxState.PlayerInteracting ||
                breakerIndex < 0 || breakerIndex >= breakerList.Count)
            {
                return;
            }

            if (breakerIndex != randomizedSequence[currentSequenceStep])
            {
                PlayOneShot(errorBuzzSFX);
                sparkParticleFX?.Play();
                ResetBreakers(true);
                return;
            }

            FuseBreaker breaker = breakerList[breakerIndex];
            breaker.isFlipped = true;
            SetIndicator(breaker, Color.green);
            PlayOneShot(switchClickSFX);
            currentSequenceStep++;

            if (currentSequenceStep < RequiredBreakerCount)
            {
                return;
            }

            CurrentState = FuseBoxState.PowerRestored;
            PlayOneShot(powerSurgeSFX);
            GameStateManager.Instance?.RestorePower();
        }

        private void HandlePowerCut()
        {
            ShuffleSequence();
            ResetBreakers(true);
            CurrentState = FuseBoxState.TrippedWaiting;
        }

        private void HandlePowerRestored()
        {
            CurrentState = FuseBoxState.PoweredNormal;
            ResetBreakers(false);
        }

        private void ShuffleSequence()
        {
            for (int index = randomizedSequence.Length - 1; index > 0; index--)
            {
                int swapIndex = UnityEngine.Random.Range(0, index + 1);
                int value = randomizedSequence[index];
                randomizedSequence[index] = randomizedSequence[swapIndex];
                randomizedSequence[swapIndex] = value;
            }

            for (int step = 0; step < randomizedSequence.Length; step++)
            {
                breakerList[randomizedSequence[step]].requiredSequenceIndex = step;
            }
        }

        private void ResetBreakers(bool tripped)
        {
            currentSequenceStep = 0;
            for (int index = 0; index < breakerList.Count; index++)
            {
                FuseBreaker breaker = breakerList[index];
                if (breaker == null)
                {
                    continue;
                }

                breaker.isFlipped = false;
                SetIndicator(breaker, tripped ? Color.red : Color.green);
            }
        }

        private static void SetIndicator(FuseBreaker breaker, Color color)
        {
            if (breaker != null && breaker.indicatorLED != null)
            {
                breaker.indicatorLED.color = color;
                breaker.indicatorLED.enabled = true;
            }
        }

        private void PlayOneShot(AudioClip clip)
        {
            if (fuseAudioSource != null && clip != null)
            {
                fuseAudioSource.PlayOneShot(clip);
            }
        }

        private void EnsureFourBreakers()
        {
            if (breakerList == null)
            {
                breakerList = new List<FuseBreaker>(RequiredBreakerCount);
            }

            while (breakerList.Count < RequiredBreakerCount)
            {
                breakerList.Add(new FuseBreaker());
            }

            if (breakerList.Count > RequiredBreakerCount)
            {
                breakerList.RemoveRange(RequiredBreakerCount, breakerList.Count - RequiredBreakerCount);
            }
        }

        private void OnValidate()
        {
            maxInteractionDistance = Mathf.Max(0.1f, maxInteractionDistance);
            EnsureFourBreakers();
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
    }
}
