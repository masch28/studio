

'use server';
// @ts-nocheck

import { add as dateAdd, differenceInDays, isBefore, getYear, format } from 'date-fns';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs/promises';
import path from 'path';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

import type {
  Gauge,
  GaugeStatus,
  CalibrationRecord,
  Person,
  Corporation,
  GaugeFormData,
  FrequencyOption,
  CalibrationRecordFormData,
  CorporationFormData,
  PersonFormData,
  UserRole,
  Permission,
  RolePermissions,
  LogEntry,
  ServiceFormData,
  ServiceContract,
  CompanyInfo,
  ServiceContractFormData,
  Audit,
  AuditFormData,
  AuditStatus,
  TestPlan,
  TestPlanFormData,
  GaugeTypeObject,
  ContractHistoryEntry,
  PasswordResetToken,
  ServiceHistoryEntry,
  License,
  LicenseTier,
  Material,
  MaterialFormData,
  LabelFormat,
  LabelFormatFormData,
  ServiceProviderTypeObject,
  SupplierEvaluation,
  SupplierEvaluationFormData,
  SupplierRating,
  CertificateTypeObject,
  CertificateTypeFormData,
  SupplierCertificateFormData,
  CertifyingBody,
  CertificateRelevance,
  SupplierCertificate,
  PlantSystem,
  PlantSystemFormData,
  InspectionMethodObject,
  PressureVesselInspection,
  Begehung,
  BegehungFormData,
  Punkt,
  Massnahme,
} from './types';
import { PERMISSIONS, FREQUENCY_OPTIONS } from './types';
import { calculateCertificateScore } from './utils';

// --- MOCK DATA STORE ---

const dataPath = path.join(process.cwd(), 'seed-data');

let allGauges = {};
let allPeople = {};
let allCorporations = {};
let allGaugeHistory = {};
let allServiceHistory = {};
let allServiceContracts = {};
let allContractHistory = {};
let allAudits = {};
let allTestPlans = {};
let allSystems = {};
let allBegehungen = {};
let allGaugeTypes: GaugeTypeObject[] = [];
let allPasswordResetTokens: PasswordResetToken[] = [];
let allServiceProviderTypes: ServiceProviderTypeObject[] = [];
let allCertificateTypes: CertificateTypeObject[] = [];
let allCertifyingBodies: CertifyingBody[] = [];
let allSupplierEvaluations = {};
let allInspectionMethods: InspectionMethodObject[] = [];
let companyInfo: CompanyInfo;
let license: License;
let rolePermissions: RolePermissions;
let activityLogs: LogEntry[] = [];

async function readData<T>(filename: string): Promise<T> {
  try {
    const content = await fs.readFile(path.join(dataPath, filename), 'utf-8');
    return JSON.parse(content);
  } catch (error) {
    // If file doesn't exist, return empty object/array
    if (error.code === 'ENOENT') {
      if (filename === 'license.json') {
          return { key: '', tier: 'Inactive' } as T;
      }
      return filename.endsWith('s.json') || filename.includes('.json') ? {} : [];
    }
    console.error(`Error reading ${filename}:`, error);
    return filename.endsWith('s.json') || filename.includes('.json') ? {} : [];
  }
}

export async function readDataFile(fileName: string) {
    return readData(fileName);
}

async function writeData(filename: string, data: any): Promise<void> {
  try {
    await fs.writeFile(path.join(dataPath, filename), JSON.stringify(data, null, 2), 'utf-8');
  } catch (error) {
    console.error(`Error writing to ${filename}:`, error);
  }
}

export async function writeDataFile(fileName: string, data: any): Promise<void> {
    const allowedFiles = [
        "gauges.json", "people.json", "corporations.json", "serviceContracts.json",
        "audits.json", "test-plans.json", "gauge-types.json", "company-info.json",
        "gauge-history.json", "service-history.json", "contract-history.json", "supplier-evaluations.json",
        "certifying-bodies.json", "certificate-types.json", "materials.json", "label-formats.json",
        "service-provider-types.json", "systems.json", "inspection-methods.json", "begehungen.json"
    ];
    if (!allowedFiles.includes(fileName)) {
        throw new Error(`Invalid file name for import: ${fileName}`);
    }
    await writeData(fileName, data);
    await initData(); // Re-initialize data in memory after writing
}


async function initData() {
    allGauges = await readData('gauges.json');
    allPeople = await readData('people.json');
    allCorporations = await readData('corporations.json');
    allGaugeHistory = await readData('gauge-history.json');
    allServiceHistory = await readData('service-history.json');
    allServiceContracts = await readData('serviceContracts.json');
    allContractHistory = await readData('contract-history.json');
    allAudits = await readData('audits.json');
    allTestPlans = await readData('test-plans.json');
    allSystems = await readData('systems.json');
    allBegehungen = await readData('begehungen.json');
    allGaugeTypes = await readData('gauge-types.json');
    allServiceProviderTypes = await readData('service-provider-types.json');
    allCertificateTypes = await readData('certificate-types.json');
    allCertifyingBodies = await readData('certifying-bodies.json');
    allSupplierEvaluations = await readData('supplier-evaluations.json');
    allInspectionMethods = await readData('inspection-methods.json');
    companyInfo = await readData('company-info.json');
    license = await readData('license.json');
    allPasswordResetTokens = await readData('password-reset-tokens.json');
    // These are still in-memory as they are not user-modifiable in the same way
    rolePermissions = {
        'Admin': [...PERMISSIONS],
        'User': ['canCreateEditGauges', 'canAddCalibrationRecords'],
        'Contact': [],
        'Customer': [],
    };
    activityLogs = []; // logs are ephemeral for this local setup
}

const createLogEntry = async (data: Omit<LogEntry, 'id' | 'timestamp'>) => {
    const newLog: LogEntry = {
        id: `log-${activityLogs.length + 1}`,
        timestamp: new Date().toISOString(),
        ...data,
    };
    activityLogs.push(newLog);
}

const createServiceHistoryEntry = async (gaugeId: string, data: Omit<ServiceHistoryEntry, 'id' | 'timestamp'>) => {
    if (!allServiceHistory[gaugeId]) {
        allServiceHistory[gaugeId] = {};
    }
    const newId = `sh-${uuidv4()}`;
    const newEntry: ServiceHistoryEntry = {
        id: newId,
        timestamp: new Date().toISOString(),
        ...data,
    };
    allServiceHistory[gaugeId][newId] = newEntry;
    await writeData('service-history.json', allServiceHistory);
};

const createContractHistoryEntry = async (contractId: string, data: Omit<ContractHistoryEntry, 'id' | 'timestamp'>) => {
    if (!allContractHistory[contractId]) {
        allContractHistory[contractId] = {};
    }
    const newId = `ch-${uuidv4()}`;
    const newEntry: ContractHistoryEntry = {
        id: newId,
        timestamp: new Date().toISOString(),
        ...data,
    };
    allContractHistory[contractId][newId] = newEntry;
    await writeData('contract-history.json', allContractHistory);
};

const createCorporationHistoryEntry = async (corporationId: string, data: Omit<CorporationHistoryEntry, 'id' | 'timestamp'>) => {
    if (!allCorporations[corporationId]) return;

    if (!allCorporations[corporationId].history) {
        allCorporations[corporationId].history = [];
    }

    const newEntry = {
        id: `corp-hist-${uuidv4()}`,
        timestamp: new Date().toISOString(),
        ...data,
    };
    allCorporations[corporationId].history.push(newEntry);
    // No need to write to a separate file, it's part of the corporation object now.
    await writeData('corporations.json', allCorporations);
}

// --- HELPER FUNCTIONS ---
const getGaugeStatus = (gauge: Omit<Gauge, 'status'>): GaugeStatus => {
  if (gauge.isBlocked) return 'Blocked';
  if (gauge.serviceProviderId) return 'In Service';
  
  const nextCalibrationDate = new Date(gauge.nextCalibrationDate);
  const today = new Date();
  today.setHours(0,0,0,0);
  
  const daysUntilDue = differenceInDays(nextCalibrationDate, today);

  if (daysUntilDue < 0) return 'Overdue';
  if (daysUntilDue <= 30) return 'Due Soon';
  return 'OK';
};

const getSystemStatus = (system: Omit<PlantSystem, 'status'>): GaugeStatus => {
  if (system.isBlocked) return 'Blocked';
  const nextInspectionDate = new Date(system.nextInspectionDate);
  const today = new Date();
  today.setHours(0,0,0,0);
  
  const daysUntilDue = differenceInDays(nextInspectionDate, today);

  if (daysUntilDue < 0) return 'Overdue';
  if (daysUntilDue <= 30) return 'Due Soon';
  return 'OK';
};


const getAuditStatus = (audit: Audit): AuditStatus => {
    if (audit.status === 'Completed') return 'Completed';
    if (audit.dueDate && isBefore(new Date(audit.dueDate), new Date())) return 'Overdue';
    return audit.status;
}

const getSupplierRating = (score: number): SupplierRating => {
    if (score === 0) return 'N/A';
    if (score >= 8) return 'A';
    if (score >= 5) return 'B';
    return 'C';
}

const enrichSystem = (systemId: string, systemData: any): PlantSystem => {
    let mainNextInspectionDate = new Date();
    
    if (systemData.type === 'Druckbehälter' && systemData.pressureVesselInspections) {
        const pvi = systemData.pressureVesselInspections;
        if(pvi.external?.inspectorId) pvi.external.inspector = allCorporations[pvi.external.inspectorId] ? enrichCorporation(pvi.external.inspectorId, allCorporations[pvi.external.inspectorId]) : null;
        
        const nextDates = [];
        if (pvi.internal?.lastDate && pvi.internal?.interval) {
            nextDates.push(dateAdd(new Date(pvi.internal.lastDate), { days: FREQUENCY_OPTIONS[pvi.internal.interval] }));
        }
        if (pvi.external?.lastDate && pvi.external?.interval) {
            nextDates.push(dateAdd(new Date(pvi.external.lastDate), { days: FREQUENCY_OPTIONS[pvi.external.interval] }));
        }
        if (pvi.strength?.lastDate && pvi.strength?.interval) {
            nextDates.push(dateAdd(new Date(pvi.strength.lastDate), { days: FREQUENCY_OPTIONS[pvi.strength.interval] }));
        }
        
        if (nextDates.length > 0) {
            mainNextInspectionDate = nextDates.reduce((earliest, current) => isBefore(current, earliest) ? current : earliest, nextDates[0]);
        }
    } else {
        const frequencyInDays = FREQUENCY_OPTIONS[systemData.inspectionInterval as FrequencyOption] || 365;
        mainNextInspectionDate = systemData.lastInspectionDate ? dateAdd(new Date(systemData.lastInspectionDate), { days: frequencyInDays }) : null;
    }


    const enriched: any = {
        ...systemData,
        id: systemId,
        nextInspectionDate: mainNextInspectionDate?.toISOString(),
        responsible: allPeople[systemData.responsibleId] ? { id: systemData.responsibleId, ...allPeople[systemData.responsibleId] } : null,
        inspector: allCorporations[systemData.inspectorId] ? enrichCorporation(systemData.inspectorId, allCorporations[systemData.inspectorId]) : null,
        inspectionHistory: [], // Placeholder for now
    };
    
    enriched.status = getSystemStatus(enriched);

    return enriched;
};


