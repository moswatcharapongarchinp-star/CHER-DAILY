import type {
  ActivityLog,
  Appointment,
  Caregiver,
  ChildProfile,
  MilestoneRecord,
  Preferences,
  RoutineChecklistItem,
  SmartReminder,
  VaccineBookRecord,
} from '../types/baby';

export const IMAGES = {
  babyProm: '/src/assets/images/avatar_baby_prom_1795850921429.jpg',
  toddlerPreem: '/src/assets/images/avatar_toddler_preem_1795850921372.jpg',
  momPloy: '/src/assets/images/avatar_mom_ploy_1795850921839.jpg',
  dadBoy: '/src/assets/images/avatar_dad_boy_1795850921577.jpg',
  doctorWaraporn: '/src/assets/images/avatar_doctor_waraporn_1795850922624.jpg',
  hospitalCampus: '/src/assets/images/hospital_location_card_1795850922438.jpg',
};

export const DEFAULT_BLANK_CHILD: ChildProfile = {
  id: 'default',
  nickname: 'ลูกน้อย',
  fullName: 'ยังไม่ได้ตั้งชื่อโปรไฟล์',
  englishName: 'Baby',
  ageLabel: 'ยังไม่ได้ระบุวัย',
  ageMonths: 6,
  birthDate: '00',
  bloodType: '00',
  allergy: 'ไม่มี',
  hn: '00',
  pediatrician: '00',
  avatarUrl: IMAGES.babyProm,
  weightKg: 0,
  heightCm: 0,
  headCircCm: 0,
  dailyMilkTargetMl: 720,
  dailySleepTargetHours: 14,
  feedingIntervalHours: 3,
  targetPerMealOz: 4,
  mood: 'happy',
};

// Empty initial state as requested
export const INITIAL_CHILDREN: ChildProfile[] = [];
export const INITIAL_LOGS: ActivityLog[] = [];
export const INITIAL_CHECKLIST: RoutineChecklistItem[] = [];
export const INITIAL_APPOINTMENTS: Appointment[] = [];
export const INITIAL_CAREGIVERS: Caregiver[] = [];
export const INITIAL_VACCINE_BOOK: VaccineBookRecord[] = [];
export const INITIAL_MILESTONES: MilestoneRecord[] = [];

export const INITIAL_REMINDERS: SmartReminder[] = [
  {
    id: 'rem-1',
    title: 'รอบนม & อาหารเสริม',
    description: 'แจ้งเตือนตามความถี่และสัดส่วนปริมาณต่อมื้อ',
    enabled: false,
    icon: 'baby_changing_station',
    tone: 'orange',
  },
  {
    id: 'rem-2',
    title: 'รอบเช็กและเปลี่ยนผ้าอ้อม',
    description: 'เตือนทุก 2.5 ชั่วโมง ป้องกันผื่นผ้าอ้อม',
    enabled: false,
    icon: 'wash',
    tone: 'emerald',
  },
  {
    id: 'rem-3',
    title: 'เริ่มกิจวัตรก่อนนอน (Bedtime)',
    description: 'เปิดไฟสลัว & เตรียมเข้านอน',
    enabled: false,
    icon: 'bedtime',
    tone: 'indigo',
  },
  {
    id: 'rem-4',
    title: 'มื้ออาหารเสริมตามวัย',
    description: 'เตือนเวลาอาหารตามช่วงอายุ',
    enabled: false,
    icon: 'restaurant',
    tone: 'amber',
  },
  {
    id: 'rem-5',
    title: 'โหมดห้ามรบกวนกลางดึก',
    description: 'Night Mode (21:00 - 06:00 น.)',
    enabled: false,
    icon: 'nightlight_round',
    tone: 'sky',
  },
];

export const INITIAL_PREFERENCES: Preferences = {
  liquidUnit: 'oz',
  weightUnit: 'kg',
  language: 'th',
  healthSyncEnabled: false,
};
