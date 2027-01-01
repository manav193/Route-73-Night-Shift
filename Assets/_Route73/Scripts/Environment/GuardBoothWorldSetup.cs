using Route73.Core;
using UnityEngine;

namespace Route73.Environment
{
    /// <summary>Lighting modes used inside the Guard Booth.</summary>
    public enum BoothLightingState
    {
        Normal,
        PowerCut,
        UVOverloadActive
    }

    /// <summary>Coordinates Guard Booth lighting and exposes level-design anchors.</summary>
    [DisallowMultipleComponent]
    public sealed class GuardBoothWorldSetup : MonoBehaviour
    {
        [SerializeField] private Vector3 boothDimensions = new Vector3(3.0f, 3.0f, 2.5f);
        [SerializeField] private Transform deskAnchor;
        [SerializeField] private Transform crtTerminalAnchor;
        [SerializeField] private Transform deskRadioAnchor;
        [SerializeField] private Transform tape0LockboxAnchor;
        [SerializeField] private Transform uvOverloadLampAnchor;
        [SerializeField] private Transform inspectionWindowAnchor;
        [SerializeField] private Transform boothExitDoorAnchor;
        [SerializeField] private Light deskLampLight;
        [SerializeField] private Light overheadRoomLight;
        [SerializeField] private Light crtScreenGlowLight;
        [SerializeField] private Light emergencyBeaconLight;
        [SerializeField] private Color normalDeskColor = new Color(1.0f, 0.72f, 0.4f);
        [SerializeField] private Color emergencyColor = Color.red;

        private bool eventsSubscribed;

        /// <summary>Gets the current lighting state.</summary>
        public BoothLightingState CurrentLightingState { get; private set; } = BoothLightingState.Normal;

        private void OnEnable()
        {
            if (!eventsSubscribed)
            {
                GameStateManager.OnPowerCut += HandlePowerCut;
                GameStateManager.OnPowerRestored += HandlePowerRestored;
                eventsSubscribed = true;
            }

            ApplyLighting(CurrentLightingState);
        }

        private void OnDisable()
        {
            Unsubscribe();
        }

        private void OnDestroy()
        {
            Unsubscribe();
        }

        /// <summary>Activates or deactivates the UV-overload lighting preset.</summary>
        public void SetUVOverload(bool active)
        {
            ApplyLighting(active ? BoothLightingState.UVOverloadActive : BoothLightingState.Normal);
        }

        private void HandlePowerCut()
        {
            ApplyLighting(BoothLightingState.PowerCut);
        }

        private void HandlePowerRestored()
        {
            ApplyLighting(BoothLightingState.Normal);
        }

        private void ApplyLighting(BoothLightingState state)
        {
            CurrentLightingState = state;
            bool normalPower = state == BoothLightingState.Normal;
            bool uvOverload = state == BoothLightingState.UVOverloadActive;

            SetLight(deskLampLight, normalPower || uvOverload, uvOverload ? Color.magenta : normalDeskColor);
            SetLight(overheadRoomLight, normalPower, Color.white);
            SetLight(crtScreenGlowLight, normalPower, Color.green);
            SetLight(emergencyBeaconLight, state == BoothLightingState.PowerCut, emergencyColor);
        }

        private static void SetLight(Light lightComponent, bool enabled, Color color)
        {
            if (lightComponent == null)
            {
                return;
            }

            lightComponent.enabled = enabled;
            lightComponent.color = color;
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

        private void OnDrawGizmosSelected()
        {
            Matrix4x4 previous = Gizmos.matrix;
            Gizmos.matrix = Matrix4x4.TRS(transform.position, transform.rotation, Vector3.one);
            Gizmos.color = Color.yellow;
            Gizmos.DrawWireCube(Vector3.up * boothDimensions.y * 0.5f, boothDimensions);
            Gizmos.matrix = previous;

            DrawAnchor(deskAnchor, Color.cyan);
            DrawAnchor(crtTerminalAnchor, Color.green);
            DrawAnchor(deskRadioAnchor, Color.blue);
            DrawAnchor(tape0LockboxAnchor, Color.magenta);
            DrawAnchor(uvOverloadLampAnchor, Color.magenta);
            DrawAnchor(inspectionWindowAnchor, Color.red);
            DrawAnchor(boothExitDoorAnchor, Color.white);
        }

        private static void DrawAnchor(Transform anchor, Color color)
        {
            if (anchor == null)
            {
                return;
            }

            Gizmos.color = color;
            Gizmos.DrawWireSphere(anchor.position, 0.12f);
        }
    }
}
