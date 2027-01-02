export enum GameState {
  MainMenu = 'MainMenu',
  NormalShift = 'NormalShift',
  InspectionMode = 'InspectionMode',
  PowerOutage = 'PowerOutage',
  BreachEvent = 'BreachEvent',
  GameWon = 'GameWon',
  GameOver = 'GameOver'
}

export enum GameMode {
  QuickDemo = 'QuickDemo',
  FullCampaign = 'FullCampaign'
}

export enum AnomalyType {
  None = 'None',
  LicensePlateMismatch = 'LicensePlateMismatch',
  ExpiredID = 'ExpiredID',
  FacialDistortion = 'FacialDistortion',
  UnnaturalThermalSignature = 'UnnaturalThermalSignature',
  AudioFrequencyDistortion = 'AudioFrequencyDistortion',
  MimicIdentityMismatch = 'MimicIdentityMismatch',
  MirrorReflectionDiscrepancy = 'MirrorReflectionDiscrepancy',
  UVWatermarkCorrupted = 'UVWatermarkCorrupted'
}

export enum AnomalySeverity {
  Low = 'Low',
  Medium = 'Medium',
  High = 'High',
  Extreme = 'Extreme'
}

export interface DriverDocument {
  idNumber: string;
  driverName: string;
  issueDate: string;
  expiryDate: string;
  vehiclePlate: string;
  actualPlateOnCar: string;
  entryPermitCode: string;
  photoUrl: string;
  thermalTemp: number; // Normal is ~36.5 - 37.2 C. Mimics might be 12 C or 45 C
  audioPitch: number; // Hz, normal voice ~120 - 200 Hz
  hasReflection: boolean;
  uvWatermarkValid: boolean;
  uvSealCode: string;
}

export interface Vehicle {
  id: string;
  model: string;
  color: string;
  licensePlate: string;
  isMimic: boolean;
  anomalyType: AnomalyType;
  anomalySeverity: AnomalySeverity;
  anomalyDescription: string;
  document: DriverDocument;
}

export interface GameStats {
  totalInspected: number;
  correctApprovals: number;
  correctRejections: number;
  falseApprovals: number; // Let mimic in
  falseRejections: number; // Turned innocent human away
  breachesSurvived: number;
  hasFoundTape0: boolean;
}

export interface CSharpCodeFile {
  id: string;
  filename: string;
  category: 'Core Managers' | 'Systems' | 'UI Systems' | 'Data Models' | 'Environment';
  description: string;
  code: string;
}

export interface GameEventLog {
  id: string;
  timestamp: string;
  gameTime: string;
  eventName: string;
  details: string;
  type: 'state' | 'time' | 'anomaly' | 'power' | 'breach' | 'secret';
}
