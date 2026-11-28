import type { ActivityLog, BabyMood, ChildProfile, DiaperVolume, Preferences } from '../types/baby';

export const ML_PER_OZ = 30;

export function getLocalDateIso(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function ozToMl(oz: number): number {
  return Math.round(oz * ML_PER_OZ);
}

export function mlToOz(ml: number): number {
  return Number((ml / ML_PER_OZ).toFixed(1));
}

export function formatVolume(
  mlOrZero: number,
  unit: Preferences['liquidUnit'],
  lang: Preferences['language'],
  explicitOz?: number
): string {
  const oz = explicitOz !== undefined ? explicitOz : mlToOz(mlOrZero);
  const ml = explicitOz !== undefined ? ozToMl(explicitOz) : mlOrZero;
  if (unit === 'oz') {
    const cleanOz = Number.isInteger(oz) ? oz.toString() : oz.toFixed(1);
    return lang === 'en' ? `${cleanOz} oz` : `${cleanOz} ออนซ์`;
  }
  return lang === 'en' ? `${ml} ml` : `${ml} มล.`;
}

export function formatWeight(
  kg: number,
  unit: Preferences['weightUnit'],
  lang: Preferences['language']
): string {
  if (unit === 'lbs') {
    const lbs = (kg * 2.20462).toFixed(1);
    return `${lbs} lbs`;
  }
  return lang === 'en' ? `${kg.toFixed(2)} kg` : `${kg.toFixed(2)} กก.`;
}

export function formatTimer(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => n.toString().padStart(2, '0');
  if (hrs > 0) {
    return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatDurationThai(minutes: number, lang: Preferences['language']): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (lang === 'en') {
    if (h > 0 && m > 0) return `${h}h ${m}m`;
    if (h > 0) return `${h}h`;
    return `${m}m`;
  }
  if (h > 0 && m > 0) return `${h} ชม. ${m} นาที`;
  if (h > 0) return `${h} ชม.`;
  return `${m} นาที`;
}

export function formatDiaperVolumeLabel(vol: DiaperVolume | undefined, lang: Preferences['language']): string {
  if (!vol) return '';
  if (lang === 'en') {
    return vol === 'light' ? 'Light' : vol === 'moderate' ? 'Moderate' : 'Heavy';
  }
  return vol === 'light' ? 'ปริมาณน้อย' : vol === 'moderate' ? 'ปริมาณปานกลาง' : 'ปริมาณมาก';
}

export const MOOD_OPTIONS: { value: BabyMood; emoji: string; labelTh: string; labelEn: string }[] = [
  { value: 'happy', emoji: '🥰', labelTh: 'ยิ้มแย้ม ร่าเริง', labelEn: 'Happy & Cheerful' },
  { value: 'calm', emoji: '😌', labelTh: 'สงบ สบายตัว', labelEn: 'Calm & Content' },
  { value: 'sleepy', emoji: '😴', labelTh: 'ง่วงนอน', labelEn: 'Sleepy' },
  { value: 'fussy', emoji: '🥺', labelTh: 'งอแง / ต้องการดูแล', labelEn: 'Fussy' },
];

export function getCurrentTimeHHMM(): string {
  const now = new Date();
  const hh = now.getHours().toString().padStart(2, '0');
  const mm = now.getMinutes().toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

export function parseLogTimestamp(dateIso: string, timeHHMM: string): number {
  const [y, m, d] = dateIso.split('-').map(Number);
  const [hh, mm] = timeHHMM.split(':').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0).getTime();
}

export function formatTimeFromMs(ms: number): string {
  const d = new Date(ms);
  const hh = d.getHours().toString().padStart(2, '0');
  const mm = d.getMinutes().toString().padStart(2, '0');
  return `${hh}:${mm}`;
}

export interface NextFeedingSchedule {
  hasData: boolean;
  lastFeedTimeLabel: string;
  lastFeedDateIso: string;
  nextFeedTimeLabel: string;
  nextFeedTimestamp: number | null;
  majorFeedTimeLabel: string;
  majorFeedTimestamp: number | null;
  isProportionalEarly: boolean;
  cycleConsumedOz: number;
  targetPerMealOz: number;
  intervalHours: number;
  progressPct: number;
}

/**
 * Calculates next feeding time from chronological milk feeding logs:
 * - Anchors at the first milk feeding of the current cycle (T0).
 * - Major meal time = T0 + intervalHours.
 * - Accumulates all milk oz in [T0, majorNextTime).
 * - If accumulated oz < targetPerMealOz:
 *     nextTime = T0 + intervalMinutes * (cycleOz / targetPerMealOz) (capped at majorNextTime)
 *     while preserving majorFeedTimeLabel (e.g. 15:30 น. (รอบใหญ่ 17:00 น.)).
 * - If accumulated oz >= targetPerMealOz:
 *     nextTime = majorNextTime, progressPct = 100.
 */
export function computeNextFeedingSchedule(
  logs: ActivityLog[],
  child: ChildProfile
): NextFeedingSchedule {
  const intervalHours = child.feedingIntervalHours > 0 ? child.feedingIntervalHours : 3;
  const targetOz = child.targetPerMealOz > 0 ? child.targetPerMealOz : 4;
  const intervalMs = intervalHours * 60 * 60 * 1000;

  const milkLogs = logs
    .filter((l) => l.childId === child.id && l.type === 'feeding' && ((l.milkOz ?? 0) > 0 || (l.milkMl ?? 0) > 0))
    .map((l) => ({
      log: l,
      ts: parseLogTimestamp(l.dateIso, l.time),
      oz: l.milkOz !== undefined ? l.milkOz : mlToOz(l.milkMl || 0),
    }))
    .sort((a, b) => a.ts - b.ts);

  if (milkLogs.length === 0) {
    return {
      hasData: false,
      lastFeedTimeLabel: '00:00',
      lastFeedDateIso: '',
      nextFeedTimeLabel: '00:00',
      nextFeedTimestamp: null,
      majorFeedTimeLabel: '00:00',
      majorFeedTimestamp: null,
      isProportionalEarly: false,
      cycleConsumedOz: 0,
      targetPerMealOz: targetOz,
      intervalHours,
      progressPct: 0,
    };
  }

  // Group into cycles starting from anchor meal
  let anchorTs = milkLogs[0].ts;
  let cycleOz = 0;

  for (const item of milkLogs) {
    const majorEnd = anchorTs + intervalMs;
    if (item.ts >= majorEnd || (cycleOz >= targetOz && item.ts > anchorTs)) {
      // Start a fresh cycle if past the major meal boundary OR previous cycle already satisfied target
      anchorTs = item.ts;
      cycleOz = item.oz;
    } else {
      cycleOz += item.oz;
    }
  }

  const latest = milkLogs[milkLogs.length - 1];
  const majorNextTs = anchorTs + intervalMs;
  const ratio = Math.min(1, cycleOz / targetOz);
  const progressPct = Math.min(100, Math.round(ratio * 100));

  let nextTs = majorNextTs;
  let isProportionalEarly = false;

  if (cycleOz < targetOz) {
    const proportionalMs = Math.max(15 * 60 * 1000, Math.round(intervalMs * ratio));
    const candidateTs = anchorTs + proportionalMs;
    if (candidateTs < majorNextTs) {
      nextTs = candidateTs;
      isProportionalEarly = true;
    }
  }

  return {
    hasData: true,
    lastFeedTimeLabel: latest.log.time,
    lastFeedDateIso: latest.log.dateIso,
    nextFeedTimeLabel: formatTimeFromMs(nextTs),
    nextFeedTimestamp: nextTs,
    majorFeedTimeLabel: formatTimeFromMs(majorNextTs),
    majorFeedTimestamp: majorNextTs,
    isProportionalEarly,
    cycleConsumedOz: Number(cycleOz.toFixed(1)),
    targetPerMealOz: targetOz,
    intervalHours,
    progressPct,
  };
}

export interface FussyInsight {
  id: string;
  likelihood: 'high' | 'medium' | 'low';
  title: string;
  reason: string;
  action: string;
  icon: string;
  tone: 'secondary' | 'primary' | 'tertiary' | 'amber' | 'error';
}

export function analyzeFussyReasons(
  logs: ActivityLog[],
  child: ChildProfile,
  schedule: NextFeedingSchedule,
  selectedCues: string[] = []
): FussyInsight[] {
  const insights: FussyInsight[] = [];
  const todayIso = getLocalDateIso(0);
  const nowMs = Date.now();

  const childLogs = logs
    .filter((l) => l.childId === child.id)
    .map((l) => ({ log: l, ts: parseLogTimestamp(l.dateIso, l.time) }))
    .sort((a, b) => b.ts - a.ts);

  // 1. Check Feeding / Hunger
  if (schedule.hasData && schedule.nextFeedTimestamp) {
    const minsToNext = Math.round((schedule.nextFeedTimestamp - nowMs) / 60000);
    if (schedule.isProportionalEarly && schedule.cycleConsumedOz < schedule.targetPerMealOz) {
      insights.push({
        id: 'hungry-partial',
        likelihood: minsToNext <= 20 ? 'high' : 'medium',
        title: 'อาจยังกินนมไม่อิ่มจากมื้อล่าสุด',
        reason: `มื้อล่าสุดทานได้ ${schedule.cycleConsumedOz} จากเป้าหมาย ${schedule.targetPerMealOz} ออนซ์ ระบบเลื่อนรอบถัดไปเร็วขึ้นเป็น ${schedule.nextFeedTimeLabel} น. (รอบใหญ่ ${schedule.majorFeedTimeLabel} น.)`,
        action: `ลองป้อนนมเสริมอีก ${(schedule.targetPerMealOz - schedule.cycleConsumedOz).toFixed(1)} ออนซ์ หรืออุ้มเรอตรวจลมในท้อง`,
        icon: 'water_drop',
        tone: 'secondary',
      });
    } else if (minsToNext <= 15) {
      insights.push({
        id: 'hungry-due',
        likelihood: 'high',
        title: 'ถึงเวลาหิวนมรอบถัดไปแล้ว',
        reason: `ใกล้หรือเลยเวลาให้นมรอบ ${schedule.nextFeedTimeLabel} น. (ความถี่ทุก ${schedule.intervalHours} ชม.)`,
        action: 'เตรียมนมให้พร้อมตามปริมาณปกติ',
        icon: 'schedule',
        tone: 'secondary',
      });
    }
  } else if (selectedCues.includes('sucking')) {
    insights.push({
      id: 'cue-hungry',
      likelihood: 'high',
      title: 'มีสัญญาณว่าน้องกำลังหิว',
      reason: 'สังเกตพบอาการดูดมือหรือหันหาจุกนม (ยังไม่มีข้อมูลนมล่าสุดในระบบ)',
      action: 'ลองให้นมหรืออาหารตามวัย และบันทึกปริมาณเพื่อคำนวณรอบถัดไป',
      icon: 'water_drop',
      tone: 'secondary',
    });
  }

  // 2. Check Diaper Fullness
  const lastDiaper = childLogs.find((x) => x.log.type === 'diaper');
  const recentMilkCount = childLogs.filter(
    (x) => x.log.type === 'feeding' && nowMs - x.ts < 4 * 3600 * 1000
  ).length;

  if (lastDiaper) {
    const hoursSinceDiaper = (nowMs - lastDiaper.ts) / 3600000;
    if (hoursSinceDiaper >= 2.5 || (hoursSinceDiaper >= 1.5 && lastDiaper.log.diaperVolume === 'heavy')) {
      insights.push({
        id: 'diaper-check',
        likelihood: hoursSinceDiaper >= 3 ? 'high' : 'medium',
        title: 'แพมเพิร์สอาจเต็มหรืออับชื้น',
        reason: `เปลี่ยนผ้าอ้อมล่าสุดผ่านมาแล้ว ${hoursSinceDiaper.toFixed(1)} ชม. (${lastDiaper.log.time} น.)`,
        action: 'ตรวจเช็กความเปียกชื้นและรอยแดงบริเวณก้นน้อง',
        icon: 'baby_changing_station',
        tone: 'primary',
      });
    }
  } else if (recentMilkCount > 0) {
    insights.push({
      id: 'diaper-missing',
      likelihood: 'medium',
      title: 'ยังไม่มีบันทึกการเปลี่ยนผ้าอ้อมหลังให้นม',
      reason: `มีการให้นม ${recentMilkCount} ครั้งในช่วง 4 ชม. ที่ผ่านมา แต่ยังไม่มีบันทึกผ้าอ้อม`,
      action: 'ลองตรวจดูว่าแพมเพิร์สเต็มหรือมีอุจจาระหรือไม่',
      icon: 'baby_changing_station',
      tone: 'primary',
    });
  }

  // 3. Check Sleep / Overtiredness
  const todaySleepLogs = childLogs.filter(
    (x) => x.log.dateIso === todayIso && (x.log.type === 'sleep' || x.log.type === 'wake')
  );
  const totalSleepMins = todaySleepLogs.reduce((s, x) => s + (x.log.durationMinutes || 0), 0);
  const lastSleep = childLogs.find((x) => x.log.type === 'sleep' || x.log.type === 'wake');

  if (lastSleep) {
    const awakeHours = (nowMs - lastSleep.ts) / 3600000;
    if (awakeHours >= 2.5 || selectedCues.includes('yawning')) {
      insights.push({
        id: 'sleep-overtired',
        likelihood: awakeHours >= 3 || selectedCues.includes('yawning') ? 'high' : 'medium',
        title: 'น้องอาจง่วงนอน / ตื่นนานเกินช่วงงีบ',
        reason: `ตื่นต่อเนื่องมาแล้ว ${awakeHours.toFixed(1)} ชม. (นอนสะสมวันนี้ ${Math.floor(totalSleepMins / 60)} ชม. ${totalSleepMins % 60} น.)`,
        action: 'พาเข้าห้องไฟสลัว เปิดเสียง White Noise หรืออุ้มกล่อมให้นอนงีบ',
        icon: 'bedtime',
        tone: 'tertiary',
      });
    }
  } else if (selectedCues.includes('yawning')) {
    insights.push({
      id: 'cue-sleep',
      likelihood: 'high',
      title: 'น้องแสดงสัญญาณง่วงนอน',
      reason: 'ขยี้ตา หาว หรือซบไหล่',
      action: 'ลดสิ่งเร้าและจัดบรรยากาศเงียบสงบเพื่อนอนหลับ',
      icon: 'bedtime',
      tone: 'tertiary',
    });
  }

  // 4. Check Fever / Discomfort / Colic
  const lastMed = childLogs.find((x) => x.log.type === 'med');
  if ((lastMed?.log.temperatureC && lastMed.log.temperatureC >= 37.5) || selectedCues.includes('warm')) {
    insights.push({
      id: 'fever-alert',
      likelihood: 'high',
      title: 'เฝ้าระวังอาการตัวร้อน / ไม่สบายตัว',
      reason:
        lastMed?.log.temperatureC && lastMed.log.temperatureC >= 37.5
          ? `บันทึกล่าสุดมีอุณหภูมิ ${lastMed.log.temperatureC.toFixed(1)}°C`
          : 'สังเกตพบอาการตัวอุ่นผิดปกติ',
      action: 'วัดอุณหภูมิซ้ำ เช็ดตัวด้วยน้ำอุณหภูมิห้อง และสังเกตอาการซึมหรือผื่น',
      icon: 'thermostat',
      tone: 'error',
    });
  }

  if (selectedCues.includes('gas')) {
    insights.push({
      id: 'gas-colic',
      likelihood: 'high',
      title: 'อาจมีลมในท้อง / แน่นท้องหลังทานนม',
      reason: 'สังเกตพบอาการบิดตัว ถีบขา หรือร้องหลังทานนม',
      action: 'อุ้มพาดบ่าลูบหลังให้เรอ หรือทำท่าปั่นจักรยานอากาศเบาๆ นวดท้องตามเข็มนาฬิกา',
      icon: 'healing',
      tone: 'amber',
    });
  }

  return insights;
}

export const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

export const EN_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const THAI_SHORT_MONTHS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

export interface RealtimeAgeInfo {
  hasValidBirthDate: boolean;
  years: number;
  months: number;
  totalMonths: number;
  days: number;
  totalDays: number;
  ageLabel: string;
  formattedBirthDate: string;
}

export function isValidIsoBirthDate(birthDate?: string): boolean {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate.trim())) return false;
  const [y, m, d] = birthDate.trim().split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function formatBirthDateDisplay(
  birthDate: string | undefined,
  lang: Preferences['language']
): string {
  if (!isValidIsoBirthDate(birthDate)) return '';
  const [y, m, d] = birthDate!.trim().split('-').map(Number);
  if (lang === 'en') {
    return `${d} ${EN_MONTHS[m - 1]} ${y}`;
  }
  return `${d} ${THAI_SHORT_MONTHS[m - 1]} ${y + 543}`;
}

export function calculateRealtimeAge(
  birthDate: string | undefined,
  lang: Preferences['language'],
  fallbackLabel = 'ยังไม่ได้ระบุวัย',
  fallbackMonths = 6,
  referenceIso?: string
): RealtimeAgeInfo {
  if (!isValidIsoBirthDate(birthDate)) {
    return {
      hasValidBirthDate: false,
      years: Math.floor(fallbackMonths / 12),
      months: fallbackMonths % 12,
      totalMonths: fallbackMonths,
      days: 0,
      totalDays: fallbackMonths * 30,
      ageLabel: fallbackLabel,
      formattedBirthDate: '',
    };
  }

  const [by, bm, bd] = birthDate!.trim().split('-').map(Number);
  const refIso = referenceIso || getLocalDateIso(0);
  const [ny, nm, nd] = refIso.split('-').map(Number);

  const birthUtc = Date.UTC(by, bm - 1, bd);
  const nowUtc = Date.UTC(ny, nm - 1, nd);
  const formattedBirthDate = formatBirthDateDisplay(birthDate, lang);

  if (birthUtc > nowUtc) {
    return {
      hasValidBirthDate: true,
      years: 0,
      months: 0,
      totalMonths: 0,
      days: 0,
      totalDays: 0,
      ageLabel: lang === 'en' ? 'Newborn' : 'แรกเกิด',
      formattedBirthDate,
    };
  }

  const totalDays = Math.floor((nowUtc - birthUtc) / 86400000);
  let totalMonths = (ny - by) * 12 + (nm - bm);
  let days = nd - bd;

  if (days < 0) {
    totalMonths -= 1;
    const daysInPrevMonth = new Date(ny, nm - 1, 0).getDate();
    days = Math.max(0, daysInPrevMonth - bd) + nd;
  }

  totalMonths = Math.max(0, totalMonths);
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;

  let ageLabel: string;
  if (totalMonths === 0) {
    if (totalDays === 0) {
      ageLabel = lang === 'en' ? 'Newborn (Today)' : 'แรกเกิด (วันนี้)';
    } else {
      ageLabel = lang === 'en' ? `${totalDays} ${totalDays === 1 ? 'day' : 'days'}` : `${totalDays} วัน`;
    }
  } else if (totalMonths < 24) {
    if (lang === 'en') {
      ageLabel = days > 0 ? `${totalMonths} mo ${days} d` : `${totalMonths} mo`;
    } else {
      ageLabel = days > 0 ? `${totalMonths} เดือน ${days} วัน` : `${totalMonths} เดือน`;
    }
  } else {
    if (lang === 'en') {
      ageLabel =
        months > 0 ? `${totalMonths} mo (${years}y ${months}m)` : `${totalMonths} mo (${years}y)`;
    } else {
      ageLabel =
        months > 0
          ? `${totalMonths} เดือน (${years} ปี ${months} ด.)`
          : `${totalMonths} เดือน (${years} ปี)`;
    }
  }

  return {
    hasValidBirthDate: true,
    years,
    months,
    totalMonths,
    days,
    totalDays,
    ageLabel: ageLabel.slice(0, 60),
    formattedBirthDate,
  };
}

export function hydrateChildRealtimeAge(
  child: ChildProfile,
  lang: Preferences['language'],
  referenceIso?: string
): ChildProfile {
  if (!isValidIsoBirthDate(child.birthDate)) return child;
  const info = calculateRealtimeAge(
    child.birthDate,
    lang,
    child.ageLabel,
    child.ageMonths,
    referenceIso
  );
  return {
    ...child,
    ageLabel: info.ageLabel,
    ageMonths: info.totalMonths,
  };
}
