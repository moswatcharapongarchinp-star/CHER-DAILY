export type NavTab =
  | 'dashboard'
  | 'activity-logs'
  | 'insights'
  | 'schedule'
  | 'appointment-details'
  | 'settings';

export type InsightsSubTab = 'charts' | 'milestones' | 'vaccines';

export type ActivityType = 'feeding' | 'diaper' | 'sleep' | 'med' | 'wake';

export type FeedingKind = 'milk' | 'solid' | 'both';

export type DiaperVolume = 'light' | 'moderate' | 'heavy';

export type SleepLogMode = 'timer' | 'manual';

export type CaregiverRole = 'mom' | 'dad' | 'grandma';

export type BabyMood = 'happy' | 'calm' | 'sleepy' | 'fussy';

export interface ChildProfile {
  id: string;
  nickname: string;
  fullName: string;
  englishName: string;
  ageLabel: string;
  ageMonths: number;
  birthDate: string;
  bloodType: string;
  allergy: string;
  hn: string;
  pediatrician: string;
  avatarUrl: string;
  weightKg: number;
  heightCm: number;
  headCircCm: number;
  dailyMilkTargetMl: number;
  dailySleepTargetHours: number;
  feedingIntervalHours: number;
  targetPerMealOz: number;
  mood: BabyMood;
}

export interface ActivityLog {
  id: string;
  childId: string;
  dateIso: string; // YYYY-MM-DD
  time: string; // HH:mm
  endTime?: string;
  type: ActivityType;
  title: string;
  description: string;
  caregiver: string;
  caregiverRole: CaregiverRole;
  createdByUid?: string;
  // Feeding & Food fields
  feedingKind?: FeedingKind;
  milkOz?: number;
  milkMl?: number;
  foodDescription?: string;
  foodAmount?: string;
  durationMinutes?: number;
  // Diaper fields
  diaperType?: 'wet' | 'dirty' | 'both';
  diaperVolume?: DiaperVolume;
  // Sleep fields
  sleepMode?: SleepLogMode;
  // Med/Temp fields
  temperatureC?: number;
  periodTag?: 'morning' | 'afternoon';
}

export interface RoutineChecklistItem {
  id: string;
  childId: string;
  title: string;
  subtitle: string;
  status: 'completed' | 'in_progress' | 'pending';
  targetMinutes?: number;
  elapsedMinutes?: number;
}

export type AppointmentCategory = 'vaccine' | 'checkup' | 'class' | 'family';

export interface AppointmentVaccine {
  id: string;
  name: string;
  doseBadge: string;
  routeBadge: string;
  description: string;
  icon: string;
  tone: 'primary' | 'secondary' | 'tertiary';
}

export interface PreVisitItem {
  id: string;
  title: string;
  subtitle: string;
  checked: boolean;
  icon: string;
}

export interface DoctorQuestion {
  id: string;
  text: string;
  category: string;
  answered: boolean;
  answerText?: string;
  note?: string;
}

export interface AppointmentAssessment {
  weightKg: number;
  weightDelta: string;
  weightPercentile: string;
  heightCm: number;
  heightDelta: string;
  heightPercentile: string;
  headCircCm: number;
  headDelta: string;
  headPercentile: string;
  doctorNote: string;
  milestones: string[];
}

export interface Appointment {
  id: string;
  childId: string;
  code: string;
  title: string;
  subtitle: string;
  category: AppointmentCategory;
  dateIso: string; // YYYY-MM-DD
  thaiDateLabel: string;
  shortDateLabel: string;
  timeRange: string;
  startTime: string;
  clinicName: string;
  clinicLocation: string;
  doctorName: string;
  doctorRole: string;
  doctorPhone: string;
  status: 'confirmed' | 'upcoming' | 'completed';
  reminderSet: boolean;
  vaccines: AppointmentVaccine[];
  checklist: PreVisitItem[];
  questions: DoctorQuestion[];
  assessment?: AppointmentAssessment;
}

export interface SmartReminder {
  id: string;
  title: string;
  description: string;
  enabled: boolean;
  icon: string;
  tone: 'orange' | 'emerald' | 'indigo' | 'amber' | 'sky';
}

export interface Caregiver {
  id: string;
  name: string;
  roleLabel: string;
  email?: string;
  contactOrNote: string;
  accessLevel: 'Owner' | 'Full Access' | 'Helper';
  avatarUrl?: string;
  online: boolean;
}

export interface FamilyMemberProfile {
  uid: string;
  displayName: string;
  email?: string;
  roleLabel: string;
  accessLevel: 'Owner' | 'Full Access' | 'Helper';
  photoURL?: string;
  inviteCode?: string;
}

export interface VaccineBookRecord {
  id: string;
  ageStage: string;
  vaccineName: string;
  protection: string;
  completed: boolean;
  dateGiven?: string;
}

export interface MilestoneRecord {
  id: string;
  domain: 'gross_motor' | 'fine_motor' | 'language' | 'social';
  domainLabel: string;
  title: string;
  ageTarget: string;
  achieved: boolean;
}

export interface Preferences {
  liquidUnit: 'ml' | 'oz';
  weightUnit: 'kg' | 'lbs';
  language: 'th' | 'en';
  healthSyncEnabled: boolean;
}