const enrichAudit = (auditId: string, auditData: any): Audit => {
    const enriched: any = {
        ...auditData,
        id: auditId,
        gauge: allGauges[auditData.gaugeId] ? { id: auditData.gaugeId, ...allGauges[auditData.gaugeId] } : null,
        responsible: allPeople[auditData.responsibleId] ? { id: auditData.responsibleId, ...allPeople[auditData.responsibleId] } : null,
        serviceProvider: allCorporations[auditData.serviceProviderId] ? { id: auditData.serviceProviderId, ...allCorporations[auditData.serviceProviderId] } : null,
        testPlan: allTestPlans[auditData.testPlanId] ? { id: auditData.testPlanId, ...allTestPlans[auditData.testPlanId] } : null,
        customer: allCorporations[auditData.customerId] ? { id: auditData.customerId, ...allCorporations[auditData.customerId] } : null,
    };
    enriched.status = getAuditStatus(enriched);
    return enriched;
}

const enrichCorporation = (corpId: string, corpData: any): Corporation => {
    const evaluations = Object.values(allSupplierEvaluations[corpId] || {}).map(e => enrichEvaluation(corpId, e.id, e));
    // Sort by year descending, then by date descending to get the absolute latest
    evaluations.sort((a, b) => b.evaluationYear - a.evaluationYear || new Date(b.date).getTime() - new Date(a.date).getTime());

    const latestEvaluationForRating = evaluations.length > 0 ? evaluations[0] : null;

    // For the overall rating, we need a real-time certificate score
    const realTimeCertScore = calculateCertificateScore(corpData.certificateRelevance, corpData.certificates || []);
    const ratingScore = latestEvaluationForRating ? (latestEvaluationForRating.evaluationScore * 0.9) + (realTimeCertScore * 0.1) : 0;
    
    const evaluationYear = getYear(new Date()) - 1;
    const hasEvaluationForLastYear = evaluations.some(e => e.evaluationYear === evaluationYear);

    return {
        ...corpData,
        id: corpId,
        internalContact: allPeople[corpData.internalContactId] ? { id: corpData.internalContactId, ...allPeople[corpData.internalContactId] } : null,
        evaluations: evaluations,
        latestScore: ratingScore,
        evaluationStatusForCurrentYear: hasEvaluationForLastYear ? 'Evaluated' : 'Pending',
        rating: getSupplierRating(ratingScore),
        history: corpData.history || [],
    };
}

const enrichGauge = (gaugeId: string, gaugeData: any): Gauge => {
    const frequencyInDays = FREQUENCY_OPTIONS[gaugeData.calibrationFrequency as FrequencyOption];
    const lastCalibrationDate = new Date(gaugeData.lastCalibrationDate);
    const nextCalibrationDate = dateAdd(lastCalibrationDate, { days: frequencyInDays });

    const calibrationHistory = Object.entries(allGaugeHistory[gaugeId] || {}).map(([id, record]: [string, any]) => ({
        id,
        ...record,
    })).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    const serviceHistory = Object.values(allServiceHistory[gaugeId] || {}) as ServiceHistoryEntry[];
    serviceHistory.sort((a, b) => isBefore(new Date(a.timestamp), new Date(b.timestamp)) ? 1 : -1);
    
    let enriched: any = {
        ...gaugeData,
        id: gaugeId,
        imageUrl: gaugeData.imageUrl || companyInfo?.defaultGaugeImageUrl || null,
        nextCalibrationDate: nextCalibrationDate.toISOString(),
        responsible: allPeople[gaugeData.responsibleId] ? { id: gaugeData.responsibleId, ...allPeople[gaugeData.responsibleId] } : null,
        calibratingCorporation: allCorporations[gaugeData.calibratingCorporationId] ? enrichCorporation(gaugeData.calibratingCorporationId, allCorporations[gaugeData.calibratingCorporationId]) : null,
        preferredCarrier: allCorporations[gaugeData.preferredCarrierId] ? enrichCorporation(gaugeData.preferredCarrierId, allCorporations[gaugeData.preferredCarrierId]) : null,
        calibrationHistory: calibrationHistory,
        serviceHistory: serviceHistory,
        serviceProvider: allCorporations[gaugeData.serviceProviderId] ? enrichCorporation(gaugeData.serviceProviderId, allCorporations[gaugeData.serviceProviderId]) : null,
    };

    if (enriched.serviceContractId) {
        const contract = allServiceContracts[enriched.serviceContractId];
        if (contract) {
             enriched.serviceContract = enrichServiceContract(enriched.serviceContractId, contract);
        }
    }
    
    if (enriched.replacementGaugeId && enriched.replacementGaugeId !== 'provider-replacement') {
        const replacementGaugeData = allGauges[enriched.replacementGaugeId];
        if (replacementGaugeData) {
            enriched.replacementGauge = {id: enriched.replacementGaugeId, ...replacementGaugeData};
        }
    }
    
    const status = getGaugeStatus(enriched);

    return { ...enriched, status };
}

const enrichTestPlan = (testPlanId: string, testPlanData: any): TestPlan => {
    return {
        ...testPlanData,
        id: testPlanId,
        responsible: allPeople[testPlanData.responsibleId] ? { id: testPlanData.responsibleId, ...allPeople[testPlanData.responsibleId] } : null,
    };
}

const enrichServiceContract = (contractId: string, contractData: any): ServiceContract => {
    const history = Object.values(allContractHistory[contractId] || {}) as ContractHistoryEntry[];
    history.sort((a, b) => isBefore(new Date(a.timestamp), new Date(b.timestamp)) ? 1 : -1);

    return {
        ...contractData,
        id: contractId,
        serviceProvider: allCorporations[contractData.serviceProviderId] ? enrichCorporation(contractData.serviceProviderId, allCorporations[contractData.serviceProviderId]) : null,
        gauges: (contractData.gaugeIds || []).map(gid => ({id: gid, ...allGauges[gid]})),
        history: history,
    }
}

const enrichEvaluation = (corpId: string, evalId: string, evalData: any): SupplierEvaluation => {
    // The scores are now stored directly in the evaluation data, so we use them.
    const evaluationScore = evalData.evaluationScore || calculateEvaluationScore(evalData.scores);
    const certificateScore = evalData.manualCertificateScore ?? evalData.certificateScore ?? 0;
    
    const finalScore = (evaluationScore * 0.9) + (certificateScore * 0.1);

    return {
        ...evalData,
        id: evalId,
        evaluator: allPeople[evalData.evaluatorId] ? { id: evalData.evaluatorId, ...allPeople[evalData.evaluatorId] } : null,
        evaluationScore,
        certificateScore,
        overallScore: parseFloat(finalScore.toFixed(2)),
    };
};


const calculateEvaluationScore = (scores: SupplierEvaluation['scores']) => {
    const criteria = [
      { key: 'quality', score: scores.quality, baseWeight: 0.35, isOptional: false },
      { key: 'delivery', score: scores.delivery, baseWeight: 0.20, isOptional: false },
      { key: 'price', score: scores.price, baseWeight: 0.15, isOptional: false },
      { key: 'service', score: scores.service, baseWeight: 0.10, isOptional: false },
      { key: 'sustainability', score: scores.sustainability, baseWeight: 0.05, isOptional: true },
      { key: 'foodSafety', score: scores.foodSafety, baseWeight: 0.05, isOptional: true },
    ];
    
    const applicableCriteria = criteria.filter(c => c.score !== null && c.score !== undefined);
    const totalWeight = applicableCriteria.reduce((sum, c) => sum + c.baseWeight, 0);
    const weightedSum = applicableCriteria.reduce((sum, c) => sum + (Number(c.score) * c.baseWeight), 0);
    return totalWeight > 0 ? weightedSum / totalWeight : 0;
};

// --- DATA ACCESS FUNCTIONS (PUBLIC API) ---

export async function authenticateUser(email: string, password: string): Promise<Person> {
    await initData();
    const userEntry = Object.entries(allPeople).find(([id, p]: [string, any]) => p.email === email);

    if (!userEntry) {
        throw new Error('Ungültige Anmeldeinformationen.');
    }
    const user = userEntry[1];

    if (!user || !user.password) {
        throw new Error('Ungültige Anmeldeinformationen.');
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
        throw new Error('Ungültige Anmeldeinformationen.');
    }

    // Return user object without password
    const { password: _, ...userWithoutPassword } = user;
    return { id: userEntry[0], ...userWithoutPassword } as Person;
}

export async function createPasswordResetToken(email: string): Promise<string> {
    await initData();
    const userEntry = Object.entries(allPeople).find(([id, p]: [string, any]) => p.email === email);
    if (!userEntry) {
        throw new Error("User not found."); // Should not be exposed to user
    }
    const userId = userEntry[0];

    const token = uuidv4();
    const expires = new Date();
    expires.setHours(expires.getHours() + 1); // Token expires in 1 hour

    const resetToken: PasswordResetToken = { userId, token, expires: expires.toISOString() };
    allPasswordResetTokens.push(resetToken);
    await writeData('password-reset-tokens.json', allPasswordResetTokens);
    
    // In a real app, you wouldn't send the base URL like this.
    // This is for demonstration purposes.
    const baseUrl = process.env.NODE_ENV === 'production' ? 'https://your-app-url.com' : 'http://localhost:9002';
    return `${baseUrl}/reset-password/${token}`;
}

