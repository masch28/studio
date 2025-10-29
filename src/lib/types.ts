

export type GaugeStatus = 'OK' | 'Due Soon' | 'Overdue' | 'Blocked' | 'In Service';

export type GaugeTypeObject = {
  id: string;
  name: string;
}
export type GaugeType = string;

export const CALIBRATION_TYPES = ['Internal', 'External'] as const;
export type CalibrationType = (typeof CALIBRATION_TYPES)[number];

export const FREQUENCY_OPTIONS = {
  Daily: 1,
  Weekly: 7,
  Monthly: 30,
  Quarterly: 90,
  'Semi-annually': 180,
  Annually: 365,
  '2-annually': 730,
  '5-annually': 1825,
  '10-annually': 3650,
} as const;

export type FrequencyOption = keyof typeof FREQUENCY_OPTIONS;

export const GAUGE_FREQUENCIES = Object.keys(FREQUENCY_OPTIONS) as FrequencyOption[];

export const USER_ROLES = ['Admin', 'User', 'Contact', 'Customer'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const CORPORATION_STATUSES = ['Active', 'Inactive', 'Pending'] as const;
export type CorporationStatus = (typeof CORPORATION_STATUSES)[number];

export const CERTIFICATE_RELEVANCE = ['High', 'Medium', 'Low'] as const;
export type CertificateRelevance = (typeof CERTIFICATE_RELEVANCE)[number];

export type ServiceProviderTypeObject = {
    id: string;
    name: string;
}

export type InspectionMethodObject = {
  id: string;
  name: string;
}

export const PERMISSIONS = [
    'canCreateEditGauges',
    'canDeleteGauges',
    'canBlockGauges',
    'canAddCalibrationRecords',
    'canManagePeople',
    'canManageServiceProviders',
    'canAccessSettings',
    'canManageContracts',
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export type RolePermissions = {
  [key in UserRole]?: Permission[];
};

export const AUDIT_CATEGORIES = ['Sonderprüfung', 'Internal Lab', 'External Lab', 'Production-accompanying'] as const;
export type AuditCategory = (typeof AUDIT_CATEGORIES)[number];

export const AUDIT_STATUSES = ['Planned', 'In Progress', 'Completed', 'Overdue'] as const;
export type AuditStatus = (typeof AUDIT_STATUSES)[number];

export const DEPARTMENTS = ['Druck', 'Konfektion', 'Labor', 'Wareneingang'] as const;
export type Department = (typeof DEPARTMENTS)[number];

export const TEST_PLAN_INTERVALS = ['daily', 'weekly', 'monthly', 'quarterly', 'annually', 'on-demand'] as const;
export type TestPlanInterval = (typeof TEST_PLAN_INTERVALS)[number];

export const TEST_PLAN_STATUSES = ['Draft', 'Active', 'Archived'] as const;
export type TestPlanStatus = (typeof TEST_PLAN_STATUSES)[number];

export type LicenseTier = 'Inactive' | 'Basic' | 'Pro' | 'Expired';

export type License = {
  key: string;
  tier: LicenseTier;
  activatedAt?: string; // ISO string
};

export type CertifyingBody = {
  id: string;
  name: string;
};

export type SupplierCertificate = {
  id: string;
  type: string;
  number: string;
  issueDate: string; // ISO String
  expiryDate: string; // ISO String
  certifyingBody: string;
  documentUrl: string;
  reminderSentAt?: string | null;
  version: number;
  status: 'active' | 'inactive';
  replacedAt?: string | null; // ISO string
  replacedBy?: string | null;
};

export type SupplierCertificateFormData = Omit<SupplierCertificate, 'id' | 'version' | 'status' | 'replacedAt' | 'replacedBy'> & { id?: string };


export type SupplierEvaluation = {
  id: string;
  corporationId: string;
  date: string; // ISO String
  evaluationYear: number;
  salesVolume?: number | null;
  evaluatorId: string;
  evaluator?: Person;
  notes?: string;
  scores: {
    quality: number;
    delivery: number;
    price: number;
    service: number;
    sustainability: number | null;
    foodSafety: number | null;
  };
  evaluationScore: number;
  certificateScore: number;
  manualCertificateScore?: number | null;
  overallScore: number;
};

export type SupplierEvaluationFormData = Omit<SupplierEvaluation, 'id' | 'evaluator' | 'overallScore' | 'corporationId' | 'date' | 'evaluationScore' | 'certificateScore'> & {
    evaluatorId: string;
    salesVolume?: number | null;
    manualCertificateScore?: number | null;
};

export type SupplierRating = 'A' | 'B' | 'C' | 'N/A';

export type CertificateTypeObject = {
  id: string;
  name: string;
  description: string;
};

export type CertificateTypeFormData = Omit<CertificateTypeObject, 'id'>;


export type TestPlan = {
    id: string;
    planId: string;
    name: string;
    version: string;
    status: TestPlanStatus;
    testObject: string;
    description?: string;
    interval: TestPlanInterval;
    methods: string;
    acceptanceCriteria: string;
    ootActions: string; // Out-Of-Tolerance Actions
    requiredGaugeTypes: GaugeType[];
    responsibleId: string;
    responsible?: Person;
    referencedDocuments?: string;
    documentationRequirements?: string;
};

export type Audit = {
  id: string;
  auditId: string;
  gaugeId?: string;
  gauge?: Gauge;
  category: AuditCategory;
  department?: Department;
  product?: string;
  customerId?: string;
  customer?: Corporation;
  dueDate?: string | null; // ISO String
  interval?: string;
  status: AuditStatus;
  result?: 'Compliant' | 'Non-compliant';
  notes?: string;
  reportUrl?: string;
  responsibleId: string;
  responsible?: Person;
  serviceProviderId?: string;
  serviceProvider?: Corporation;
  createdAt: string; // ISO String
  testPlanId?: string;
  testPlan?: TestPlan;
};

export type CalibrationRecord = {
  id: string;
  gaugeId?: string; // Is optional because it's not stored in the subcollection doc
  date: string; // ISO string
  technician: string;
  notes?: string;
  asFound: number | null;
  asLeft: number | null;
  isOOT: boolean | null; // Out Of Tolerance
  type: 'Internal' | 'External';
  certificateUrl?: string | null;
  calibrationMethod?: string;
};

export type ServiceHistoryEntry = {
    id: string;
    timestamp: string; // ISO string
    user: string;
    action: string;
    details?: string;
}

export type CorporationHistoryEntry = {
    id: string;
    timestamp: string; // ISO string
    user: string;
    action: string;
};


export type Document = {
  url: string;
  name: string;
  uploadedAt: string; // ISO String
  uploadedBy: string;
};


export type ServiceContract = {
  id: string;
  contractId: string;
  serviceProviderId: string;
  serviceProvider: Corporation;
  startDate: string; // ISO string
  endDate?: string | null; // ISO string
  autoRenews: boolean;
  cost: number;
  notes?: string;
  gaugeIds: string[];
  gauges?: Pick<Gauge, 'id' | 'name' | 'itemNumber'>[];
  history?: ContractHistoryEntry[];
  documents?: Document[];
};

export type Material = {
  id: string;
  name: string;
  thickness: number;
  isActive: boolean;
};

export type LabelFormat = {
  id: string;
  name: string;
  length: number;
  height: number;
  isActive: boolean;
};


export type Gauge = {
  id:string;
  name: string;
  serialNumber: string;
  itemNumber: string;
  supplier: string;
  type: GaugeType;
  location: string;
  responsible: Person;
  calibrationFrequency: FrequencyOption; 
  lastCalibrationDate: string; // ISO string
  nextCalibrationDate: string; // ISO string
  status: GaugeStatus;
  isBlocked: boolean;
  blockReason?: string;
  blockedDate?: string;
  calibrationHistory: CalibrationRecord[];
  notificationsSent: number;
  imageUrl?: string;
  calibrationType: CalibrationType;
  calibratingCorporation?: Corporation;
  calibrationMethod?: string;
  approvedMeasurements?: string;
  transportRegulations?: string;
  preferredCarrierId?: string;
  preferredCarrier?: Corporation;
  releaseStatus?: string;
  purchaseDate?: string; // ISO string
  acquisitionCost?: number;
  
  // Service fields
  serviceProviderId?: string;
  serviceProvider?: Corporation;
  sentForServiceDate?: string;
  expectedReturnDate?: string;
  replacementGaugeId?: string; // This can be a gauge ID or a special string
  replacementGauge?: Pick<Gauge, 'id' | 'name' | 'itemNumber'>;
  serviceNotes?: string;
  trackingNumber?: string;
  serviceHistory?: ServiceHistoryEntry[];

  // Link to a contract
  serviceContractId?: string,
  serviceContract?: ServiceContract;
};

export const PLANT_INSPECTION_TYPES = ['FF', 'ZÜS'] as const;
export type PlantInspectionType = (typeof PLANT_INSPECTION_TYPES)[number];

export type PressureVesselInspection = {
    type: 'Innere Prüfung' | 'Äußere Prüfung' | 'Festigkeitsprüfung';
    lastDate?: string | null;
    interval: FrequencyOption;
};

export type PlantSystem = {
    id: string;
    internalId: string;
    name: string;
    type: string;
    location: string;
    manufacturer: string;
    operator: string;
    manufacturerId?: string;
    constructionYear?: number;
    commissioningDate?: string | null; // ISO
    lastInspectionDate: string; // ISO
    lastInspectionResult?: string;
    nextInspectionDate: string; // ISO
    inspectionInterval: FrequencyOption;
    inspectionType: PlantInspectionType;
    inspectionMethod?: string;
    inspectionDocumentUrl?: string;
    systemDocuments?: Document[];
    status: GaugeStatus;
    notificationsSent: number;
    notes?: string;
    imageUrl?: string;
    responsibleId?: string;
    responsible?: Person;
    inspectorId?: string;
    inspector?: Corporation;
    inspectionHistory: any[];
    isBlocked: boolean;
    blockReason?: string;
    blockedDate?: string;
    pressureVesselInspections?: {
        internal?: Partial<Omit<PressureVesselInspection, 'type'>>;
        external?: Partial<Omit<PressureVesselInspection, 'type'>> & { inspectorId?: string; inspector?: Corporation; };
        strength?: Partial<Omit<PressureVesselInspection, 'type'>>;
    }
}

export type PlantSystemFormData = Omit<PlantSystem, 'id' | 'status' | 'nextInspectionDate' | 'inspectionHistory' | 'responsible' | 'inspector' | 'commissioningDate' | 'lastInspectionDate' | 'notificationsSent' | 'isBlocked' | 'blockReason' | 'blockedDate'> & {
    commissioningDate?: Date | null;
    lastInspectionDate: Date;
    pressureVesselInspections?: {
        internal?: { lastDate?: Date | null; interval?: FrequencyOption; };
        external?: { lastDate?: Date | null; interval?: FrequencyOption; inspectorId?: string; };
        strength?: { lastDate?: Date | null; interval?: FrequencyOption; };
    }
    manualNextInspectionDate?: Date | null;
};


export type CompanyInfo = {
  name: string;
  address: string;
  city: string;
  logoUrl?: string;
  defaultGaugeImageUrl?: string;
  printFooterArea1?: string;
  printFooterArea2?: string;
  printFooterArea3?: string;
  printFooterArea4?: string;
};

export type GaugeFormData = Omit<Gauge, 'id' | 'nextCalibrationDate' | 'status' | 'calibrationHistory' | 'notificationsSent' | 'isBlocked' | 'blockReason' | 'blockedDate' | 'responsible' | 'calibratingCorporation' | 'serviceProvider' | 'replacementGaugeId' | 'replacementGauge' | 'sentForServiceDate' | 'expectedReturnDate' | 'serviceNotes' | 'serviceContract' | 'audits' | 'preferredCarrier' | 'serviceHistory' | 'trackingNumber'> & { responsibleId: string; calibratingCorporationId?: string | null; serviceContractId?: string | null; acquisitionCost?: number | null; purchaseDate?: Date | null; preferredCarrierId?: string | null; };

export type AuditFormData = Omit<Audit, 'id' | 'gauge' | 'status' | 'responsible' | 'serviceProvider' | 'createdAt' | 'dueDate' | 'testPlan' | 'customer'> & { dueDate?: Date | null };

export type TestPlanFormData = Omit<TestPlan, 'id' | 'responsible'>;

export type ServiceFormData = {
  serviceProviderId: string;
  sentForServiceDate: Date;
  expectedReturnDate?: Date;
  replacementGaugeId?: string;
  serviceNotes?: string;
  sendEmailNotification?: boolean;
}

export type PersonFormData = Omit<Person, 'id' | 'password'> & {
  password?: string;
};


export type ServiceContractFormData = Omit<ServiceContract, 'id' | 'gauges' | 'serviceProvider' | 'startDate' | 'endDate' | 'history'> & {
    startDate: Date;
    endDate?: Date | null;
};

export type CorporationFormData = Omit<Corporation, 'id'| 'evaluations' | 'latestScore' | 'evaluationStatusForCurrentYear' | 'rating' | 'internalContact' | 'certificates' | 'history'> & {
    certificates?: SupplierCertificateFormData[];
    isExcludedFromEvaluation?: boolean;
};

export type MaterialFormData = Omit<Material, 'id' | 'isActive'> & {
    thickness: number | undefined;
};

export type LabelFormatFormData = Omit<LabelFormat, 'id' | 'isActive'>;

export type Person = {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  password?: string;
};

export type Corporation = {
    id: string;
    name: string;
    vendorNumber?: string;
    contactPerson?: string;
    email?: string;
    website?: string;
    phone?: string;
    address: string;
    city: string;
    zip: string;
    country: string;
    status: CorporationStatus;
    type: string;
    notes?: string;
    isExcludedFromEvaluation?: boolean;
    standardInsuranceAmount?: number;
    internalContactId?: string;
    internalContact?: Person;
    accreditationUrl?: string;
    // Supplier Evaluation fields
    evaluations?: SupplierEvaluation[];
    latestScore: number;
    evaluationStatusForCurrentYear: 'Evaluated' | 'Pending';
    rating: SupplierRating;
    // Certificates
    certificates?: SupplierCertificate[];
    certificateRelevance?: CertificateRelevance;
    history?: CorporationHistoryEntry[];
};

export type LogEntry = {
    id: string;
    timestamp: string; // ISO string
    user: string;
    action: string;
    details: string;
};

export type PasswordResetToken = {
    userId: string;
    token: string;
    expires: string; // ISO string
};


// --- QM Begehungen (Inspections) ---
export interface Begehung {
  id: string;
  title: string;
  date: string; // ISO date string
  inspectorId: string;
  inspector: Person;
  inspectorName: string;
  participants: string[];
  createdAt: any; // Firestore ServerTimestamp
  updatedAt: any; // Firestore ServerTimestamp
  punkte?: Punkt[];
}

export interface Punkt {
  id: string;
  begehungId: string;
  description: string;
  bemerkung?: string;
  status: 'OK' | 'Nicht OK';
  photoUrls?: string[];
  createdAt: any;
  updatedAt: any;
  massnahmen?: Massnahme[];
}

export interface Massnahme {
  id: string;
  punktId: string;
  begehungId: string;
  description: string;
  responsiblePerson: string;
  dueDate: string; // ISO date string
  status: 'Offen' | 'In Bearbeitung' | 'Erledigt';
  createdAt: any;
  updatedAt: any;
}

export type BegehungFormData = Omit<Begehung, 'id' | 'inspector' | 'createdAt' | 'updatedAt' | 'punkte'> & {
  participants: string;
  punkte: Array<Omit<Punkt, 'id' | 'begehungId' | 'createdAt' | 'updatedAt' | 'massnahmen'>>;
};

    