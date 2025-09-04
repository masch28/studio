
export type GaugeStatus = 'OK' | 'Due Soon' | 'Overdue';

export const GAUGE_TYPES = ['Caliper', 'Micrometer', 'Pressure Gauge', 'Torque Wrench', 'Height Gauge', 'Depth Gauge', 'Temperatur Gauge'] as const;
export type GaugeType = (typeof GAUGE_TYPES)[number];

export type CalibrationRecord = {
  id: string;
  gaugeId: string;
  date: string; // ISO string
  technician: string;
  notes: string;
  asFound: number;
  asLeft: number;
  isOOT: boolean; // Out Of Tolerance
};

export type Gauge = {
  id: string;
  name: string;
  serialNumber: string;
  itemNumber: string;
  supplier: string;
  type: GaugeType;
  location: string;
  responsible: string;
  calibrationFrequency: number; // in days
  lastCalibrationDate: string; // ISO string
  nextCalibrationDate: string; // ISO string
  status: GaugeStatus;
  calibrationHistory: CalibrationRecord[];
  notificationsSent: number;
};

export type GaugeFormData = Omit<Gauge, 'id' | 'nextCalibrationDate' | 'status' | 'calibrationHistory' | 'notificationsSent'>;