export async function getResetTokenByToken(token: string): Promise<PasswordResetToken | undefined> {
    await initData();
    return allPasswordResetTokens.find(t => t.token === token);
}

export async function deleteResetToken(token: string) {
    allPasswordResetTokens = allPasswordResetTokens.filter(t => t.token !== token);
    await writeData('password-reset-tokens.json', allPasswordResetTokens);
}

export async function updateUserPassword(token: string, newPassword: string): Promise<void> {
    const tokenData = await getResetTokenByToken(token);
    if (!tokenData || new Date(tokenData.expires) < new Date()) {
        throw new Error('Invalid or expired password reset token.');
    }

    const user = allPeople[tokenData.userId];
    if (!user) {
        throw new Error('User associated with token not found.');
    }
    
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);
    user.password = hashedPassword;
    allPeople[tokenData.userId] = user;

    await writeData('people.json', allPeople);
    await deleteResetToken(token);
    await createLogEntry({ user: 'System', action: 'Password Reset', details: `Password was reset for user ${user.email}.` });
}


export async function findGaugeByItemNumber(itemNumber: string): Promise<Gauge | undefined> {
  await initData();
  const gaugeEntry = Object.entries(allGauges).find(([id, gauge]) => gauge.itemNumber === itemNumber);
  if (gaugeEntry) {
    const [id, gaugeData] = gaugeEntry;
    return enrichGauge(id, gaugeData);
  }
  return undefined;
}

export async function getAllGauges(): Promise<Gauge[]> {
  await initData();
  return Object.entries(allGauges).map(([id, gauge]) => enrichGauge(id, gauge));
}

export async function getGaugeById(id: string): Promise<Gauge | undefined> {
  await initData();
  const gauge = allGauges[id];
  return gauge ? enrichGauge(id, gauge) : undefined;
}

export async function addGauge(gaugeData: GaugeFormData, userName: string) {
  const itemNumberExists = Object.values(allGauges).some(
    (gauge: any) => gauge.itemNumber === gaugeData.itemNumber
  );
  if (itemNumberExists) {
    throw new Error(`Die Prüfmittel-Nummer "${gaugeData.itemNumber}" existiert bereits.`);
  }
  const newId = `gauge-${uuidv4()}`;
  allGauges[newId] = {
    ...gaugeData,
    id: newId,
    isBlocked: false,
    notificationsSent: 0,
  };
   if (gaugeData.serviceContractId) {
        allServiceContracts[gaugeData.serviceContractId].gaugeIds.push(newId);
    }
  await writeData('gauges.json', allGauges);
  await createLogEntry({ user: userName, action: 'Create Gauge', details: `Created gauge ${gaugeData.name} (${newId})` });
}

export async function updateGauge(id: string, gaugeData: GaugeFormData, userName: string) {
    const itemNumberExists = Object.entries(allGauges).some(
        ([gaugeId, gauge]: [string, any]) =>
        gaugeId !== id && gauge.itemNumber === gaugeData.itemNumber
    );
    if (itemNumberExists) {
        throw new Error(`Die Prüfmittel-Nummer "${gaugeData.itemNumber}" existiert bereits.`);
    }

    const oldGauge = allGauges[id];
    if (oldGauge.serviceContractId && oldGauge.serviceContractId !== gaugeData.serviceContractId) {
        const oldContract = allServiceContracts[oldGauge.serviceContractId];
        oldContract.gaugeIds = oldContract.gaugeIds.filter(gid => gid !== id);
    }
    
    allGauges[id] = { ...oldGauge, ...gaugeData };
    
    if (gaugeData.serviceContractId && oldGauge.serviceContractId !== gaugeData.serviceContractId) {
        if (!allServiceContracts[gaugeData.serviceContractId].gaugeIds) {
            allServiceContracts[gaugeData.serviceContractId].gaugeIds = [];
        }
        allServiceContracts[gaugeData.serviceContractId].gaugeIds.push(id);
    }
    await writeData('gauges.json', allGauges);
    await createLogEntry({ user: userName, action: 'Update Gauge', details: `Updated gauge ${gaugeData.name} (${id})` });
}


export async function deleteGauge(id: string, userName: string) {
  const gaugeName = allGauges[id]?.name;
  delete allGauges[id];
  delete allGaugeHistory[id];
  delete allServiceHistory[id];
  await writeData('gauges.json', allGauges);
  await writeData('gauge-history.json', allGaugeHistory);
  await writeData('service-history.json', allServiceHistory);
  await createLogEntry({ user: userName, action: 'Delete Gauge', details: `Deleted gauge ${gaugeName} (${id})` });
}

export async function markNotificationSent(id: string, userName: string) {
    if (allGauges[id]) {
        allGauges[id].notificationsSent = (allGauges[id].notificationsSent || 0) + 1;
        await writeData('gauges.json', allGauges);
        await createLogEntry({ user: userName, action: 'Reminder Sent', details: `Sent calibration reminder for gauge ${allGauges[id].name} (${id})` });
    }
}

export async function markSystemNotificationSent(id: string, userName: string) {
    if (allSystems[id]) {
        allSystems[id].notificationsSent = (allSystems[id].notificationsSent || 0) + 1;
        await writeData('systems.json', allSystems);
        await createLogEntry({ user: userName, action: 'Reminder Sent', details: `Sent inspection reminder for system ${allSystems[id].name} (${id})` });
    }
}


export async function setGaugeBlockedStatus(id: string, isBlocked: boolean, reason: string | undefined, blockedDate: Date | undefined, userName: string) {
    if (allGauges[id]) {
        allGauges[id].isBlocked = isBlocked;
        allGauges[id].blockReason = reason || null;
        allGauges[id].blockedDate = isBlocked && blockedDate ? blockedDate.toISOString() : null;
    }
    await writeData('gauges.json', allGauges);
    const updatedGauge = enrichGauge(id, allGauges[id]);
    const action = isBlocked ? 'Gauge Blocked' : 'Gauge Unblocked';
    await createLogEntry({ user: userName, action, details: `Gauge ${updatedGauge.name} (${id}) was ${isBlocked ? 'blocked' : 'unblocked'}` });
    return { success: true, newStatus: updatedGauge?.status };
}

// --- CALIBRATION RECORDS ---

export async function getCalibrationRecordById(gaugeId: string, recordId: string) {
    await initData();
    const gauge = await getGaugeById(gaugeId);
    if (!gauge) return;
    const record = allGaugeHistory[gaugeId]?.[recordId];
    if (!record) return;
    return { gauge, record: { id: recordId, ...record } };
}

export async function addCalibrationRecord(gaugeId: string, recordData: CalibrationRecordFormData, isReturnFromService: boolean, userName: string) {
    if (!allGaugeHistory[gaugeId]) {
        allGaugeHistory[gaugeId] = {};
    }
    const newId = `calibrationHistory-${uuidv4()}`;
    allGaugeHistory[gaugeId][newId] = { ...recordData };

    const records = Object.values(allGaugeHistory[gaugeId]) as any[];
    records.push(recordData); // Consider the new record as well

    const latestRecord = records.reduce((latest, current) => {
        return new Date(current.date) > new Date(latest.date) ? current : latest;
    });
    
    allGauges[gaugeId].lastCalibrationDate = latestRecord.date;
    allGauges[gaugeId].notificationsSent = 0;
    
    if (isReturnFromService) {
        await returnGaugeFromService(gaugeId, userName);
    }
    
    await writeData('gauge-history.json', allGaugeHistory);
    await writeData('gauges.json', allGauges);
    await createLogEntry({ user: userName, action: 'Add Calibration Record', details: `Added record for gauge ID ${gaugeId}` });
}

export async function updateCalibrationRecord(gaugeId: string, recordId: string, recordData: CalibrationRecordFormData, userName: string) {
    allGaugeHistory[gaugeId][recordId] = { ...allGaugeHistory[gaugeId][recordId], ...recordData };
    
    const records = Object.values(allGaugeHistory[gaugeId]) as any[];
    const latestRecord = records.reduce((latest, current) => {
        return new Date(current.date) > new Date(latest.date) ? current : latest;
    });
    allGauges[gaugeId].lastCalibrationDate = latestRecord.date;
    
    await writeData('gauge-history.json', allGaugeHistory);
    await writeData('gauges.json', allGauges);
    await createLogEntry({ user: userName, action: 'Update Calibration Record', details: `Updated record ${recordId} for gauge ID ${gaugeId}` });
}

export async function deleteCalibrationRecord(gaugeId: string, recordId: string, userName: string) {
    delete allGaugeHistory[gaugeId][recordId];
    await writeData('gauge-history.json', allGaugeHistory);
    // Recalculate latest calibration date
    const records = Object.values(allGaugeHistory[gaugeId]) as any[];
    if (records.length > 0) {
        const latestRecord = records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
        allGauges[gaugeId].lastCalibrationDate = latestRecord.date;
    } else {
        // Handle case with no records left if necessary, maybe reset to a default?
    }
    await writeData('gauges.json', allGauges);
    await createLogEntry({ user: userName, action: 'Delete Calibration Record', details: `Deleted record ${recordId} for gauge ID ${gaugeId}` });
}


// --- AUDITS (SPECIAL TESTS) ---

export async function getAllAudits(): Promise<Audit[]> {
    await initData();
    return Object.entries(allAudits).map(([id, audit]) => enrichAudit(id, audit));
}

export async function getAuditById(id: string): Promise<Audit | undefined> {
  await initData();
  const audit = allAudits[id];
  return audit ? enrichAudit(id, audit) : undefined;
}


export async function addAudit(auditData: AuditFormData, userName: string) {
    const newId = `audit-${uuidv4()}`;
    allAudits[newId] = {
        ...auditData,
        id: newId,
        status: 'Planned',
        createdAt: new Date().toISOString(),
        dueDate: auditData.dueDate?.toISOString(),
    };
    await writeData('audits.json', allAudits);
    await createLogEntry({ user: userName, action: 'Create Special Audit', details: `Created audit for gauge ID ${auditData.gaugeId}` });
}

export async function updateAudit(id: string, auditData: AuditFormData, userName: string) {
    allAudits[id] = { ...allAudits[id], ...auditData };
    await writeData('audits.json', allAudits);
    await createLogEntry({ user: userName, action: 'Update Audit', details: `Updated audit ID ${id}` });
}

