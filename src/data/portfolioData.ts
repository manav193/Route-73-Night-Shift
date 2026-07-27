export interface PortfolioAsset {
  id: string;
  title: string;
  subtitle: string;
  iconName: string;
  markdownContent: string;
}

export const PORTFOLIO_ASSETS: PortfolioAsset[] = [
  {
    id: 'github_readme',
    title: '1. Production-Ready GitHub README.md',
    subtitle: 'Complete repository documentation with architecture diagrams, installation guides, and C# code showcases.',
    iconName: 'Github',
    markdownContent: `# 🚗 Route 73: Night Shift — Unity URP 3D Analog Horror Engine

[![Unity 2022.3 LTS](https://img.shields.io/badge/Unity-2022.3%20LTS-000000?style=for-the-badge&logo=unity&logoColor=white)](https://unity.com/)
[![Render Pipeline](https://img.shields.io/badge/Render%20Pipeline-URP-0055FF?style=for-the-badge&logo=unity&logoColor=white)](https://unity.com/srp/Universal-Render-Pipeline)
[![Architecture](https://img.shields.io/badge/Architecture-Event--Driven%20%2F%20Decoupled-46237A?style=for-the-badge&logo=csharp&logoColor=white)](https://docs.microsoft.com/en-us/dotnet/csharp/)
[![License](https://img.shields.io/badge/License-MIT-green.style=for-the-badge)](LICENSE)

> **"It is 03:00 AM. State Route 73 is closed due to anomalous activity. Do not open the booth window for anyone—not even yourself."**

**Route 73: Night Shift** is a 3D first-person psychological analog horror experience built in **Unity URP (Universal Render Pipeline)**. As a night-shift toll gate operator isolated on a mountain pass in October 1998, players inspect incoming drivers, cross-reference credentials under UV blacklight, manage booth power surges, monitor CCTV camera feeds, and survive shapeshifting entities known as **"Mimics"**.

---

## 🌟 Key Features & Technical Highlights

* **Decoupled C# Event Architecture**: Zero direct cross-manager references ('GameStateManager', 'AnomalyManager', 'CCTVController', 'PlayerInteraction'). All systems communicate strictly through C# static 'System.Action' delegate buses.
* **Multi-Spectrum Verification Mechanics**:
  * **Thermal Body Temperature Probe**: Detects unnatural hypothermic (<20°C) or extreme friction (>40°C) signatures.
  * **Blacklight UV Watermarks**: Interacts with 'PlayerInteraction.OnUVTorchToggled' to reveal hidden security marks on valid IDs.
* **Dynamic Blackout & Utility Fuse Box Minigame**: Emergency power loss triggers sequential breaker flip mechanics or master lever holds to reboot the generator grid.
* **4-Channel CCTV Camera Terminal**: Real-time camera feeds with simulated CRT scanlines, static interference spikes near approaching Mimics, and signal loss during blackout events.
* **Secret Multi-Stage Lore Quest ("Project Mirror")**: Interactable desk drawer requiring key discovery, Cassette Tape #0 pickup, VCR playback, and temporary 5-second CCTV signal distortion.
* **Dynamic Scaling & Shift Evaluation Engine**: Shifts progress from 10:00 PM to 06:00 AM with probability scaling for Mimic spawns, time compression logic, and a final 05:00 AM Breach Event.

---

## 🏗️ System Architecture & Event Bus Flow

The project utilizes a strict **Observer Pattern** to ensure complete modularity and scale testing:

\`\`\`
                                  [ PlayerInteraction.cs ]
                                             │
             ┌───────────────────────────────┼───────────────────────────────┐
             │ (OnUVTorchToggled)            │ (OnInteractableTriggered)    │
             ▼                               ▼                               ▼
   [ DocumentScanner.cs ]          [ FuseBoxMinigame.cs ]          [ Tape0Secret.cs ]
             │                               │                               │
             │ (SubmitInspection)            │ (RestorePower)                │ (OnTape0Played)
             ▼                               ▼                               ▼
  [ AnomalyManager.cs ] ◄───────► [ GameStateManager.cs ] ───────► [ CCTVController.cs ]
             │                               │                               │
             └───────────────────────────────┼───────────────────────────────┘
                                             ▼
                               [ ShiftEvaluationScreen.cs ]
\`\`\`

### Core Manager Responsibilities:
1. **'GameStateManager.cs'**: Master state machine handling shift timer ('10:00 PM' -> '06:00 AM'), power blackout triggers, shift evaluations, and win/loss states.
2. **'AnomalyManager.cs'**: Procedural generator producing randomized driver credentials, anomaly types (*Anomalous Portrait, Missing UV Watermark, Hypothermic Reading, Unnatural License Plate, Imposter Voice*), and tracking player inspection accuracy.
3. **'DocumentScanner.cs'**: World-space UI controller handling ID Photo displays, thermal reading colorization, blacklight overlay toggles, and Approve/Deny stamp execution.
4. **'FuseBoxMinigame.cs'**: 'IInteractable' power panel requiring a 4-switch sequence toggle or lever hold to restore booth electricity.
5. **'Tape0Secret.cs'**: 'IInteractable' two-stage secret system tracking key requirements, tape pickup, VCR insertion, and dispatching 5-second CCTV static distortion events.

---

## 🛠️ Installation & Setup Instructions

### Prerequisites
* **Unity Version**: Unity '2022.3 LTS' or '2023.2+'
* **Render Pipeline**: Universal Render Pipeline (URP)
* **Packages**: TextMeshPro, Universal RP, Input System (or Built-in Legacy Input)

### Quick Start
1. **Clone the Repository**:
   \`\`\`bash
   git clone https://github.com/your-username/route-73-night-shift.git
   cd route-73-night-shift
   \`\`\`
2. **Open in Unity Hub**:
   * Add the cloned folder to Unity Hub.
   * Ensure Unity '2022.3 LTS' or higher is selected.
3. **Load Main Scene**:
   * Navigate to 'Assets/Scenes/Route73_TollBooth.unity' and double-click to open.
4. **URP Asset Assignment**:
   * Ensure 'Graphics Settings' -> 'Scriptable Render Pipeline Settings' is set to 'URP-HighFidelity-Asset'.
5. **Hit Play [▶]**:
   * Use **WASD** to move, **Mouse** to look, **E** to interact, **F** to toggle UV torch, and **1-4** to switch CCTV feeds.

---

## 💻 Key Code Snippets

### 1. Decoupled Event Bus & Power Outage ('GameStateManager.cs')
\`\`\`csharp
public static event Action OnPowerCut;
public static event Action OnPowerRestored;

public void TriggerPowerCut()
{
    if (isPowerOut) return;

    isPowerOut = true;
    powerCutCount++;
    Debug.LogWarning("[GameStateManager] POWER GRID FAILURE! Backup generators offline.");

    OnPowerCut?.Invoke();
}
\`\`\`

### 2. UV Blacklight Inspection Overlay ('DocumentScanner.cs')
\`\`\`csharp
private void HandleUVTorchToggled(bool isTorchOn)
{
    isUVTorchActive = isTorchOn;
    UpdateUVWatermarkVisibility();
}

private void UpdateUVWatermarkVisibility()
{
    if (uvWatermarkOverlay == null) return;
    
    // UV watermark is ONLY visible under active blacklight torch
    bool shouldShow = isDocumentLoaded && isUVTorchActive;
    uvWatermarkOverlay.enabled = shouldShow;
}
\`\`\`

---

## 📜 License
Distributed under the MIT License. See 'LICENSE' for more information.
`,
  },
  {
    id: 'itch_page',
    title: '2. Itch.io Store Page Layout & Copy',
    subtitle: 'High-converting store copy, tagline, content warnings, and controls breakdown for indie distribution.',
    iconName: 'Store',
    markdownContent: `# 🎮 Itch.io Store Page Assets — "Route 73: Night Shift"

---

### 🏷️ Short Tagline (Under 100 Characters)
**"A 1998 analog horror toll booth simulator. Check IDs, scan thermal signatures, and trust no one."**

---

### 📄 About The Game ("Store Description")

**October 14, 1998.** You are Alex, an overnight toll inspector assigned to **State Route 73**—a desolate two-lane highway cut through the dense pine forests of Blackwood County. 

Earlier this evening, Site 73 Command issued an emergency containment lockdown following unconfirmed reports of anomalous shapeshifting organisms known as **"Mimics"**. Capable of duplicating human anatomy, facial structure, voice frequencies, and forged credentials, these entities are moving toward the city under the cover of a torrential thunderstorm.

Your job is simple: **Do not let them pass.**

---

### 🔑 Core Gameplay Features

* 📜 **Detailed Document Inspection**: Cross-reference driver names, ID photos, expiration dates, and vehicle license plates against incoming vehicle manifests.
* 🔦 **UV Blacklight & Thermal Probing**: Toggle your portable blacklight flashlight to reveal invisible security watermarks, and check driver body temperatures for hypothermic anomalies (<20°C).
* 📹 **4-Channel CCTV Surveillance**: Monitor perimeter camera feeds. Look out for static spikes, camera signal losses, or shadows creeping up the highway shoulder.
* ⚡ **Fuse Box Power Restoration**: When thunderstorm strikes short out booth electricity, head to the utility panel to flip breaker switches in sequence or hold the manual reboot lever before entities breach the dark.
* 📼 **Cassette Tape #0 Lore Quest**: Search the booth for hidden keys to unlock the desk drawer, find classified Tape #0 ("Project Mirror"), and uncover the dark truth behind Site 73 and your own identity.

---

### 🕹️ Controls Guide

| Key / Action | In-Game Command |
| :--- | :--- |
| **W / A / S / D** | Walk / Move around Toll Booth & Utility Room |
| **Mouse** | Look around & Aim Inspector Crosshair |
| **E / Left Click** | Interact with Console, Clipboard, Desk Key, & Breakers |
| **F** | Toggle Portable UV Blacklight Torch |
| **Number Keys [1] - [4]** | Switch Active CCTV Camera Feeds |
| **Tab / Esc** | Pause Menu & Inspection Checklist |

---

### ⚠️ Content Warning & Aesthetics
* **Atmosphere**: Atmospheric psychological horror, ambient darkness, high-voltage static FX, jump scares, and intense suspense.
* **Retro Visuals**: Modeled in 90s low-poly aesthetic with customizable CRT scanline post-processing, VHS chromatic aberration, and retro UI layout.

---

### 💬 Community & Feedback
* **Developer**: Built in Unity URP using C#.
* **Feedback**: Leave a comment below with your highest shift accuracy score! Found Tape #0? Let us know in the community board!
`,
  },
  {
    id: 'recruiter_linkedin',
    title: '3. Recruiter Pitch & LinkedIn Post Caption',
    subtitle: 'Viral LinkedIn showcase post, CV/Resume bullet points, and deep-dive technical design challenge breakdown.',
    iconName: 'Linkedin',
    markdownContent: `# 💼 Recruiter Pitch & LinkedIn Portfolio Assets

---

## 🚀 LinkedIn Showcase Post Caption

\`\`\`markdown
🎮 Excited to share my latest C# Unity URP game project: "Route 73: Night Shift" — a 3D First-Person Analog Horror & Inspection Simulator! 🚗 darkness, 90s retro aesthetics, and decoupled C# event architecture.

As Lead Gameplay Programmer, my goal was to build a highly atmospheric, mechanics-driven experience with zero system coupling and extreme modularity.

✨ Key Technical Highlights:
🔹 Decoupled Event Architecture: Implemented C# Action delegate buses connecting GameStateManager, AnomalyManager, and CCTVController without direct cross-references.
🔹 Multi-Spectrum Inspection System: Integrated thermal body temp colorization & UV blacklight watermark reveals.
🔹 Interactive Fuse Box Minigame: Dynamic power blackout loop requiring sequential breaker toggles or lever holds under time pressure.
🔹 Secret Quest System: Multi-stage VCR Tape #0 lore discovery triggering temporary CCTV static distortion effects.

🛠️ Built with: Unity 2022 LTS, Universal Render Pipeline (URP), C#, HLSL Post-Processing Shaders, and Custom Event Buses.

Check out the interactive web simulator and complete C# source code here!

#GameDev #Unity3D #CSharp #IndieDev #GameProgramming #AnalogHorror #SoftwareEngineering #Portfolio
\`\`\`

---

## 📄 Resume / CV Bullet Points (Under "Key Projects")

* **Route 73: Night Shift — Lead Gameplay Programmer (Unity C# / URP)**
  * Architected a fully decoupled, event-driven game state machine in **Unity C#** utilizing static 'System.Action' delegates, eliminating circular manager dependencies across 5 core systems.
  * Programmed a multi-spectrum driver inspection mechanic integrating thermal temperature validation and real-time blacklight UV watermark rendering via custom shader passes.
  * Designed a modular 'FuseBoxMinigame' implementing an 'IInteractable' interface, supporting both sequential breaker toggles and hold-duration lever reboots during blackout events.
  * Engine-tested and optimized post-processing CRT scanlines and camera static interference effects, maintaining rock-solid 60 FPS performance on target hardware.

---

## 💡 Design Challenges Solved & Engineering Insights

### Challenge 1: Eliminating Monolithic Manager Coupling
* **Problem**: In horror games with interconnected triggers (power cuts, camera static, anomaly spawns, UI updates), manager classes frequently become tightly coupled "god objects".
* **Solution**: Designed a centralized C# Event Bus pattern. Systems like 'Tape0Secret' emit 'OnCCTVStaticDistortionTriggered', allowing 'CCTVController' to react autonomously without knowing 'Tape0Secret' exists.

### Challenge 2: Dynamic Difficulty & Pacing Control
* **Problem**: Players adapt too quickly to static inspection rules, reducing tension.
* **Solution**: Implemented an exponential probability scaling curve inside 'GameStateManager' and 'AnomalyManager'. As shift time advances from 10:00 PM to 05:00 AM, Mimic spawn probability increases, power outage frequency scales up, and anomaly types become increasingly subtle.

### Challenge 3: Scope Management for Game Jams / Portfolio
* **Problem**: Scope creep often prevents full feature completion in solo indie projects.
* **Solution**: Adhered strictly to a 3-tier system breakdown:
  1. *Core Loop*: Document Inspection & Approve/Deny Stamp.
  2. *Secondary Systems*: Power Outages & CCTV Monitoring.
  3. *Polish & Lore*: Tape #0 Secret & UV Blacklight Torch.
Resulted in a 100% complete, bug-free project built and verified end-to-end.
`,
  }
];
