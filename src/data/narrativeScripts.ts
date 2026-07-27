export interface NarrativeScriptCategory {
  id: string;
  title: string;
  subtitle: string;
  iconName: string;
  scripts: NarrativeScriptItem[];
}

export interface NarrativeScriptItem {
  id: string;
  title: string;
  timestampOrSpeaker: string;
  context: string;
  transcript: string;
}

export const NARRATIVE_CATEGORIES: NarrativeScriptCategory[] = [
  {
    id: 'radio_bulletins',
    title: '1. Radio News Bulletins',
    subtitle: 'Broadcasts received via desk radio at key shift intervals on Highway 73.',
    iconName: 'Radio',
    scripts: [
      {
        id: 'radio_10pm',
        title: '10:00 PM Broadcast — Local Highway & Weather Update',
        timestampOrSpeaker: '10:00 PM | K-73 AM News Radio',
        context: 'Plays on desk radio near shift start. Weather worsening; subtle warning flags.',
        transcript: `[SFX: Heavy analog radio tuning, crackle of mid-frequency AM static, rain pounding rhythmically on booth tin roof]

[RADIO ANNOUNCER - WARM, TIRED 1990S BROADCASTER VOICE]
"Good evening, Blackwood County. You're tuned to W73 AM, your eye on the pass. 

Current conditions at 10:00 PM: Temperature dropping rapidly across the Ridge. Torrential rainfall continues along State Route 73, with dense zero-visibility fog forming between Mile Markers 60 and 80. State Highway Patrol urges all late-night commuters to exercise extreme caution and maintain safe braking distances.

In local news, Highway Maintenance reports a minor cargo spill near Mile Marker 73 following an overturned flatbed semi earlier this evening. Crews are on site handling non-hazardous containment. Drivers are advised that the Route 73 Inspection Gate remains under mandatory single-lane checkpoint status.

If you're out on the road tonight... keep your high beams on, lock your doors, and drive safe out there."

[SFX: Soft cassette tape hiss, low hum of desk lamp, faint distance thunder]`
      },
      {
        id: 'radio_01am',
        title: '01:00 AM Broadcast — Emergency Alert & Erratic Drivers',
        timestampOrSpeaker: '01:00 AM | K-73 AM Emergency Frequency',
        context: 'Tension ramps up. Reports of erratic driver behavior and abandoned cars.',
        transcript: `[SFX: Sudden sharp radio frequency modulation, heavy crackle, electrical hum spikes]

[RADIO ANNOUNCER - STRAINED, HESITANT TONE]
"...We interrupt our overnight music programming for a bulletin from the County Sheriff's Department.

Authorities are issuing a caution for drivers traveling along Route 73 Northbound. Police have received multiple emergency calls regarding erratic driver behavior between Mile Markers 70 and 74. Witnesses report vehicles idling on the road shoulder with headlights off and driver-side doors left wide open... with no occupants inside.

[SFX: Brief pulse of audio static glitching for 0.5 seconds]

County Dispatch has also noted unconfirmed reports of stranded pedestrians standing along the tree line near the toll zone. Do not stop to assist stranded motorists. If you encounter an unattended vehicle or individuals standing near the road edge, do not disembark. Proceed directly to the nearest inspection station and report to on-duty personnel.

I repeat: do not open your vehicle for anyone."

[SFX: High-pitched frequency feedback burst, fading back into rain noise]`
      },
      {
        id: 'radio_04am',
        title: '04:00 AM Broadcast — Distorted EAS Emergency Broadcast',
        timestampOrSpeaker: '04:00 AM | Emergency Broadcast System (EAS)',
        context: 'Full system lockdown warning. Synthesized voice warning toll operators against opening doors.',
        transcript: `[SFX: Loud jarring EAS 1050Hz Emergency Attention Signal tones (3 seconds), heavy digital distortion, audio stuttering]

[SYNTHESIZED EAS AUTOMATED FEMALE VOICE - COLD, MONOTONE, LAYERED WITH REVERB]
"THIS IS AN EMERGENCY ACTION NOTIFICATION DISPATCHED BY SITE 73 CONTAINMENT COMMAND. 

EFFECTIVE 04:00 HOURS. ALL HIGHWAY ACCESS TO ROUTE 73 IS TERMINATED. 

STATEMENT FOR TOLL STATION AND INSPECTION BOOTH OPERATORS: 
ANOMALOUS BIOLOGICAL IMITATORS ARE ACTIVE WITHIN THE SECTOR. THEY POSSESS THE CAPACITY TO DUPLICATE HUMAN ANATOMY, CLOTHING, IDENTIFICATION DOCUMENTS, AND SPEECH PATTERNS.

CRITICAL DIRECTIVE:
DO NOT EXIT YOUR BOOTH UNDER ANY CIRCUMSTANCES. 
DO NOT OPEN THE SECURITY DOOR OR DISARM THE GLASS BARRIER FOR ANY INDIVIDUAL. 

[SFX: Heavy pitch-shifted vocal distortion overrides audio - deep guttural double-voice]

THE ENEMY MAY APPEAR AS KNOWN RELATIVES, HIGHWAY PATROL OFFICERS, OR SECTOR SUPERVISORS. THEY WILL USE RECOGNIZABLE VOICES TO REQUEST ACCESS.

IF AN INDIVIDUAL EXHIBITS UNNATURAL BODY TEMPERATURE BELOW THIRTY DEGREES CELSIUS, AUDIO FREQUENCY STUTTERING, OR ABSENCE OF FACIAL WATERMARK... ENGAGE THE OVERLOAD LAMP IMMEDIATELY.

GOD HELP YOU ALL."

[SFX: Distorted EAS alarm tone cuts into pure dead static]`
      }
    ]
  },
  {
    id: 'driver_scripts',
    title: '2. Driver Interaction Scripts',
    subtitle: 'Dialogue & audio cues for 5 distinct drivers arriving at the toll inspection window.',
    iconName: 'User',
    scripts: [
      {
        id: 'driver_1',
        title: 'Driver 1 — Sarah Miller (Normal Human Commuter)',
        timestampOrSpeaker: 'Driver 1 | Human | Sedan 1992',
        context: 'Anxious commuter trying to get home in the storm. Clear, normal human behavior.',
        transcript: `[SFX: Car engine idling on rain-soaked tarmac, power window motor whirring down, rain splashing into window frame]

SARAH MILLER (28, FEMALE, NERVOUS, SHIVERING):
"(Exhales sharply) Oh thank God, somebody's alive in here. Evening, officer. Weather's getting insane out there... I could barely see the white lines past Mile 70."

[SFX: Paper rustling as ID card and entry permit are slid across the stainless steel counter]

SARAH MILLER:
"Here's my ID and pass. My heater died about twenty miles back, so I'm completely frozen. Is the pass open all the way to Blackwood, or did they block off the bridge?"

[AUDIO/VISUAL CHECK]:
• ID Name: Sarah Miller | Plate: 4-B7390 (Matches Car)
• Thermal Body Temp: 36.8°C (Normal Human Range)
• Voice Audio Frequency: ~210 Hz (Natural Human Tremor)
• UV Watermark: Visible under [F] UV Blacklight

SARAH MILLER (IF DELAYED):
"Is... everything alright with the card? You've been staring at my photo for a while. It's really creeping me out..."`
      },
      {
        id: 'driver_2',
        title: 'Driver 2 — Big Bob (Normal Human Truck Driver)',
        timestampOrSpeaker: 'Driver 2 | Human | Semi-Truck 1988',
        context: 'Tired long-haul trucker carrying lumber. Dry humor, impatient.',
        transcript: `[SFX: Loud diesel engine brake rumble idling, air brakes release hissed, heavy boot stepping on truck footboard]

BIG BOB (52, MALE, GRAVELLY, TIRED):
"Hey boss. Long night, huh? You look like you've been drinkin' the same station coffee as me—tastes like battery acid."

[SFX: Heavy plastic clipboard slapped down onto booth tray, shipping manifest paper rustle]

BIG BOB:
"Got twelve tons of Douglas fir headed down to the mill in Oakhaven. Manifest is right on top. Mind hurryin' it up a notch? My shift clock's runnin' thin and this rain ain't helping my joints."

[AUDIO/VISUAL CHECK]:
• ID Name: Robert "Big Bob" Vance | Plate: TRK-9912
• Thermal Body Temp: 37.1°C (Normal Human Range)
• Voice Audio Frequency: ~115 Hz (Deep Gravelly Human Male)
• UV Watermark: Valid Stamp Present

BIG BOB (UPON STAMP APPROVAL):
"Appreciate it, chief. Stay dry in that little box." [SFX: Heavy diesel acceleration]`
      },
      {
        id: 'driver_3',
        title: 'Driver 3 — Subject "David Chen" (Subtle Mimic)',
        timestampOrSpeaker: 'Driver 3 | MIMIC | Coupe 1990',
        context: 'Mimic attempting flawless mimicry, but cadence and thermal signatures are wrong.',
        transcript: `[SFX: Low engine hum that doesn\'t sound like a standard cylinder timing, window rolls down with unnatural silence]

DAVID CHEN (MIMIC - FLAT MONOTONE CADENCE, ZERO BREATHING PAUSES):
"Good evening inspector. I am traveling to Blackwood. Here are my credentials for inspection."

[SFX: Card pushed forward without standard human hand friction sound]

ALEX (PROTAGONIST - INTERCOM):
"Where are you coming from tonight, sir?"

DAVID CHEN (MIMIC - PAUSES EXACTLY 2.0 SECONDS, VOICE PITCH STAYS UNNATURALLY FLAT):
"I am coming from home. My destination is the city. Everything is within parameters. Please press the gate release button."

[AUDIO/VISUAL CHECK - ANOMALIES DETECTED]:
• Thermal Body Temp: 14.3°C (CRITICAL ANOMALY - Hypothermic / Dead Tissue)
• ID Photo: Right eye iris lacks pupil dilation; jawline is asymmetrical
• Voice Audio Frequency: 160 Hz with 0.0% pitch variance (Robot-like flatline)
• UV Watermark: MISSING under UV Blacklight Torch [F]`
      },
      {
        id: 'driver_4',
        title: 'Driver 4 — Subject "Officer Kowalski" (Aggressive Mimic)',
        timestampOrSpeaker: 'Driver 4 | MIMIC | Patrol Car 1995',
        context: 'Mimic in stolen highway patrol uniform trying to intimidate operator into opening gate.',
        transcript: `[SFX: Police siren chirp, high-power spotlight beaming into booth glass, window banged violently]

OFFICER KOWALSKI (MIMIC - VOICE FREQUENCY WARPING MID-SENTENCE FROM DEEP MALE TO HIGH PITCH):
"OPEN THE GATE! THIS IS OFFICER KOWALSKI, STATE HIGHWAY PATROL! WE ARE IN PURSUIT OF A HIGH-RISK SUBJECT!"

[SFX: Violent fist slam on bulletproof glass - bang! bang!]

OFFICER KOWALSKI (MIMIC - SPEECH STUTTERING AND REPEATING PHRASES):
"Open the gate. Open the... gate-gate. Inspector Alex, open the gate. I am your superior officer. You are required by protocol 73 to open..."

[ALEX LOOKS AT THERMAL SCANNER & ID]:
• Thermal Body Temp: 44.8°C (Extreme Fever / Internal Cellular Friction)
• License Plate: Plate on car reads "POLICE-09", ID Card reads "POLICE-14" (MISMATCH)
• Audio Distortion: Audio spectrum visualizer shows 2 distinct resonant frequencies overlapping (Double Vocal Cords)

OFFICER KOWALSKI (MIMIC - GLITCHING):
"Do not look at the thermal screen, Alex. Look at my face. I look just like him. I have his badge. OPEN THE DOOR!"`
      },
      {
        id: 'driver_5',
        title: 'Driver 5 — "Supervisor Miller" (The Radio Imposter)',
        timestampOrSpeaker: 'Driver 5 | MIMIC | Security Intercom Call',
        context: 'Incoming intercom transmission at 03:30 AM pretending to be booth supervisor.',
        transcript: `[SFX: Intercom chime ringing, speaker static popping, wind howling in background]

SUPERVISOR MILLER (MIMIC - REPLICATING SUPERVISOR\'S VOICE WITH SLIGHT METALLIC REVERB):
"Alex? Alex, do you copy? This is Miller from Sector Command. Listen to me very carefully."

ALEX (INTERCOM):
"Miller? Where are you? The radio said all sector entries were locked."

SUPERVISOR MILLER (MIMIC):
"Ignore the radio broadcast, Alex! We had a frequency breach at headquarters. The broadcast was compromised by insurgents. I'm standing right outside the utility gate behind your booth in the rain."

[SFX: Wet footsteps on gravel right outside the back door of the booth]

SUPERVISOR MILLER (MIMIC - PLEADING / MANIPULATIVE):
"My vehicle broke down and my radio battery is almost dead. Unlock the rear security door and let me in so I can reboot the main circuit panel from inside. Don't leave me out here in the cold, Alex. You know my voice, right? Let me in."

[DIAGNOSTIC NOTE]:
• Audio Analyzer shows frequency peaks matching Supervisor Miller, BUT audio is overlaid with 19kHz ultrasonic carrier wave (Mimic Telepathic Proxy Signature).
• DO NOT UNLOCK THE REAR DOOR.`
      }
    ]
  },
  {
    id: 'tape_0_transcript',
    title: '3. Tape #0 Transcript ("Project Mirror")',
    subtitle: 'Full transcript of classified VCR cassette audio log found in hidden desk drawer.',
    iconName: 'FileCode',
    scripts: [
      {
        id: 'tape0_full',
        title: 'Classified Recording — "Project Mirror" (Recorded Oct 14, 1994)',
        timestampOrSpeaker: 'Cassette Tape #0 | DARPA / Site 73 Audio Log',
        context: 'Discovered in booth hidden drawer. Reveals true nature of Subject #01 and Alex.',
        transcript: `[SFX: Heavy mechanical cassette insertion clunk, VCR head spinning up, tape hiss, magnetic tape drag]

[RECORDING DATE: OCTOBER 14, 1994 — LOCATION: DARPA CONTAINMENT FACILITY SITE 73]

DR. H. VANCE (CHIEF GENETICIST - METICULOUS, CLINICAL VOICE):
"Project Mirror, Log Entry Zero. Present in the vault: Dr. Vance and Director Sterling. 

We are standing before Containment Unit 4. Inside is Subject #01—the biological specimen recovered from the Route 73 crater site."

[SFX: Low glass resonance vibration, muffled organic thumping behind thick acrylic]

DIRECTOR STERLING (MILITARY OFFICER - HARSH, IMPATIENT):
"Doctor, skip the preamble. Is the cellular replication stable or not?"

DR. VANCE:
"It is more than stable, Director. It is... adaptive. When exposed to human DNA samples, Subject #01 does not merely copy external physical geometry. It assimilates memory structures, speech cadence, and neural reflex pathways."

DIRECTOR STERLING:
"So if one of these things gets onto the public highway system..."

DR. VANCE:
"It will blend in seamlessly. A perfect substitute. However, we discovered a crucial vulnerability during testing. The organism cannot withstand high-intensity ultraviolet radiation. Blacklight spectrum at 365 nanometers causes instant cellular lysis."

[SFX: Paper document turn]

DIRECTOR STERLING:
"And what about the automated test environment? The toll station?"

DR. VANCE:
"(Pauses) Station 73 is fully operational. We have deployed synthetic organic placeholder 'Alex' to man the booth."

DIRECTOR STERLING:
"Does the placeholder know what it is?"

DR. VANCE:
"No. We flashed its brainstem with fabricated background memories—a childhood in Oregon, a fake employment history, a salary contract. It genuinely believes it is a human employee working the night shift. It will inspect incoming vehicles and filter out specimens without ever suspecting that its own hands... are made from the exact same synthetic tissue."

[SFX: Sudden loud tape screech, pitch drop, audio distortion spike]

DR. VANCE (AUDIO DISTORTED / PITCH-SHIFTED):
"If Subject #01 breaches the gate... Alex will be liquidated along with the rest of the facility."

[SFX: Cassette tape ends abruptly with loud mechanical CLICK]`
      }
    ]
  },
  {
    id: 'climax_script',
    title: '4. Climax & Dying Glitch Dialogue',
    subtitle: 'The 05:00 AM Breach Event dialogue spoken as Mimic burns under UV Overload Lamp.',
    iconName: 'Zap',
    scripts: [
      {
        id: 'climax_breach',
        title: '05:00 AM Breach Event — UV Lamp Destruction Sequence',
        timestampOrSpeaker: '05:00 AM | Final Mimic Breach | Booth Window',
        context: 'Mimic breaches booth glass. Player activates UV Overload Lamp array.',
        transcript: `[SFX: 05:00 AM Alarm blaring, bulletproof glass cracking violently - CRACK! SHATTER! Monster screech reverberating through steel booth walls]

[MIMIC ENTITY - MULTIPLE HUMAN VOICES OVERLAPPING SIMULTANEOUSLY (SARAH, BOB, KOWALSKI, MILLER)]:
"ALEX! WE ARE INSIDE! WE ARE YOU! GIVE US THE GATE CODE!"

[PLAYER PRESSES RED UV OVERLOAD LAMP SWITCH]

[SFX: Loud electrical transformer surge hum - BZZZZZZT! 50,000 Watts of UV Violet light ignites with blinding arc flash!]

[MIMIC ENTITY - AGONIZED HIGH-FREQUENCY SCREAM, FLESH SIZZLING AND CAUTERIZING]

MIMIC ENTITY (VOICE DISTORTING & SLOWING DOWN TO DEEP PITCH):
"ARRRGHHH! THE LIGHT! IT BURNS... THE MEMORIES! THE FLESH... IT IS UNRAVELING!"

[SFX: Digital audio stuttering, voice fracturing into electronic wave glitches]

MIMIC ENTITY (GLITCHING VOICE - STUTTERING):
"You... think... you... are... human... A-A-Alex? 
Check... your... own... wrist... under... the... light... 
Look... at... your... skin... Alex... NO WATERMARK..."

[SFX: Organic mass melting sound, liquid bubbling on floor]

MIMIC ENTITY (DYING WHISPER - SYNTHESIZED COMPUTER TONE REPEATING OVERRIDE CODE):
"System... override... emergency... code... 
Seven... Three... Zero... Nine...
7... 3... 0... 9...
Seven... three... zero... nine..."

[SFX: Final loud spark pop, UV light hum fades, heavy silence except for morning mountain breeze at 06:00 AM]`
      }
    ]
  }
];