export async function deleteAudit(id: string, userName: string) {
    delete allAudits[id];
    await writeData('audits.json', allAudits);
    await createLogEntry({ user: userName, action: 'Delete Audit', details: `Deleted audit ID ${id}` });
}


// --- TEST PLANS ---

export async function getAllTestPlans(): Promise<TestPlan[]> {
    await initData();
    return Object.entries(allTestPlans).map(([id, plan]) => enrichTestPlan(id, plan));
}

export async function getTestPlanById(id: string): Promise<TestPlan | undefined> {
    await initData();
    const plan = allTestPlans[id];
    return plan ? enrichTestPlan(id, plan) : undefined;
}

export async function addTestPlan(testPlanData: TestPlanFormData, userName: string) {
    const newId = `testplan-${uuidv4()}`;
    allTestPlans[newId] = {
        ...testPlanData,
        id: newId,
    };
    await writeData('test-plans.json', allTestPlans);
    await createLogEntry({ user: userName, action: 'Create Test Plan', details: `Created test plan ${testPlanData.name}` });
}

export async function updateTestPlan(id: string, testPlanData: TestPlanFormData, userName: string) {
    allTestPlans[id] = { ...allTestPlans[id], ...testPlanData };
    await writeData('test-plans.json', allTestPlans);
    await createLogEntry({ user: userName, action: 'Update Test Plan', details: `Updated test plan ${testPlanData.name}` });
}

export async function deleteTestPlan(id: string, userName: string) {
    const planName = allTestPlans[id]?.name;
    delete allTestPlans[id];
    await writeData('test-plans.json', allTestPlans);
    await createLogEntry({ user: userName, action: 'Delete Test Plan', details: `Deleted test plan ${planName}` });
}


// --- GAUGE TYPES ---
export async function getAllGaugeTypes(): Promise<GaugeTypeObject[]> {
    await initData();
    return allGaugeTypes;
}

export async function addGaugeType(name: string, userName: string) {
    const newId = `type-${uuidv4()}`;
    allGaugeTypes.push({ id: newId, name });
    await writeData('gauge-types.json', allGaugeTypes);
    await createLogEntry({ user: userName, action: 'Create Gauge Type', details: `Created gauge type: ${name}` });
}

export async function updateGaugeType(id: string, name: string, userName: string) {
    const type = allGaugeTypes.find(t => t.id === id);
    if (type) {
        const oldName = type.name;
        type.name = name;
        // Also update all gauges using this type
        Object.keys(allGauges).forEach(gaugeId => {
            if (allGauges[gaugeId].type === oldName) {
                allGauges[gaugeId].type = name;
            }
        });
        await writeData('gauge-types.json', allGaugeTypes);
        await writeData('gauges.json', allGauges);
        await createLogEntry({ user: userName, action: 'Update Gauge Type', details: `Updated gauge type ${oldName} to ${name}` });
    }
}

export async function deleteGaugeType(id: string, userName: string) {
    const typeToDelete = allGaugeTypes.find(t => t.id === id);
    if (!typeToDelete) return;
    const isUsed = Object.values(allGauges).some(gauge => gauge.type === typeToDelete.name);
    if (isUsed) {
        throw new Error('This gauge type is in use and cannot be deleted.');
    }
    allGaugeTypes = allGaugeTypes.filter(t => t.id !== id);
    await writeData('gauge-types.json', allGaugeTypes);
    await createLogEntry({ user: userName, action: 'Delete Gauge Type', details: `Deleted gauge type: ${typeToDelete.name}` });
}

// --- SERVICE PROVIDER TYPES ---
export async function getAllServiceProviderTypes(): Promise<ServiceProviderTypeObject[]> {
    await initData();
    return allServiceProviderTypes;
}

export async function addServiceProviderType(name: string, userName: string) {
    const newId = `spt-${uuidv4()}`;
    allServiceProviderTypes.push({ id: newId, name });
    await writeData('service-provider-types.json', allServiceProviderTypes);
    await createLogEntry({ user: userName, action: 'Create Service Provider Type', details: `Created type: ${name}` });
}

export async function updateServiceProviderType(id: string, name: string, userName: string) {
    const type = allServiceProviderTypes.find(t => t.id === id);
    if (type) {
        const oldName = type.name;
        type.name = name;
        // Also update all corporations using this type
        Object.keys(allCorporations).forEach(corpId => {
            if (allCorporations[corpId].type === oldName) {
                allCorporations[corpId].type = name;
            }
        });
        await writeData('service-provider-types.json', allServiceProviderTypes);
        await writeData('corporations.json', allCorporations);
        await createLogEntry({ user: userName, action: 'Update Service Provider Type', details: `Updated type ${oldName} to ${name}` });
    }
}

export async function deleteServiceProviderType(id: string, userName: string) {
    const typeToDelete = allServiceProviderTypes.find(t => t.id === id);
    if (!typeToDelete) return;
    const isUsed = Object.values(allCorporations).some(corp => corp.type === typeToDelete.name);
    if (isUsed) {
        throw new Error('This service provider type is in use and cannot be deleted.');
    }
    allServiceProviderTypes = allServiceProviderTypes.filter(t => t.id !== id);
    await writeData('service-provider-types.json', allServiceProviderTypes);
    await createLogEntry({ user: userName, action: 'Delete Service Provider Type', details: `Deleted type: ${typeToDelete.name}` });
}

// --- PEOPLE ---

export async function getAllPeople(): Promise<Person[]> {
    await initData();
    return Object.entries(allPeople).map(([id, p]) => ({ id, ...(p as any) }));
}

export async function getPersonById(id: string): Promise<Person | undefined> {
    await initData();
    const person = allPeople[id];
    return person ? { id, ...person as any } : undefined;
}

export async function addPerson(data: PersonFormData, userName: string) {
    const emailExists = Object.values(allPeople).some(p => p.email === data.email);
    if (emailExists) {
        throw new Error('Ein Benutzer mit dieser E-Mail-Adresse existiert bereits.');
    }
    
    const isUserRole = data.role === 'Admin' || data.role === 'User';
    if (isUserRole && !data.password) {
        throw new Error('Password is required for new users.');
    }

    const newId = `person-${uuidv4()}`;
    let hashedPassword = null;
    if(data.password) {
        const saltRounds = 10;
        hashedPassword = await bcrypt.hash(data.password, saltRounds);
    }

    allPeople[newId] = { 
        name: data.name,
        email: data.email,
        phone: data.phone,
        password: hashedPassword,
        role: data.role || 'Contact',
     };
    await writeData('people.json', allPeople);
    await createLogEntry({ user: userName, action: 'User Registered', details: `User ${data.name} (${data.email}) registered.` });
}

export async function updatePerson(id: string, data: PersonFormData, userName: string) {
    const personToUpdate = allPeople[id];
    if (!personToUpdate) {
        throw new Error('User not found.');
    }

    personToUpdate.name = data.name;
    personToUpdate.email = data.email;
    personToUpdate.phone = data.phone;
    personToUpdate.role = data.role;

    if (data.password) {
        const saltRounds = 10;
        personToUpdate.password = await bcrypt.hash(data.password, saltRounds);
    }
    
    allPeople[id] = personToUpdate;
    await writeData('people.json', allPeople);
    await createLogEntry({ user: userName, action: 'User Updated', details: `User ${data.name} (${data.email}) updated.` });

}

export async function deletePerson(id: string, userName: string) {
    const isResponsible = Object.values(allGauges).some(gauge => gauge.responsibleId === id);
    if (isResponsible) {
        throw new Error("Cannot delete person. They are assigned as responsible for one or more gauges.");
    }
    const personName = allPeople[id]?.name;
    delete allPeople[id];
    await writeData('people.json', allPeople);
    await createLogEntry({ user: userName, action: 'User Deleted', details: `User ${personName} (${id}) deleted.` });
}

// --- CORPORATIONS ---

export async function getAllCorporations(): Promise<Corporation[]> {
  await initData();
  return Object.entries(allCorporations).map(([id, corp]) => enrichCorporation(id, corp));
}

export async function getCorporationById(id: string): Promise<Corporation | undefined> {
    await initData();
    const corp = allCorporations[id];
    return corp ? enrichCorporation(id, corp) : undefined;
}

export async function addCorporation(data: CorporationFormData, userName: string) {
    const newId = `corp-${uuidv4()}`;
    allCorporations[newId] = { ...data };
    await writeData('corporations.json', allCorporations);
    await createCorporationHistoryEntry(newId, { user: userName, action: `Corporation "${data.name}" created.` });
}

export async function updateCorporation(id: string, data: CorporationFormData, userName: string) {
    const oldData = allCorporations[id];
    const changes: string[] = [];

    Object.keys(data).forEach(key => {
        if (data[key] !== oldData[key]) {
            changes.push(`Updated ${key} from "${oldData[key]}" to "${data[key]}"`);
        }
    });

    if (changes.length > 0) {
        allCorporations[id] = { ...oldData, ...data };
        await writeData('corporations.json', allCorporations);
        await createCorporationHistoryEntry(id, { user: userName, action: changes.join(', ') });
    }
}

export async function deleteCorporation(id: string, userName: string) {
    const corporationName = allCorporations[id]?.name;
    Object.keys(allGauges).forEach(gaugeId => {
        if (allGauges[gaugeId].calibratingCorporationId === id) {
            allGauges[gaugeId].calibratingCorporationId = null;
            allGauges[gaugeId].calibrationType = 'Internal';
        }
    });
    delete allCorporations[id];
    await writeData('corporations.json', allCorporations);
    await createLogEntry({ user: userName, action: 'Corporation Deleted', details: `Corporation ${corporationName} (${id}) deleted.` });

}

// --- SUPPLIER EVALUATIONS ---
export async function addSupplierEvaluation(data: SupplierEvaluationFormData, userName: string) {
    const { corporationId } = data;
    if (!allSupplierEvaluations[corporationId]) {
        allSupplierEvaluations[corporationId] = {};
    }
    const newId = `eval-${uuidv4()}`;
    
    const corp = await getCorporationById(corporationId);
    
    const manualScore = data.manualCertificateScore !== null && data.manualCertificateScore !== undefined ? data.manualCertificateScore : undefined;
    const certificateScore = manualScore ?? calculateCertificateScore(corp.certificateRelevance, corp.certificates || []);
    
    const evaluationScore = calculateEvaluationScore(data.scores);

    const newEvaluation = {
        ...data,
        id: newId,
        evaluationScore: parseFloat(evaluationScore.toFixed(2)),
        certificateScore: parseFloat(certificateScore.toFixed(2)),
        manualCertificateScore: manualScore,
    };
    allSupplierEvaluations[corporationId][newId] = newEvaluation;
    await writeData('supplier-evaluations.json', allSupplierEvaluations);
    await createCorporationHistoryEntry(corporationId, { user: userName, action: `Added evaluation for year ${data.evaluationYear}.` });
}

