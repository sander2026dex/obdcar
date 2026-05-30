export type DashTheme = string;

export interface ThemeDetails {
  id: DashTheme;
  name: string;
  creator: string;
  primaryColor: string;
  glowColor: string;
  bgColor: string;
  style: string;
  icon: string;
  layoutFamily?: 'classic_dual' | 'sports_single' | 'grid_dashboard' | 'split_map' | 'futuristic' | 'heavy_duty' | 'drifter_chrono' | 'vintage_classic' | 'f1_telemetry' | 'minimal_ev';
}

export type OBDProtocol =
  | 'OBD2_BLUETOOTH'
  | 'OBD2_USB'
  | 'ELM327'
  | 'CAN_BUS'
  | 'CAN_FD'
  | 'J1939'
  | 'ISO9141'
  | 'KWP2000'
  | 'J1850_PWM'
  | 'J1850_VPW'
  | 'UDS';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';

export interface SensorValues {
  rpm: number;
  speed: number;
  coolantTemp: number; // °C
  oilTemp: number; // °C
  oilPress: number; // bar
  boost: number; // bar
  afr: number; // Air Fuel Ratio (e.g. 14.7)
  battery: number; // Volts
  fuelCons: number; // L/100km or km/L
  fuelConsAvg: number;
  torque: number; // Nm
  power: number; // hp estimated
  gear: string; // P, R, N, D, 1, 2, 3, 4, 5, 6
  odometer: number; // km
  tripA: number; // km
  tripB: number; // km
  tireFL: number; // psi
  tireFR: number; // psi
  tireRL: number; // psi
  tireRR: number; // psi
  tireTempFL: number; // °C
  tireTempFR: number; // °C
  tireTempRL: number; // °C
  tireTempRR: number; // °C
  intakeTemp: number; // °C
  pitch: number; // roll/incline pitch degrees
  roll: number; // roll tilt degrees
  gForceX: number; // lateral
  gForceY: number; // longitudinal
  airTemp: number; // ambient temp
  gForcePeak?: number; // peak gforce
}

export interface DtcFault {
  code: string;
  title: string;
  system: 'Motor' | 'ABS' | 'Airbag' | 'Transmissão' | 'BCM' | 'TCM' | 'ECU';
  description: string;
  severity: 'Crítica' | 'Média' | 'Baixa';
  causes: string[];
  solutions: string[];
}

export interface TripRecord {
  id: string;
  date: string;
  totalKm: number;
  durationMinutes: number;
  avgSpeed: number;
  fuelAverage: number;
  maxRpm: number;
  gForcePeak: number;
}

export interface CustomWidget {
  id: string;
  name: string;
  sensorId: keyof SensorValues;
  x: number; // percentage coordinate
  y: number; // percentage coordinate
  w: number; // width factor
  h: number; // height factor
  color: string;
  type: 'radial' | 'bar' | 'digital';
}