export async function updateSupplierEvaluation(corporationId: string, evaluationId: string, data: SupplierEvaluationFormData, userName: string) {
    if (allSupplierEvaluations[corporationId] && allSupplierEvaluations[corporationId][evaluationId]) {
        const corp = await getCorporationById(corporationId);
        
        const manualScore = data.manualCertificateScore !== null && data.manualCertificateScore !== undefined ? data.manualCertificateScore : undefined;
        const certificateScore = manualScore ?? calculateCertificateScore(corp.certificateRelevance, corp.certificates || []);

        const evaluationScore = calculateEvaluationScore(data.scores);

        allSupplierEvaluations[corporationId][evaluationId] = {
            ...allSupplierEvaluations[corporationId][evaluationId],
            ...data,
            evaluationScore: parseFloat(evaluationScore.toFixed(2)),
            certificateScore: parseFloat(certificateScore.toFixed(2)),
            manualCertificateScore: manualScore,
        };
        await writeData('supplier-evaluations.json', allSupplierEvaluations);
        await createCorporationHistoryEntry(corporationId, { user: userName, action: `Updated evaluation for year ${data.evaluationYear}.` });
    }
}

export async function deleteSupplierEvaluation(corporationId: string, evaluationId: string, userName: string) {
    if (allSupplierEvaluations[corporationId] && allSupplierEvaluations[corporationId][evaluationId]) {
        const year = allSupplierEvaluations[corporationId][evaluationId].evaluationYear;
        delete allSupplierEvaluations[corporationId][evaluationId];
        await writeData('supplier-evaluations.json', allSupplierEvaluations);
        await createCorporationHistoryEntry(corporationId, { user: userName, action: `Deleted evaluation for year ${year}.` });
    }
}


// --- SUPPLIER CERTIFICATES ---
export async function addSupplierCertificate(corporationId: string, data: SupplierCertificateFormData, userName: string) {
    if (!allCorporations[corporationId]) {
        throw new Error("Corporation not found.");
    }
    if (!allCorporations[corporationId].certificates) {
        allCorporations[corporationId].certificates = [];
    }

    const allCertsForType = allCorporations[corporationId].certificates.filter(c => c.type === data.type);
    
    // Deactivate all existing certs of the same type first
    allCertsForType.forEach(cert => {
        if (cert.status === 'active') {
            cert.status = 'inactive';
            cert.replacedAt = new Date().toISOString();
            cert.replacedBy = `a newer version`; // Generic message
            createCorporationHistoryEntry(corporationId, { user: userName, action: `Archived certificate ${cert.type} (v${cert.version?.toFixed(1)}) due to new upload.` });
        }
    });

    // Find the highest version number for this type to increment it
    const highestVersion = allCertsForType.reduce((max, cert) => Math.max(cert.version || 0, max), 0);
    
    const newCertificate: SupplierCertificate = {
        ...data,
        id: `cert-${uuidv4()}`,
        version: highestVersion + 1,
        status: 'active', // The new one is always active initially
        reminderSentAt: null,
        replacedAt: null,
        replacedBy: null,
    };

    allCorporations[corporationId].certificates.push(newCertificate);
    
    // Now, ensure only the one with the latest expiry date is active
    const certsOfTheSameType = allCorporations[corporationId].certificates.filter(c => c.type === data.type);
    const latestCert = certsOfTheSameType.reduce((latest, current) => {
        return new Date(current.expiryDate) > new Date(latest.expiryDate) ? current : latest;
    });

    certsOfTheSameType.forEach(cert => {
        if (cert.id !== latestCert.id) {
            if (cert.status === 'active') {
                 cert.status = 'inactive';
                 cert.replacedAt = new Date().toISOString();
                 cert.replacedBy = `version ${latestCert.version.toFixed(1)}`;
            }
        } else {
            cert.status = 'active'; // Ensure the latest one is active
            cert.replacedAt = null;
            cert.replacedBy = null;
        }
    });


    await writeData('corporations.json', allCorporations);
    await createCorporationHistoryEntry(corporationId, { user: userName, action: `Added certificate ${data.type} (v${newCertificate.version.toFixed(1)}).` });
}

export async function updateSupplierCertificate(corporationId: string, certificateId: string, data: SupplierCertificateFormData, userName: string) {
    if (!allCorporations[corporationId] || !allCorporations[corporationId].certificates) {
        throw new Error("Corporation or certificates not found.");
    }
    const certIndex = allCorporations[corporationId].certificates.findIndex(c => c.id === certificateId);
    if (certIndex > -1) {
        const oldCert = allCorporations[corporationId].certificates[certIndex];
        
        // This is a simple update, not a version change.
        allCorporations[corporationId].certificates[certIndex] = { ...oldCert, ...data };
        await writeData('corporations.json', allCorporations);
        await createCorporationHistoryEntry(corporationId, { user: userName, action: `Updated certificate ${data.type} (v${oldCert.version?.toFixed(1)}).` });

    } else {
        throw new Error("Certificate not found.");
    }
}

export async function deleteSupplierCertificate(corporationId: string, certificateId: string, userName: string) {
    if (!allCorporations[corporationId] || !allCorporations[corporationId].certificates) {
        throw new Error("Corporation or certificates not found.");
    }
    const certs = allCorporations[corporationId].certificates;
    const certIndex = certs.findIndex(c => c.id === certificateId);

    if (certIndex > -1) {
        const certToDelete = certs[certIndex];
        
        // Remove the certificate
        certs.splice(certIndex, 1);
        await createCorporationHistoryEntry(corporationId, { user: userName, action: `Deleted certificate ${certToDelete.type} (v${certToDelete.version?.toFixed(1)}).` });
        
        // If the deleted certificate was active, find the most recent inactive one of the same type and restore it
        if (certToDelete.status === 'active') {
            const potentialRestoreCerts = certs
                .filter(c => c.type === certToDelete.type && c.status === 'inactive')
                .sort((a, b) => new Date(b.replacedAt).getTime() - new Date(a.replacedAt).getTime());

            if (potentialRestoreCerts.length > 0) {
                const certToRestore = potentialRestoreCerts[0];
                certToRestore.status = 'active';
                certToRestore.replacedAt = null;
                certToRestore.replacedBy = null;
                certToRestore.reminderSentAt = null; // Also reset reminder status
                 await createCorporationHistoryEntry(corporationId, { user: userName, action: `Restored previous version of certificate ${certToRestore.type} (v${certToRestore.version?.toFixed(1)}).` });
            }
        }
        
        await writeData('corporations.json', allCorporations);
    } else {
        throw new Error("Certificate not found to delete.");
    }
}



export async function markCertificateReminderSentAction(corporationId: string, certificateId: string, userName: string, reset: boolean = false) {
    if (!allCorporations[corporationId] || !allCorporations[corporationId].certificates) {
        throw new Error("Corporation or certificates not found.");
    }
    const certIndex = allCorporations[corporationId].certificates.findIndex(c => c.id === certificateId);
    if (certIndex > -1) {
        allCorporations[corporationId].certificates[certIndex].reminderSentAt = reset ? null : new Date().toISOString();
        await writeData('corporations.json', allCorporations);
        const action = reset ? 'Certificate Reminder Reset' : 'Certificate Reminder Sent';
        await createCorporationHistoryEntry(corporationId, { user: userName, action: `Reminder for certificate ${allCorporations[corporationId].certificates[certIndex].type} was ${reset ? 'reset' : 'sent'}.` });
        return { success: true };
    } else {
        throw new Error("Certificate not found.");
    }
}


// --- SERVICE CONTRACTS ---

export async function getAllServiceContracts(): Promise<ServiceContract[]> {
    await initData();
    return Object.entries(allServiceContracts).map(([id, contract]) => enrichServiceContract(id, contract));
}

export async function getServiceContractById(id: string): Promise<ServiceContract | undefined> {
    await initData();
    const contract = allServiceContracts[id];
    return contract ? enrichServiceContract(id, contract) : undefined;
}

export async function addServiceContract(data: ServiceContractFormData, userName: string) {
    const newId = `contract-${uuidv4()}`;
    allServiceContracts[newId] = { ...data, id: newId };
    data.gaugeIds.forEach(gid => {
        allGauges[gid].serviceContractId = newId;
    });
    await writeData('serviceContracts.json', allServiceContracts);
    await createContractHistoryEntry(newId, { user: userName, action: 'Contract created' });
}

export async function updateServiceContract(id: string, data: ServiceContractFormData, userName: string): Promise<{ success: boolean; affectedGaugeIds: string[] }> {
    const oldContract = allServiceContracts[id];
    const oldGaugeIds = oldContract.gaugeIds || [];
    const newGaugeIds = data.gaugeIds || [];
    
    let changes: string[] = [];

    // Check for changes in simple fields
    const fieldsToCompare = ['contractId', 'serviceProviderId', 'cost', 'notes', 'autoRenews'];
    fieldsToCompare.forEach(field => {
        if (oldContract[field] !== data[field]) {
            changes.push(`Updated ${field}.`);
        }
    });

    const oldStartDateStr = oldContract.startDate ? new Date(oldContract.startDate).toDateString() : null;
    const newStartDateStr = data.startDate ? new Date(data.startDate).toDateString() : null;
    if (oldStartDateStr !== newStartDateStr) {
        changes.push('Updated start date.');
    }

    const oldEndDateStr = oldContract.endDate ? new Date(oldContract.endDate).toDateString() : null;
    const newEndDateStr = data.endDate ? new Date(data.endDate).toDateString() : null;
    if (oldEndDateStr !== newEndDateStr) {
        changes.push('Updated end date.');
    }

    // Check for added/removed gauges
    const addedGauges = newGaugeIds.filter(gid => !oldGaugeIds.includes(gid));
    const removedGauges = oldGaugeIds.filter(gid => !newGaugeIds.includes(gid));

    addedGauges.forEach(gid => {
        const gauge = allGauges[gid];
        changes.push(`Added gauge: ${gauge ? gauge.name : gid}`);
    });
    removedGauges.forEach(gid => {
        const gauge = allGauges[gid];
        changes.push(`Removed gauge: ${gauge ? gauge.name : gid}`);
    });

    const allAffectedIds = [...new Set([...oldGaugeIds, ...newGaugeIds])];

    oldGaugeIds.forEach(gid => {
        if (!newGaugeIds.includes(gid)) {
            allGauges[gid].serviceContractId = null;
        }
    });
    
    newGaugeIds.forEach(gid => {
        if (!oldGaugeIds.includes(gid)) {
            allGauges[gid].serviceContractId = id;
        }
    });

    allServiceContracts[id] = { ...oldContract, ...data };
    await writeData('serviceContracts.json', allServiceContracts);
    await writeData('gauges.json', allGauges);
    
    const historyAction = changes.length > 0 ? changes.join(' ') : 'Contract saved with no changes.';
    await createContractHistoryEntry(id, { user: userName, action: historyAction });

    return { success: true, affectedGaugeIds: allAffectedIds };
}


export async function deleteServiceContract(id: string, userName: string) {
    const contract = allServiceContracts[id];
    if (contract && contract.gaugeIds) {
        contract.gaugeIds.forEach(gid => {
            if (allGauges[gid]) {
                allGauges[gid].serviceContractId = null;
            }
        });
    }
    delete allServiceContracts[id];
    delete allContractHistory[id];
    await writeData('serviceContracts.json', allServiceContracts);
    await writeData('contract-history.json', allContractHistory);
    await writeData('gauges.json', allGauges);
    await createLogEntry({ user: userName, action: 'Contract Deleted', details: `Contract ${contract.contractId} (${id}) deleted.` });
}

// --- SERVICE & REPLACEMENT ---

export async function sendGaugeForService(gaugeId: string, serviceData: ServiceFormData, userName: string) {
     try {
        const gauge = allGauges[gaugeId];
        if (gauge) {
            allGauges[gaugeId] = {
                ...gauge,
                serviceProviderId: serviceData.serviceProviderId,
                sentForServiceDate: serviceData.sentForServiceDate.toISOString(),
                expectedReturnDate: serviceData.expectedReturnDate?.toISOString() || null,
                replacementGaugeId: serviceData.replacementGaugeId || null,
                serviceNotes: serviceData.serviceNotes || null,
            };
        }
        await createServiceHistoryEntry(gaugeId, { user: userName, action: `Sent to service at ${allCorporations[serviceData.serviceProviderId].name}` });
        await writeData('gauges.json', allGauges);
        return { success: true };
    } catch (error) {
        console.error("Error sending gauge for service:", error);
        return { success: false, message: "Failed to send gauge for service."}
    }
}

export async function addTrackingNumberToGauge(gaugeId: string, trackingNumber: string, userName: string) {
    const gauge = allGauges[gaugeId];
    if (gauge) {
        const action = gauge.trackingNumber ? 'Tracking number updated' : 'Tracking number added';
        gauge.trackingNumber = trackingNumber;
        await createServiceHistoryEntry(gaugeId, { user: userName, action: `${action}: ${trackingNumber}` });
        await writeData('gauges.json', allGauges);
    } else {
        throw new Error("Gauge not found.");
    }
}

export async function returnGaugeFromService(gaugeId: string, userName: string) {
    const gauge = allGauges[gaugeId];
    if (gauge) {
        await createServiceHistoryEntry(gaugeId, { user: userName, action: 'Returned from service' });
        gauge.serviceProviderId = null;
        gauge.sentForServiceDate = null;
        gauge.expectedReturnDate = null;
        gauge.replacementGaugeId = null;
        gauge.serviceNotes = null;
        gauge.trackingNumber = null;
    }
    await writeData('gauges.json', allGauges);
}

export async function cancelService(gaugeId: string, userName: string) {
    const gauge = allGauges[gaugeId];
    if (gauge) {
        await createServiceHistoryEntry(gaugeId, { user: userName, action: 'Service status canceled' });
        gauge.serviceProviderId = null;
        gauge.sentForServiceDate = null;
        gauge.expectedReturnDate = null;
        gauge.replacementGaugeId = null;
        gauge.serviceNotes = null;
        gauge.trackingNumber = null;
    }
    await writeData('gauges.json', allGauges);
}

// --- MATERIALS ---
export async function getAllMaterials(): Promise<Material[]> {
    await initData();
    const materialsObject = await readData('materials.json');
    return Object.entries(materialsObject).map(([id, mat]) => ({ id, ...(mat as any) }));
}

export async function addMaterial(data: MaterialFormData, userName: string) {
    const newId = `mat-${uuidv4()}`;
    const materials = await readData('materials.json');
    materials[newId] = { ...data, isActive: true };
    await writeData('materials.json', materials);
    await createLogEntry({ user: userName, action: 'Create Material', details: `Created material: ${data.name}` });
}

export async function updateMaterial(id: string, data: MaterialFormData, userName: string) {
    const materials = await readData('materials.json');
    if (materials[id]) {
        materials[id] = { ...materials[id], ...data };
        await writeData('materials.json', materials);
        await createLogEntry({ user: userName, action: 'Update Material', details: `Updated material: ${data.name}` });
    }
}

export async function deleteMaterial(id: string, userName: string) {
    const materials = await readData('materials.json');
    const materialName = materials[id]?.name;
    if (materialName) {
        delete materials[id];
        await writeData('materials.json', materials);
        await createLogEntry({ user: userName, action: 'Delete Material', details: `Deleted material: ${materialName}` });
    }
}

export async function toggleMaterialActive(id: string, isActive: boolean, userName: string) {
    const materials = await readData('materials.json');
    if (materials[id]) {
        materials[id].isActive = isActive;
        await writeData('materials.json', materials);
        await createLogEntry({ user: userName, action: 'Toggle Material', details: `Set material ${materials[id].name} to ${isActive ? 'active' : 'inactive'}` });
        return { success: true };
    }
    return { success: false, message: 'Material not found.' };
}


// --- LABEL FORMATS ---
export async function getAllLabelFormats(): Promise<LabelFormat[]> {
    await initData();
    const formatsObject = await readData('label-formats.json');
    return Object.entries(formatsObject).map(([id, format]) => ({ id, ...(format as any) }));
}

export async function addLabelFormat(data: LabelFormatFormData, userName: string) {
    const newId = `lf-${uuidv4()}`;
    const formats = await readData('label-formats.json');
    formats[newId] = { ...data, isActive: true }; // New formats are active by default
    await writeData('label-formats.json', formats);
    await createLogEntry({ user: userName, action: 'Create Label Format', details: `Created label format: ${data.name}` });
}

export async function updateLabelFormat(id: string, data: LabelFormatFormData, userName: string) {
    const formats = await readData('label-formats.json');
    if (formats[id]) {
        formats[id] = { ...formats[id], ...data };
        await writeData('label-formats.json', formats);
        await createLogEntry({ user: userName, action: 'Update Label Format', details: `Updated label format: ${data.name}` });
    }
}

export async function deleteLabelFormat(id: string, userName: string) {
    const formats = await readData('label-formats.json');
    const formatName = formats[id]?.name;
    if (formatName) {
        delete formats[id];
        await writeData('label-formats.json', formats);
        await createLogEntry({ user: userName, action: 'Delete Label Format', details: `Deleted label format: ${formatName}` });
    }
}

export async function toggleLabelFormatActive(id: string, isActive: boolean, userName: string) {
    const formats = await readData('label-formats.json');
    if (formats[id]) {
        formats[id].isActive = isActive;
        await writeData('label-formats.json', formats);
        await createLogEntry({ user: userName, action: 'Toggle Label Format', details: `Set format ${formats[id].name} to ${isActive ? 'active' : 'inactive'}` });
        return { success: true };
    }
    return { success: false, message: 'Label format not found.' };
}

// --- CERTIFICATE TYPES ---
export async function getAllCertificateTypes(): Promise<CertificateTypeObject[]> {
    await initData();
    return allCertificateTypes;
}

export async function addCertificateType(data: CertificateTypeFormData, userName: string) {
    const newId = `cert-type-${uuidv4()}`;
    allCertificateTypes.push({ id: newId, ...data });
    await writeData('certificate-types.json', allCertificateTypes);
    await createLogEntry({ user: userName, action: 'Create Certificate Type', details: `Created certificate type: ${data.name}` });
}

export async function updateCertificateType(id: string, data: CertificateTypeFormData, userName: string) {
    const typeIndex = allCertificateTypes.findIndex(t => t.id === id);
    if (typeIndex > -1) {
        allCertificateTypes[typeIndex] = { ...allCertificateTypes[typeIndex], ...data };
        await writeData('certificate-types.json', allCertificateTypes);
        await createLogEntry({ user: userName, action: 'Update Certificate Type', details: `Updated certificate type: ${data.name}` });
    }
}

export async function deleteCertificateType(id: string, userName: string) {
    const typeToDelete = allCertificateTypes.find(t => t.id === id);
    if (typeToDelete) {
        allCertificateTypes = allCertificateTypes.filter(t => t.id !== id);
        await writeData('certificate-types.json', allCertificateTypes);
        await createLogEntry({ user: userName, action: 'Delete Certificate Type', details: `Deleted certificate type: ${typeToDelete.name}` });
    }
}

// --- CERTIFYING BODIES ---
export async function getAllCertifyingBodies(): Promise<CertifyingBody[]> {
    await initData();
    return allCertifyingBodies;
}

export async function addCertifyingBody(name: string, userName: string) {
    const newId = `cb-${uuidv4()}`;
    allCertifyingBodies.push({ id: newId, name });
    await writeData('certifying-bodies.json', allCertifyingBodies);
    await createLogEntry({ user: userName, action: 'Create Certifying Body', details: `Created body: ${name}` });
}

export async function updateCertifyingBody(id: string, name: string, userName: string) {
    const body = allCertifyingBodies.find(b => b.id === id);
    if (body) {
        body.name = name;
        await writeData('certifying-bodies.json', allCertifyingBodies);
        await createLogEntry({ user: userName, action: 'Update Certifying Body', details: `Updated body: ${name}` });
    }
}

export async function deleteCertifyingBody(id: string, userName: string) {
    const bodyToDelete = allCertifyingBodies.find(b => b.id === id);
    if (bodyToDelete) {
        allCertifyingBodies = allCertifyingBodies.filter(b => b.id !== id);
        await writeData('certifying-bodies.json', allCertifyingBodies);
        await createLogEntry({ user: userName, action: 'Delete Certifying Body', details: `Deleted body: ${bodyToDelete.name}` });
    }
}

// --- LICENSE ---
const VALID_PRO_LICENSE_KEY = process.env.VALID_PRO_LICENSE_KEY || 'QONTROLX-PRO-2025-V1-BETA';
const VALID_BASIC_LICENSE_KEY = process.env.VALID_BASIC_LICENSE_KEY || 'QONTROLX-BAS-2025-V1-BETA';

export async function getLicense(): Promise<License> {
    await initData();
    const storedLicense = license || { key: '', tier: 'Inactive', activatedAt: undefined };
    
    if (!storedLicense.key) {
        return { key: '', tier: 'Inactive' };
    }
    
    let plainKey: string | undefined;
    let tier: LicenseTier = 'Inactive';
    
    if (storedLicense.key === hashKey(VALID_PRO_LICENSE_KEY)) {
        plainKey = VALID_PRO_LICENSE_KEY;
        tier = 'Pro';
    } else if (storedLicense.key === hashKey(VALID_BASIC_LICENSE_KEY)) {
        plainKey = VALID_BASIC_LICENSE_KEY;
        tier = 'Basic';
    }

    if (!plainKey) {
        return { key: '', tier: 'Inactive' };
    }
    
    if (storedLicense.activatedAt) {
        const activationDate = new Date(storedLicense.activatedAt);
        const expirationDate = dateAdd(activationDate, { years: 1 });
        if (isBefore(expirationDate, new Date())) {
            return { ...storedLicense, tier: 'Expired' };
        }
    }

    return {
        key: plainKey,
        tier: tier,
        activatedAt: storedLicense.activatedAt
    };
}


const HASH_SECRET = process.env.LICENSE_HASH_SECRET || 'qontrolx-is-the-best-secret-ever';

function hashKey(key: string): string {
    return crypto.createHmac('sha256', HASH_SECRET).update(key).digest('hex');
}

export async function updateLicenseKey(key: string) {
    let tier: LicenseTier | undefined;
    if (key === VALID_PRO_LICENSE_KEY) {
        tier = 'Pro';
    } else if (key === VALID_BASIC_LICENSE_KEY) {
        tier = 'Basic';
    }

    if (!tier) {
        throw new Error('Der angegebene Lizenzschlüssel ist ungültig.');
    }
    
    const hashedKey = hashKey(key);

    license = { key: hashedKey, tier: tier, activatedAt: new Date().toISOString() };
    await writeData('license.json', { key: hashedKey, activatedAt: license.activatedAt });
    await createLogEntry({ user: 'System', action: 'License Update', details: `License key activated with tier ${tier}.` });
}

export async function resetLicenseKey() {
    license = { key: '', tier: 'Inactive', activatedAt: undefined };
    await writeData('license.json', license);
    await createLogEntry({ user: 'System', action: 'License Reset', details: 'License key has been reset.' });
}


// --- SETTINGS & LOGS ---

export async function getCompanyInfo(): Promise<CompanyInfo> {
    await initData();
    return companyInfo;
}

export async function updateCompanyInfo(data: Partial<CompanyInfo>) {
    companyInfo = { ...companyInfo, ...data };
    await writeData('company-info.json', companyInfo);
}

export async function getRolePermissions(): Promise<RolePermissions> {
    await initData();
    return rolePermissions;
}

export async function updateRolePermissions(role: UserRole, perms: Permission[]) {
    if (rolePermissions[role]) {
        rolePermissions[role] = perms;
    }
    // This is not persisted to a file in this mock setup, remains in-memory
    return { success: true };
}

export async function getAllLogs(): Promise<LogEntry[]> {
    await initData();
    return activityLogs.sort((a,b) => isBefore(new Date(a.timestamp), new Date(b.timestamp)) ? 1 : -1);
}

// --- SYSTEMS (ANLAGEN) ---

export async function getAllSystems(): Promise<PlantSystem[]> {
    await initData();
    return Object.entries(allSystems).map(([id, system]) => enrichSystem(id, system));
}

export async function getSystemById(id: string): Promise<PlantSystem | undefined> {
    await initData();
    const system = allSystems[id];
    return system ? enrichSystem(id, system) : undefined;
}


export async function createSystem(formData: PlantSystemFormData, userName: string) {
    const idExists = Object.values(allSystems).some(
      (sys: any) => sys.internalId === formData.internalId
    );
    if (idExists) {
        throw new Error(`Die Anlagen-ID "${formData.internalId}" existiert bereits.`);
    }
    const newId = `sys-${uuidv4()}`;
    allSystems[newId] = { ...formData, id: newId, notificationsSent: 0 };
    await writeData('systems.json', allSystems);
    await createLogEntry({ user: userName, action: 'Create System', details: `Created system ${formData.name}` });
}

export async function updateSystem(id: string, formData: PlantSystemFormData, userName: string) {
    const idExists = Object.entries(allSystems).some(
        ([sysId, sys]: [string, any]) =>
        sysId !== id && sys.internalId === formData.internalId
    );
    if (idExists) {
        throw new Error(`Die Anlagen-ID "${formData.internalId}" existiert bereits.`);
    }
    allSystems[id] = { ...allSystems[id], ...formData };
    await writeData('systems.json', allSystems);
    await createLogEntry({ user: userName, action: 'Update System', details: `Updated system ${formData.name}` });
}

export async function deleteSystem(id: string, userName: string) {
    const systemName = allSystems[id]?.name;
    delete allSystems[id];
    await writeData('systems.json', allSystems);
    await createLogEntry({ user: userName, action: 'Delete System', details: `Deleted system ${systemName}` });
}

export async function setSystemBlockedStatus(id: string, isBlocked: boolean, reason: string | undefined, blockedDate: Date | undefined, userName: string) {
    if (allSystems[id]) {
        allSystems[id].isBlocked = isBlocked;
        allSystems[id].blockReason = reason || null;
        allSystems[id].blockedDate = isBlocked && blockedDate ? blockedDate.toISOString() : null;
    }
    await writeData('systems.json', allSystems);
    const updatedSystem = enrichSystem(id, allSystems[id]);
    const action = isBlocked ? 'System Blocked' : 'System Unblocked';
    await createLogEntry({ user: userName, action, details: `System ${updatedSystem.name} (${id}) was ${isBlocked ? 'blocked' : 'unblocked'}` });
    return { success: true, newStatus: updatedSystem?.status };
}


// --- Carrier / Tracking ---

let fedexAccessToken: { token: string; expiresAt: number } | null = null;

export async function getTrackingInfoAction(trackingNumber: string): Promise<{ success: boolean; data?: any; error?: string }> {
  'use server';

  const apiKey = process.env.FEDEX_API_KEY;
  const apiSecret = process.env.FEDEX_API_SECRET;


  if (!apiKey || apiKey === 'YOUR_API_KEY' || !apiSecret || apiSecret === 'YOUR_API_SECRET') {
    // Simulate a successful response with mock data if API key is not set
    console.warn("FedEx API Key/Secret not found or is a placeholder. Returning mock tracking data.");
    await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate network delay
    return {
      success: true,
      data: {
        "transactionId": "mock_tx_12345",
        "output": {
          "completeTrackResults": [
            {
              "trackingNumber": trackingNumber,
              "trackResults": [
                {
                  "trackingNumberInfo": {
                    "trackingNumber": trackingNumber,
                    "carrierCode": "FDXE"
                  },
                  "latestStatusDetail": {
                    "statusByLocale": "In Transit",
                    "description": "At local FedEx facility"
                  },
                  "scanEvents": [
                    {
                      "date": new Date().toISOString(),
                      "derivedStatus": "IN_TRANSIT",
                      "scanLocation": { "city": "Oldenburg", "countryCode": "DE" },
                      "eventDescription": "At local FedEx facility"
                    },
                    {
                      "date": new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
                      "derivedStatus": "IN_TRANSIT",
                      "scanLocation": { "city": "Bremen", "countryCode": "DE" },
                      "eventDescription": "Left FedEx origin facility"
                    },
                     {
                      "date": new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
                      "derivedStatus": "PK",
                      "scanLocation": { "city": "Oldenburg", "countryCode": "DE" },
                      "eventDescription": "Picked up"
                    }
                  ]
                }
              ]
            }
          ]
        }
      }
    };
  }

  const getFedexToken = async (): Promise<string> => {
    if (fedexAccessToken && fedexAccessToken.expiresAt > Date.now()) {
      return fedexAccessToken.token;
    }

    const authResponse = await fetch("https://apis-sandbox.fedex.com/oauth/token", {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            'grant_type': 'client_credentials',
            'client_id': apiKey,
            'client_secret': apiSecret
        })
    });
    
    if (!authResponse.ok) {
        const errorText = await authResponse.text();
        console.error("FedEx Auth API Error:", errorText);
        throw new Error(`FedEx auth failed with status ${authResponse.status}`);
    }
    
    const authData = await authResponse.json();
    fedexAccessToken = {
      token: authData.access_token,
      expiresAt: Date.now() + (authData.expires_in - 300) * 1000, // Refresh 5 minutes before expiry
    };
    return fedexAccessToken.token;
  };

  const payload = {
    "includeDetailedScans": true,
    "trackingInfo": [ { "trackingNumberInfo": { "trackingNumber": trackingNumber } } ]
  };

  try {
    const accessToken = await getFedexToken();
    
    const trackResponse = await fetch("https://apis-sandbox.fedex.com/track/v1/trackingnumbers", {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-locale': 'en_US',
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify(payload)
    });

    if (!trackResponse.ok) {
        if (trackResponse.status === 401) {
            // Token expired, clear it and retry once
            fedexAccessToken = null;
            const newAccessToken = await getFedexToken();
             const retryResponse = await fetch("https://apis-sandbox.fedex.com/track/v1/trackingnumbers", {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-locale': 'en_US', 'Authorization': `Bearer ${newAccessToken}` },
                body: JSON.stringify(payload)
            });
            if (!retryResponse.ok) {
                 const errorBody = await retryResponse.text();
                 console.error("FedEx Track API Retry Error:", errorBody);
                 throw new Error(`API retry failed with status ${retryResponse.status}`);
            }
             const data = await retryResponse.json();
             return { success: true, data: data };
        }
        const errorBody = await trackResponse.text();
        console.error("FedEx Track API Error:", errorBody);
        throw new Error(`API request failed with status ${trackResponse.status}`);
    }

    const data = await trackResponse.json();
    return { success: true, data: data };

  } catch (error) {
    console.error("Failed to fetch tracking info:", error);
    const message = error instanceof Error ? error.message : 'Unknown error during API call.';
    return { success: false, error: `Failed to fetch tracking info: ${message}` };
  }
}

// --- BACKUP ---

export async function downloadBackupFileAction(fileName: string): Promise<{ success: boolean; data?: any; message?: string }> {
  try {
    const data = await readDataFile(fileName);
    return { success: true, data };
  } catch (error) {
    console.error(`Failed to read backup file ${fileName}:`, error);
    const message = error instanceof Error ? error.message : 'Unknown server error.';
    return { success: false, message };
  }
}

export async function importBackupFileAction(fileName: string, fileContent: string): Promise<{ success: boolean; message?: string }> {
    try {
        const parsedData = JSON.parse(fileContent);
        await writeDataFile(fileName, parsedData);
        return { success: true };
    } catch (error) {
        console.error(`Failed to import backup file ${fileName}:`, error);
        if (error instanceof SyntaxError) {
            return { success: false, message: 'Invalid JSON format in the uploaded file.' };
        }
        const message = error instanceof Error ? error.message : 'Unknown server error during import.';
        return { success: false, message };
    }
}

// --- Inspection Methods ---

export async function getAllInspectionMethods(): Promise<InspectionMethodObject[]> {
    await initData();
    return allInspectionMethods;
}

export async function addInspectionMethod(name: string, userName: string) {
    const newId = `im-${uuidv4()}`;
    allInspectionMethods.push({ id: newId, name });
    await writeData('inspection-methods.json', allInspectionMethods);
    await createLogEntry({ user: userName, action: 'Create Inspection Method', details: `Created inspection method: ${name}` });
}

export async function updateInspectionMethod(id: string, name: string, userName: string) {
    const method = allInspectionMethods.find(m => m.id === id);
    if (method) {
        method.name = name;
        await writeData('inspection-methods.json', allInspectionMethods);
        await createLogEntry({ user: userName, action: 'Update Inspection Method', details: `Updated inspection method: ${name}` });
    }
}

export async function deleteInspectionMethod(id: string, userName: string) {
    const isUsed = Object.values(allSystems).some(system => system.inspectionMethod === allInspectionMethods.find(m => m.id === id)?.name);
    if (isUsed) {
        throw new Error('This inspection method is in use and cannot be deleted.');
    }
    const methodToDelete = allInspectionMethods.find(m => m.id === id);
    if (methodToDelete) {
        allInspectionMethods = allInspectionMethods.filter(m => m.id !== id);
        await writeData('inspection-methods.json', allInspectionMethods);
        await createLogEntry({ user: userName, action: 'Delete Inspection Method', details: `Deleted inspection method: ${methodToDelete.name}` });
    }
}

// --- Begehungen ---
export async function createBegehung(data: BegehungFormData, userId: string, userName: string) {
    await initData();
    const begehungId = `begehung-${uuidv4()}`;
    const now = new Date().toISOString();

    const newBegehung: Omit<Begehung, 'id' | 'inspector' | 'punkte'> = {
        title: data.title,
        date: data.date.toISOString(),
        inspectorId: userId,
        inspectorName: userName,
        participants: data.participants?.split(',').map(p => p.trim()).filter(p => p) || [],
        createdAt: now,
        updatedAt: now,
    };
    
    allBegehungen[begehungId] = {
        ...newBegehung,
        punkte: []
    };
    
    await writeData('begehungen.json', allBegehungen);
    await createLogEntry({ user: userName, action: 'Create Begehung', details: `Created Begehung: ${data.title}` });
    return allBegehungen[begehungId];
}


export async function updateBegehung(id: string, data: BegehungFormData, userName: string) {
    await initData();
    const existingBegehung = allBegehungen[id];
    if (!existingBegehung) {
        throw new Error("Begehung not found.");
    }
    const now = new Date().toISOString();

    const updatedBegehung = {
        ...existingBegehung,
        title: data.title,
        date: data.date.toISOString(),
        participants: data.participants?.split(',').map(p => p.trim()).filter(p => p) || [],
        updatedAt: now,
    };

    allBegehungen[id] = updatedBegehung;
    await writeData('begehungen.json', allBegehungen);
    await createLogEntry({ user: userName, action: 'Update Begehung', details: `Updated Begehung: ${data.title}` });
    return updatedBegehung;
}

export async function deleteBegehung(id: string, userName: string) {
    await initData();
    const begehung = allBegehungen[id];
    if (!begehung) {
        throw new Error("Begehung not found.");
    }
    delete allBegehungen[id];
    await writeData('begehungen.json', allBegehungen);
    await createLogEntry({ user: userName, action: 'Delete Begehung', details: `Deleted Begehung: ${begehung.title}` });
}


export async function addPunktToBegehung(begehungId: string, punktData: Omit<Punkt, 'id' | 'createdAt' | 'updatedAt'>) {
    await initData();
    const begehung = allBegehungen[begehungId];
    if (!begehung) {
        throw new Error("Begehung not found.");
    }
    const now = new Date().toISOString();
    const newPunkt: Punkt = {
        ...punktData,
        id: `punkt-${uuidv4()}`,
        createdAt: now,
        updatedAt: now,
    };
    if (!begehung.punkte) {
        begehung.punkte = [];
    }
    begehung.punkte.push(newPunkt);
    await writeData('begehungen.json', allBegehungen);
    return newPunkt;
}

export async function updatePunktInBegehung(begehungId: string, punktId: string, punktData: Partial<Punkt>) {
    await initData();
    const begehung = allBegehungen[begehungId];
    if (!begehung || !begehung.punkte) {
        throw new Error("Begehung or Punkte not found.");
    }
    const punktIndex = begehung.punkte.findIndex(p => p.id === punktId);
    if (punktIndex === -1) {
        throw new Error("Punkt not found.");
    }
    const now = new Date().toISOString();
    begehung.punkte[punktIndex] = {
        ...begehung.punkte[punktIndex],
        ...punktData,
        updatedAt: now,
    };
    await writeData('begehungen.json', allBegehungen);
    return begehung.punkte[punktIndex];
}


export async function getAllBegehungen(): Promise<Begehung[]> {
    await initData();
    return Object.entries(allBegehungen).map(([id, begehungData]) => {
        const inspector = allPeople[begehungData.inspectorId] ? { id: begehungData.inspectorId, ...allPeople[begehungData.inspectorId] } : null;
        return {
            id,
            ...begehungData,
            inspector,
        };
    }).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export async function getBegehungById(id: string): Promise<Begehung | undefined> {
    await initData();
    const begehung = allBegehungen[id];
    if (!begehung) return undefined;

    const inspector = allPeople[begehung.inspectorId] ? { id: begehung.inspectorId, ...allPeople[begehung.inspectorId] } : null;
    
    const punkte = (begehung.punkte || []).map(p => {
        return {
            ...p,
            massnahmen: p.massnahmen || [] // Ensure massnahmen array exists
        }
    })
    
    return {
        id,
        ...begehung,
        punkte: punkte,
        inspector,
    };
}

export async function addMassnahmeToPunkt(begehungId: string, punktId: string, data: Omit<Massnahme, 'id'|'begehungId'|'punktId'|'createdAt'|'updatedAt'>, userName: string) {
  const begehung = allBegehungen[begehungId];
  if (!begehung || !begehung.punkte) {
    throw new Error('Begehung not found.');
  }
  const punkt = begehung.punkte.find(p => p.id === punktId);
  if (!punkt) {
    throw new Error('Punkt not found.');
  }
  if (!punkt.massnahmen) {
    punkt.massnahmen = [];
  }
  const massnahmeId = `massnahme-${uuidv4()}`;
  const now = new Date().toISOString();
  const newMassnahme: Massnahme = {
    ...data,
    id: massnahmeId,
    status: 'Offen',
    createdAt: now,
    updatedAt: now,
  }
  punkt.massnahmen.push(newMassnahme);
  await writeData('begehungen.json', allBegehungen);
  await createLogEntry({ user: userName, action: 'Add Massnahme', details: `Added Maßnahme to Punkt ${punktId}` });
}

export async function createFollowUpBegehung(sourceBegehungId: string, userId: string, userName: string): Promise<string> {
    await initData();
    const sourceBegehung = await getBegehungById(sourceBegehungId);
    if (!sourceBegehung) {
        throw new Error('Source inspection not found.');
    }

    const nokPunkte = sourceBegehung.punkte?.filter(p => p.status === 'Nicht OK') || [];
    if (nokPunkte.length === 0) {
        throw new Error('No "Nicht OK" points to create a follow-up for.');
    }

    const newBegehungData: BegehungFormData = {
        title: `Folgebegehung zu: ${sourceBegehung.title}`,
        date: new Date(),
        participants: sourceBegehung.participants.join(', '),
        punkte: [], // will be populated below
    };

    const newBegehung = await createBegehung(newBegehungData, userId, userName);

    for (const punkt of nokPunkte) {
        const massnahmenText = (punkt.massnahmen || [])
            .map(m => `Maßnahme: ${m.description} (Verantw.: ${m.responsiblePerson})`)
            .join('; ');
        
        const newPunktDescription = `[Wirksamkeitsprüfung] Original: ${punkt.description} / ${massnahmenText || 'Keine Maßnahmen definiert'}`;
        
        const newPunkt: Omit<Punkt, 'id'|'createdAt'|'updatedAt'> = {
            description: newPunktDescription,
            status: 'OK', // Default to OK, user changes if not effective
            bemerkung: `Prüfung der Wirksamkeit für Punkt #${sourceBegehung.punkte.indexOf(punkt) + 1} der Begehung vom ${format(new Date(sourceBegehung.date), 'P')}.`,
            photoUrls: [],
            massnahmen: [],
        };
        await addPunktToBegehung(newBegehung.id, newPunkt);
    }
    
    // Re-fetch to ensure all punkte are included in the returned object if needed,
    // but for now, just returning the ID is sufficient for redirection.
    return newBegehung.id;
}
    

    




    

