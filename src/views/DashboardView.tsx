import React, { useMemo, useState } from 'react';
import { useBaby } from '../context/BabyContext';
import { getStageForAgeMonths } from '../data/ageCareGuide';
import type { ActivityType } from '../types/baby';
import {
  formatDiaperVolumeLabel,
  formatDurationThai,
  formatTimer,
  formatVolume,
  getLocalDateIso,
  mlToOz,
  MOOD_OPTIONS,
} from '../utils/formatters';

export function DashboardView() {
  const {
    hasProfile,
    activeChild,
    setChildMood,
    updateFeedingTarget,
    logs,
    openEditLog,
    deleteLog,
    checklist,
    toggleChecklistItem,
    addChecklistItem,
    incrementTummyTime,
    setQuickLogModal,
    setFussyModalOpen,
    setAgeGuideModalOpen,
    feedingSchedule,
    sleepTimer,
    preferences,
    setActiveTab,
    caregivers,
    familyMembers,
    showToast,
  } = useBaby();

  const todayIso = getLocalDateIso(0);
  const yesterdayIso = getLocalDateIso(-1);

  const [selectedDateIso, setSelectedDateIso] = useState<string>(todayIso);
  const [timelineFilter, setTimelineFilter] = useState<'all' | ActivityType>('all');
  const [moodMenuOpen, setMoodMenuOpen] = useState(false);
  const [newTaskOpen, setNewTaskOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskTime, setNewTaskTime] = useState('18:00 น.');

  // Feeding Frequency & Target Modal
  const [feedConfigOpen, setFeedConfigOpen] = useState(false);
  const [intervalInput, setIntervalInput] = useState(String(activeChild.feedingIntervalHours || 3));
  const [targetOzInput, setTargetOzInput] = useState(String(activeChild.targetPerMealOz || 4));

  const isEn = preferences.language === 'en';

  const dayLogs = useMemo(
    () =>
      logs
        .filter((l) => l.childId === activeChild.id && l.dateIso === selectedDateIso)
        .sort((a, b) => b.time.localeCompare(a.time)),
    [logs, activeChild.id, selectedDateIso]
  );

  const filteredTimelineLogs = useMemo(() => {
    if (timelineFilter === 'all') return dayLogs;
    return dayLogs.filter((l) => l.type === timelineFilter);
  }, [dayLogs, timelineFilter]);

  const childChecklist = useMemo(
    () => checklist.filter((c) => c.childId === activeChild.id),
    [checklist, activeChild.id]
  );

  const completedChecklistCount = childChecklist.filter((c) => c.status === 'completed').length;

  // Dynamic metrics computed strictly from real logs (empty = 0)
  const feedingLogs = dayLogs.filter((l) => l.type === 'feeding');
  const lastFeeding = feedingLogs[0];
  const totalMilkMl = feedingLogs.reduce((acc, l) => acc + (l.milkMl || 0), 0);
  const totalMilkOz = feedingLogs.reduce(
    (acc, l) => acc + (l.milkOz !== undefined ? l.milkOz : l.milkMl ? mlToOz(l.milkMl) : 0),
    0
  );
  const solidMealCount = feedingLogs.filter(
    (l) => l.feedingKind === 'solid' || l.feedingKind === 'both' || Boolean(l.foodDescription)
  ).length;
  const morningMilkMl = feedingLogs
    .filter((l) => l.periodTag === 'morning' || l.time < '12:00')
    .reduce((acc, l) => acc + (l.milkMl || 0), 0);
  const afternoonMilkMl = Math.max(0, totalMilkMl - morningMilkMl);
  const dailyTargetMl = activeChild.dailyMilkTargetMl > 0 ? activeChild.dailyMilkTargetMl : 720;
  const milkPct = Math.min(100, Math.round((totalMilkMl / dailyTargetMl) * 100));

  const diaperLogs = dayLogs.filter((l) => l.type === 'diaper');
  const lastDiaper = diaperLogs[0];
  const wetCount = diaperLogs.filter((l) => l.diaperType === 'wet' || l.diaperType === 'both').length;
  const dirtyCount = diaperLogs.filter((l) => l.diaperType === 'dirty' || l.diaperType === 'both').length;

  const sleepLogs = dayLogs.filter((l) => l.type === 'sleep' || l.type === 'wake');
  const lastSleep = sleepLogs[0];
  const totalSleepMins = sleepLogs.reduce((acc, l) => acc + (l.durationMinutes || 0), 0);
  const sleepTargetMins = (activeChild.dailySleepTargetHours || 14) * 60;
  const sleepPct = Math.min(100, Math.round((totalSleepMins / sleepTargetMins) * 100));

  const currentMood = MOOD_OPTIONS.find((m) => m.value === activeChild.mood) || MOOD_OPTIONS[0];

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    addChecklistItem(newTaskTitle.trim(), `กำหนดเวลาประมาณ ${newTaskTime}`);
    setNewTaskTitle('');
    setNewTaskOpen(false);
  };

  const handleSaveFeedConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const hours = parseFloat(intervalInput) || 3;
    const oz = parseFloat(targetOzInput) || 4;
    updateFeedingTarget(hours, oz);
    setFeedConfigOpen(false);
  };

  return (
    <div className="flex flex-col w-full pb-8">
      {/* TOP GREETING & CONTEXT BAR */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-primary">
            <span className="inline-flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[16px]">event_note</span>
              <span>{isEn ? 'Daily Care Log' : 'บันทึกประจำวัน · Daily Log'}</span>
            </span>
            {!hasProfile && (
              <>
                <span aria-hidden="true" className="text-outline">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="text-[11px] font-bold text-secondary hover:underline cursor-pointer"
                >
                  + ตั้งชื่อโปรไฟล์ลูกน้อย
                </button>
              </>
            )}
          </div>
          <h1 className="text-[22px] sm:text-[26px] text-on-surface font-extrabold tracking-tight leading-snug">
            {hasProfile
              ? isEn
                ? `Today with ${activeChild.nickname}`
                : `บันทึกวันนี้ของ${activeChild.nickname}`
              : isEn
                ? 'Welcome to LittleSteps'
                : 'บันทึกกิจวัตรลูกน้อย 🌸'}{' '}
            {hasProfile && (
              <span className="font-normal text-on-surface-variant text-[15px] sm:text-[16px] block sm:inline sm:ml-1">
                ({activeChild.ageLabel})
              </span>
            )}
          </h1>
        </div>

        {/* Date selector, Fussy Mode & Mood Selector */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center bg-surface-container-lowest border border-outline-variant/40 rounded-full p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setSelectedDateIso(todayIso)}
              className={`text-[12px] font-semibold px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap cursor-pointer ${
                selectedDateIso === todayIso
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {isEn ? 'Today' : 'วันนี้'}
            </button>
            <button
              type="button"
              onClick={() => setSelectedDateIso(yesterdayIso)}
              className={`text-[12px] font-semibold px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap cursor-pointer ${
                selectedDateIso === yesterdayIso
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {isEn ? 'Yesterday' : 'เมื่อวาน'}
            </button>
            <input
              type="date"
              value={selectedDateIso}
              onChange={(e) => e.target.value && setSelectedDateIso(e.target.value)}
              aria-label="เลือกดูวันที่ย้อนหลัง"
              className="text-[11px] font-semibold text-on-surface bg-transparent px-2 py-1 rounded-full outline-none cursor-pointer tabular-nums"
            />
          </div>

          {/* Mood Indicator Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMoodMenuOpen((v) => !v)}
              className="flex items-center gap-2 bg-[#FFFDF2] border border-amber-200/80 px-3.5 py-1.5 rounded-full shadow-xs hover:border-amber-300 transition-colors cursor-pointer"
            >
              <span className="text-xl leading-none">{currentMood.emoji}</span>
              <div className="flex flex-col text-left">
                <span className="text-[10px] text-amber-800/80 font-semibold leading-tight">
                  {isEn ? 'Current Mood' : 'อารมณ์ตอนนี้น้อง'}
                </span>
                <span className="text-[12px] text-on-surface font-bold leading-tight whitespace-nowrap">
                  {isEn ? currentMood.labelEn : currentMood.labelTh}
                </span>
              </div>
              <span className="material-symbols-outlined text-[15px] text-amber-700">expand_more</span>
            </button>

            {moodMenuOpen && (
              <div className="absolute right-0 top-full mt-2 w-56 bg-pure-card border border-outline-variant/40 rounded-2xl shadow-xl p-1.5 z-40">
                {MOOD_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setChildMood(opt.value);
                      setMoodMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left text-[13px] font-medium transition-colors cursor-pointer ${
                      opt.value === activeChild.mood
                        ? 'bg-amber-50 text-amber-900 font-bold'
                        : 'hover:bg-surface-container-low text-on-surface'
                    }`}
                  >
                    <span className="text-lg">{opt.emoji}</span>
                    <span>{isEn ? opt.labelEn : opt.labelTh}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4 REAL-TIME METRICS BENTO CARDS */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-7">
        {/* Card 1: Next Feeding & Proportional Ounce Progress Bar */}
        <div className="bg-surface-container-lowest rounded-2xl p-4 border border-secondary-fixed/60 shadow-[0_6px_20px_-4px_rgba(253,136,99,0.08)] flex flex-col justify-between relative overflow-hidden group hover:border-secondary transition-all">
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-secondary-fixed/30 pointer-events-none" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-[11px] text-secondary font-bold tracking-wide">
                <span className="material-symbols-outlined text-[18px] text-secondary">
                  water_drop
                </span>
                {isEn ? 'Next Feeding' : 'รอบให้นม & อาหารล่าสุด'}
              </span>
              <button
                type="button"
                onClick={() => {
                  setIntervalInput(String(activeChild.feedingIntervalHours || 3));
                  setTargetOzInput(String(activeChild.targetPerMealOz || 4));
                  setFeedConfigOpen(true);
                }}
                className="text-[11px] font-bold text-secondary bg-[#FFF2EC] hover:bg-secondary-fixed/60 px-2 py-0.5 rounded-full flex items-center gap-0.5 cursor-pointer"
                title="ตั้งค่าความถี่และปริมาณต่อมื้อ"
              >
                <span className="material-symbols-outlined text-[13px]">tune</span>
                <span className="tabular-nums">
                  ทุก {feedingSchedule.intervalHours} ชม.
                </span>
              </button>
            </div>

            {feedingSchedule.hasData ? (
              <>
                <div className="flex items-baseline flex-wrap gap-x-1.5 leading-tight mb-1 tabular-nums">
                  <span className="text-[11px] font-semibold text-on-surface-variant">รอบถัดไป</span>
                  <span className="text-[22px] text-secondary font-extrabold">
                    {feedingSchedule.nextFeedTimeLabel}
                  </span>
                  <span className="text-[12px] text-secondary font-bold">น.</span>
                  {feedingSchedule.isProportionalEarly && (
                    <span className="text-[11px] font-bold text-on-surface-variant">
                      (รอบใหญ่ {feedingSchedule.majorFeedTimeLabel} น.)
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-on-surface-variant leading-relaxed line-clamp-1">
                  {lastFeeding
                    ? `ล่าสุด ${lastFeeding.time} น. · ${lastFeeding.description}`
                    : `มื้อล่าสุด ${feedingSchedule.lastFeedTimeLabel} น.`}
                </p>
              </>
            ) : (
              <>
                <div className="text-[20px] text-on-surface font-extrabold leading-tight mb-1 tabular-nums">
                  00:00 <span className="text-[12px] text-outline font-normal">น.</span>
                </div>
                <p className="text-[12px] text-on-surface-variant leading-relaxed">
                  {lastFeeding
                    ? lastFeeding.description
                    : `ยังไม่มีบันทึก · เป้าหมาย ${feedingSchedule.targetPerMealOz} ออนซ์/มื้อ`}
                </p>
              </>
            )}
          </div>

          {/* Ounce Progress Bar per cycle */}
          <div className="relative z-10 mt-3 flex flex-col gap-1.5 bg-[#FFF8F5] border border-secondary-fixed/50 px-2.5 py-2 rounded-xl">
            <div className="flex items-center justify-between text-[11px] tabular-nums">
              <span className="text-on-surface-variant font-medium">
                มื้อนี้ได้ {feedingSchedule.cycleConsumedOz} / {feedingSchedule.targetPerMealOz} ออนซ์
              </span>
              <span className="text-secondary font-extrabold">{feedingSchedule.progressPct}%</span>
            </div>
            <div className="w-full bg-pure-card h-2 rounded-full overflow-hidden border border-secondary-fixed/40">
              <div
                className="bg-gradient-to-r from-secondary-container to-secondary h-full rounded-full transition-all duration-500"
                style={{ width: `${feedingSchedule.progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 2: Last Diaper */}
        <div className="bg-surface-container-lowest rounded-2xl p-4 border border-primary-fixed/70 shadow-[0_6px_20px_-4px_rgba(6,214,160,0.08)] flex flex-col justify-between relative overflow-hidden group hover:border-primary transition-all">
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-primary-fixed/30 pointer-events-none" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-[11px] text-primary font-bold tracking-wide">
                <span className="material-symbols-outlined text-[18px] text-primary">
                  baby_changing_station
                </span>
                {isEn ? 'Last Diaper' : 'ผ้าอ้อมล่าสุด'}
              </span>
              {lastDiaper?.diaperVolume && (
                <span className="text-[11px] text-primary font-bold bg-[#E9FAF5] px-2 py-0.5 rounded-full">
                  {formatDiaperVolumeLabel(lastDiaper.diaperVolume, preferences.language)}
                </span>
              )}
            </div>
            <div className="text-[22px] text-on-surface font-extrabold leading-tight mb-1 tabular-nums">
              {lastDiaper ? lastDiaper.time : '00:00'}{' '}
              <span className="text-[12px] text-outline font-normal">{isEn ? '' : 'น.'}</span>
            </div>
            <p className="text-[12px] text-on-surface-variant leading-relaxed line-clamp-2">
              {lastDiaper ? lastDiaper.description : 'ยังไม่มีบันทึกการเปลี่ยนผ้าอ้อม'}
            </p>
          </div>
          <div className="relative z-10 mt-4 flex items-center justify-between text-[11px] bg-[#F2FCF9] border border-primary-fixed/50 px-2.5 py-1.5 rounded-xl">
            <span className="text-on-surface-variant">{isEn ? 'Count' : 'ยอดวันที่เลือก'}</span>
            <span className="font-bold text-primary tabular-nums">
              {isEn
                ? `Wet ${wetCount} · Dirty ${dirtyCount}`
                : `ฉี่ ${wetCount} · อึ ${dirtyCount} ครั้ง`}
            </span>
          </div>
        </div>

        {/* Card 3: Sleep Status */}
        <div className="bg-surface-container-lowest rounded-2xl p-4 border border-tertiary-fixed/70 shadow-[0_6px_20px_-4px_rgba(55,93,145,0.08)] flex flex-col justify-between relative overflow-hidden group hover:border-tertiary transition-all">
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-tertiary-fixed/30 pointer-events-none" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-[11px] text-tertiary font-bold tracking-wide">
                <span className="material-symbols-outlined text-[18px] text-tertiary">
                  bedtime
                </span>
                {isEn ? 'Sleep' : 'การนอนหลับ'}
              </span>
              <span className="text-[11px] text-tertiary font-semibold">
                {sleepTimer.running ? (isEn ? 'Timer On' : 'กำลังจับเวลา') : isEn ? 'Ready' : 'บันทึกแล้ว'}
              </span>
            </div>
            <div className="text-[20px] text-on-surface font-extrabold leading-tight mb-1 tabular-nums">
              {sleepTimer.running
                ? formatTimer(sleepTimer.elapsedSec)
                : lastSleep
                  ? `${lastSleep.time} น.`
                  : '00:00 น.'}
            </div>
            <p className="text-[12px] text-on-surface-variant leading-relaxed">
              {isEn ? 'Total sleep ' : 'รวมหลับแล้ว '}
              <strong className="text-tertiary font-bold tabular-nums">
                {formatDurationThai(totalSleepMins, preferences.language)}
              </strong>
            </p>
          </div>
          <div className="relative z-10 mt-4 flex flex-col gap-1.5">
            <div className="flex justify-between text-[11px] text-on-surface-variant tabular-nums">
              <span>
                {isEn
                  ? `Goal ${activeChild.dailySleepTargetHours}h/day`
                  : `เป้าหมาย ${activeChild.dailySleepTargetHours} ชม./วัน`}
              </span>
              <span className="font-bold text-tertiary">{sleepPct}%</span>
            </div>
            <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-tertiary-fixed-dim to-tertiary h-full rounded-full transition-all duration-500"
                style={{ width: `${sleepPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 4: Total Intake */}
        <div className="bg-surface-container-lowest rounded-2xl p-4 border border-primary-fixed/70 shadow-[0_6px_20px_-4px_rgba(0,104,93,0.08)] flex flex-col justify-between relative overflow-hidden group hover:border-primary transition-all">
          <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-soft-mint/20 pointer-events-none" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2">
              <span className="flex items-center gap-1.5 text-[11px] text-primary font-bold tracking-wide">
                <span className="material-symbols-outlined text-[18px] text-primary">
                  local_cafe
                </span>
                {isEn ? 'Total Milk & Food' : 'ปริมาณนมและอาหารรวม'}
              </span>
              <span className="text-[11px] text-primary font-bold tabular-nums">{milkPct}%</span>
            </div>
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-[22px] text-primary font-extrabold">
                {formatVolume(totalMilkMl, preferences.liquidUnit, preferences.language, totalMilkOz)}
              </span>
              <span className="text-[12px] text-on-surface-variant font-medium">
                / {formatVolume(dailyTargetMl, preferences.liquidUnit, preferences.language)}
              </span>
            </div>
            <p className="text-[12px] text-on-surface-variant mt-1 leading-relaxed">
              {solidMealCount > 0
                ? `ทานอาหารเสริมแล้ว ${solidMealCount} มื้อ`
                : totalMilkMl === 0
                  ? 'ยังไม่มีบันทึกการทานนมวันนี้'
                  : totalMilkMl >= dailyTargetMl
                    ? 'ครบตามเป้าหมายรายวันแล้ว'
                    : `เหลืออีก ${formatVolume(
                        Math.max(0, dailyTargetMl - totalMilkMl),
                        preferences.liquidUnit,
                        preferences.language
                      )}`}
            </p>
          </div>
          <div className="relative z-10 mt-4 flex flex-col gap-1.5">
            <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-soft-mint to-primary h-full rounded-full transition-all duration-500"
                style={{ width: `${milkPct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] text-outline tabular-nums">
              <span>
                {isEn ? 'AM ' : 'เช้า '}
                {formatVolume(morningMilkMl, preferences.liquidUnit, preferences.language)}
              </span>
              <span>
                {isEn ? 'PM ' : 'บ่าย-เย็น '}
                {formatVolume(afternoonMilkMl, preferences.liquidUnit, preferences.language)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT SPLIT GRID: TIMELINE (8) + RIGHT WIDGETS (4) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT STREAM: DAILY TIMELINE */}
        <div className="lg:col-span-8 flex flex-col bg-surface-container-lowest rounded-2xl p-4 sm:p-6 border border-surface-container-highest/60 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-5 border-b border-surface-container">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary-fixed/40 text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[16px]">schedule</span>
              </div>
              <h2 className="text-[16px] text-on-surface font-bold">
                {isEn ? 'Activity Timeline' : 'ไทม์ไลน์บันทึกกิจกรรม'} ({selectedDateIso})
              </h2>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'all', label: isEn ? 'All' : 'ทั้งหมด' },
                  { id: 'feeding', label: isEn ? 'Milk/Food' : 'นม/อาหาร' },
                  { id: 'diaper', label: isEn ? 'Diaper' : 'ผ้าอ้อม' },
                  { id: 'sleep', label: isEn ? 'Sleep' : 'การนอน' },
                  { id: 'med', label: isEn ? 'Med' : 'ยา/ไข้' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTimelineFilter(tab.id)}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    timelineFilter === tab.id
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredTimelineLogs.length === 0 ? (
            <div className="py-12 text-center flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-surface-container-low flex items-center justify-center text-outline">
                <span className="material-symbols-outlined text-[24px]">event_note</span>
              </div>
              <p className="text-[14px] font-semibold text-on-surface">
                {isEn ? 'No activity logs recorded for this date' : 'ยังไม่มีรายการบันทึกสำหรับวันนี้'}
              </p>
              <button
                type="button"
                onClick={() => setQuickLogModal('feeding')}
                className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-extrabold shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">add_circle</span>
                <span>{isEn ? 'Log First Entry' : 'เริ่มบันทึกกิจกรรมแรก'}</span>
              </button>
            </div>
          ) : (
            <div className="relative pl-6 sm:pl-8 flex flex-col gap-4">
              <div className="absolute left-2.5 sm:left-3.5 top-3 bottom-3 w-0.5 bg-gradient-to-b from-primary-fixed-dim via-tertiary-fixed to-secondary-fixed" />
              {filteredTimelineLogs.map((entry) => {
                const styleMap = {
                  diaper: {
                    node: 'bg-soft-mint text-on-primary',
                    card: 'bg-[#F2FBF8] border-primary-fixed/50 group-hover:border-primary/50',
                    icon: 'clean_hands',
                    tagText: 'text-primary',
                  },
                  feeding: {
                    node: 'bg-secondary-container text-on-secondary',
                    card: 'bg-[#FFF7F4] border-secondary-fixed/60 group-hover:border-secondary/50',
                    icon: entry.feedingKind === 'solid' ? 'restaurant' : 'child_care',
                    tagText: 'text-secondary',
                  },
                  sleep: {
                    node: 'bg-tertiary text-on-tertiary',
                    card: 'bg-[#F4F8FD] border-tertiary-fixed/60 group-hover:border-tertiary/50',
                    icon: 'bedtime',
                    tagText: 'text-tertiary',
                  },
                  wake: {
                    node: 'bg-sunny-yellow text-amber-950',
                    card: 'bg-[#FFFDF5] border-amber-200/70 group-hover:border-amber-300',
                    icon: 'sunny',
                    tagText: 'text-amber-800',
                  },
                  med: {
                    node: 'bg-amber-400 text-amber-950',
                    card: 'bg-[#FFFDF5] border-amber-200/70 group-hover:border-amber-300',
                    icon: 'thermostat',
                    tagText: 'text-amber-800',
                  },
                }[entry.type];

                return (
                  <div key={entry.id} className="relative flex items-start gap-4 group">
                    <div
                      className={`absolute -left-6 sm:-left-8 top-1 w-6 h-6 rounded-full ${styleMap.node} flex items-center justify-center ring-4 ring-surface-container-lowest shadow-xs`}
                    >
                      <span className="material-symbols-outlined text-[13px]">{styleMap.icon}</span>
                    </div>

                    <div
                      className={`flex-1 border p-3.5 sm:p-4 rounded-2xl transition-all ${styleMap.card}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                        <div className="flex flex-wrap items-center gap-2 text-[13px]">
                          <span className="font-bold text-on-surface tabular-nums">
                            {entry.endTime ? `${entry.time} - ${entry.endTime}` : entry.time}{' '}
                            {isEn ? '' : 'น.'}
                          </span>
                          <span aria-hidden="true" className="text-outline">
                            ·
                          </span>
                          <span className={`font-bold ${styleMap.tagText}`}>{entry.title}</span>
                          {(entry.milkOz || entry.milkMl) && (
                            <>
                              <span aria-hidden="true" className="text-outline">
                                ·
                              </span>
                              <span className="font-semibold text-secondary tabular-nums">
                                {formatVolume(
                                  entry.milkMl || 0,
                                  preferences.liquidUnit,
                                  preferences.language,
                                  entry.milkOz
                                )}
                              </span>
                            </>
                          )}
                          {entry.diaperVolume && (
                            <span className="px-2 py-0.5 rounded-full bg-pure-card text-[11px] font-bold text-primary border border-primary-fixed">
                              {formatDiaperVolumeLabel(entry.diaperVolume, preferences.language)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <span className="text-[11px] text-on-surface-variant font-medium mr-1">
                            {isEn ? 'by' : 'โดย'} {entry.caregiver}
                          </span>
                          <button
                            type="button"
                            onClick={() => openEditLog(entry)}
                            title={isEn ? 'Edit log' : 'แก้ไขย้อนหลัง'}
                            className="text-on-surface-variant hover:text-primary hover:bg-pure-card p-1.5 rounded-full transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteLog(entry.id)}
                            title={isEn ? 'Delete log' : 'ลบรายการ'}
                            className="text-on-surface-variant hover:text-error hover:bg-pure-card p-1.5 rounded-full transition-colors cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-[16px]">delete</span>
                          </button>
                        </div>
                      </div>
                      <p className="text-[13px] text-on-surface leading-relaxed">
                        {entry.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT SIDE WIDGETS (4 COLS) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Fussy Mode Card */}
          <div className="bg-gradient-to-br from-[#FFFDF2] to-[#FFF4D6] rounded-2xl p-4 border border-amber-200 shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-900">
                <div className="w-8 h-8 rounded-xl bg-amber-200/80 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[19px] text-amber-900">
                    psychology
                  </span>
                </div>
                <span className="text-[14px] font-extrabold">โหมดวิเคราะห์อาการงอแง</span>
              </div>
            </div>
            <p className="text-[12px] text-on-surface-variant leading-relaxed">
              หากน้องร้องกวน ระบบจะช่วยวิเคราะห์จากปริมาณนมล่าสุด รอบผ้าอ้อม เวลานอน และอุณหภูมิ เพื่อคาดการณ์สิ่งที่น้องต้องการ
            </p>
            <button
              type="button"
              onClick={() => setFussyModalOpen(true)}
              className="w-full py-2.5 rounded-xl bg-amber-900 text-white text-[12px] font-bold hover:bg-amber-800 transition-colors cursor-pointer"
            >
              เปิดวิเคราะห์อาการงอแง
            </button>
          </div>

          {/* Age-Based Care Guide (All Months & Years: Food, Care, Meds, Illnesses, Vaccines) */}
          {(() => {
            const currentStage = getStageForAgeMonths(activeChild.ageMonths ?? 6);
            return (
              <div className="bg-surface-container-lowest rounded-2xl p-4 border border-amber-200/80 shadow-[0_4px_20px_rgba(255,209,102,0.12)]">
                <div className="flex items-center justify-between gap-2 mb-3 text-amber-900">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-amber-100 flex items-center justify-center">
                      <span className="material-symbols-outlined text-[18px] text-amber-700">
                        menu_book
                      </span>
                    </div>
                    <span className="text-[14px] font-bold">
                      {isEn ? 'Age Care Guide' : 'คำแนะนำตามช่วงวัย'}
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-amber-100 text-[10px] font-extrabold text-amber-900">
                    {currentStage.shortLabelTh}
                  </span>
                </div>

                <div className="p-3 bg-[#FFFBF0] border border-amber-200/70 rounded-xl mb-3 flex flex-col gap-1.5">
                  <p className="text-[12px] font-bold text-on-surface leading-snug">
                    {currentStage.summaryTh}
                  </p>
                  <p className="text-[11px] text-on-surface-variant leading-relaxed">
                    ครอบคลุม อาหาร · การดูแล · ยา · โรค · วัคซีน ครบทุกช่วงเดือน-ปี
                  </p>
                </div>

                <div className="flex items-center justify-between text-on-surface-variant text-[11px]">
                  <span className="text-outline">กรมอนามัย & กุมารแพทย์</span>
                  <button
                    type="button"
                    onClick={() => setAgeGuideModalOpen(true)}
                    className="text-primary hover:text-primary-container font-bold flex items-center gap-0.5 transition-colors cursor-pointer"
                  >
                    <span>{isEn ? 'All Ages Guide' : 'เปิดคู่มือทุกช่วงวัย'}</span>
                    <span className="material-symbols-outlined text-[15px]">chevron_right</span>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Today's Routine Checklist */}
          <div className="bg-surface-container-lowest rounded-2xl p-4 border border-surface-container-highest/60 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-primary-fixed/40 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[16px]">checklist</span>
                </div>
                <h3 className="text-[15px] text-on-surface font-bold">
                  {isEn ? 'Daily Routine' : 'รายการประจำวัน'}
                </h3>
              </div>
              <span className="text-[12px] text-primary font-bold tabular-nums">
                {completedChecklistCount}/{childChecklist.length}{' '}
                {isEn ? 'done' : 'เสร็จแล้ว'}
              </span>
            </div>

            <div className="flex flex-col gap-2.5 mt-2">
              {childChecklist.length === 0 ? (
                <p className="text-[12px] text-on-surface-variant text-center py-3">
                  ยังไม่มีรายการประจำวัน กดเพิ่มรายการด้านล่างได้เลย
                </p>
              ) : (
                childChecklist.map((item) => {
                  if (item.status === 'completed') {
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleChecklistItem(item.id)}
                        className="w-full text-left flex items-center justify-between p-2.5 bg-[#F2FCF9] border border-primary-fixed/50 rounded-xl hover:bg-[#E7F9F2] transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-6 h-6 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-[16px]">check</span>
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-[13px] line-through text-outline font-medium truncate">
                              {item.title}
                            </span>
                            <span className="text-[11px] text-primary font-semibold truncate">
                              {item.subtitle}
                            </span>
                          </div>
                        </div>
                        <span className="text-[11px] text-primary font-bold shrink-0 ml-2">
                          เสร็จแล้ว
                        </span>
                      </button>
                    );
                  }

                  if (item.status === 'in_progress') {
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-2.5 bg-[#FFF7F4] border border-secondary-fixed/60 rounded-xl"
                      >
                        <button
                          type="button"
                          onClick={() => toggleChecklistItem(item.id)}
                          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                        >
                          <div className="w-6 h-6 rounded-lg bg-secondary-fixed text-secondary flex items-center justify-center shrink-0 font-bold text-[10px] border border-secondary/20 tabular-nums">
                            {item.elapsedMinutes || 0}m
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-[13px] text-on-surface font-bold truncate">
                              {item.title}
                            </span>
                            <span className="text-[11px] text-secondary font-medium truncate">
                              {item.subtitle}
                            </span>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => incrementTummyTime(item.id)}
                          title="เพิ่มเวลา +5 นาที"
                          className="p-1 text-secondary hover:bg-secondary-fixed/50 rounded-full transition-colors shrink-0 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[22px]">play_circle</span>
                        </button>
                      </div>
                    );
                  }

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleChecklistItem(item.id)}
                      className="w-full text-left flex items-center justify-between p-2.5 bg-surface-container-low border border-surface-container-highest/60 rounded-xl hover:bg-surface-container transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-6 h-6 rounded-lg bg-surface-container-highest flex items-center justify-center shrink-0">
                          <span className="w-2 h-2 rounded-full bg-outline" />
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-[13px] text-on-surface font-semibold truncate">
                            {item.title}
                          </span>
                          <span className="text-[11px] text-outline truncate">{item.subtitle}</span>
                        </div>
                      </div>
                      <span className="text-[11px] text-outline font-medium shrink-0 ml-2">
                        รอทำ
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {newTaskOpen ? (
              <form onSubmit={handleAddTask} className="mt-3 flex flex-col gap-2">
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder={isEn ? 'Task title...' : 'ชื่อรายการ เช่น เช็ดเหงือกก่อนนอน...'}
                  className="w-full px-3 py-2 rounded-xl bg-surface-container-low text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  autoFocus
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newTaskTime}
                    onChange={(e) => setNewTaskTime(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-xl bg-surface-container-low text-[12px] text-on-surface"
                  />
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-xl bg-primary text-on-primary text-[12px] font-bold cursor-pointer"
                  >
                    {isEn ? 'Add' : 'เพิ่ม'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewTaskOpen(false)}
                    className="px-3 py-1.5 rounded-xl bg-surface-container text-on-surface-variant text-[12px] cursor-pointer"
                  >
                    ปิด
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setNewTaskOpen(true)}
                className="w-full mt-3 py-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container border border-surface-container-highest/70 text-on-surface text-[12px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]">add</span>
                <span>{isEn ? 'Add Routine Task' : 'เพิ่มสิ่งที่ต้องทำ'}</span>
              </button>
            )}
          </div>

          {/* Family Caregivers Card */}
          <button
            type="button"
            onClick={() => {
              showToast('เปิดหน้าตั้งค่าผู้ร่วมดูแล');
              setActiveTab('settings');
            }}
            className="bg-gradient-to-r from-[#F0FAF7] to-[#E8F8F4] border border-primary-fixed/60 rounded-2xl p-4 flex items-center gap-3 shadow-xs text-left hover:border-primary/40 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-primary-fixed text-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]">group</span>
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-[13px] text-on-surface font-bold truncate">
                {familyMembers.length > 0
                  ? `ซิงค์ผู้ดูแล Google ${familyMembers.length} คน`
                  : caregivers.length > 0
                    ? `ผู้ร่วมดูแลในบ้าน ${caregivers.length} คน`
                    : 'เข้าสู่ระบบ Google & เพิ่มผู้ดูแล'}
              </span>
              <span className="text-[12px] text-on-surface-variant truncate">
                จัดการบัญชี Google และรหัสเชิญครอบครัว
              </span>
            </div>
            <span className="material-symbols-outlined text-[18px] text-primary shrink-0">
              chevron_right
            </span>
          </button>
        </div>
      </section>

      {/* FEEDING FREQUENCY & TARGET MODAL */}
      {feedConfigOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveFeedConfig}
            className="bg-pure-card max-w-md w-full rounded-3xl p-6 shadow-2xl border border-outline-variant/30 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-secondary-fixed text-secondary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px]">schedule</span>
                </div>
                <div>
                  <h3 className="text-[16px] font-bold text-on-surface">
                    ตั้งค่ารอบให้นมและปริมาณต่อมื้อ
                  </h3>
                  <p className="text-[11px] text-on-surface-variant">
                    ระบบจะคำนวณรอบถัดไปตามสัดส่วนอัตโนมัติ
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setFeedConfigOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[12px] font-bold text-on-surface mb-1.5">
                  ความถี่รอบให้นม (ชั่วโมงต่อรอบ)
                </label>
                <div className="grid grid-cols-5 gap-1.5 mb-2">
                  {[2, 2.5, 3, 3.5, 4].map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setIntervalInput(String(h))}
                      className={`py-2 rounded-xl text-[12px] font-bold tabular-nums border cursor-pointer ${
                        Number(intervalInput) === h
                          ? 'bg-secondary text-on-secondary border-secondary'
                          : 'bg-surface-container-low text-on-surface-variant border-transparent'
                      }`}
                    >
                      {h} ชม.
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="12"
                  value={intervalInput}
                  onChange={(e) => setIntervalInput(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-container-low text-[13px] font-bold tabular-nums"
                />
              </div>

              <div>
                <label className="block text-[12px] font-bold text-on-surface mb-1.5">
                  ปริมาณนมเป้าหมายต่อมื้อ (ออนซ์)
                </label>
                <div className="grid grid-cols-5 gap-1.5 mb-2">
                  {[2, 3, 4, 5, 6].map((oz) => (
                    <button
                      key={oz}
                      type="button"
                      onClick={() => setTargetOzInput(String(oz))}
                      className={`py-2 rounded-xl text-[12px] font-bold tabular-nums border cursor-pointer ${
                        Number(targetOzInput) === oz
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface-container-low text-on-surface-variant border-transparent'
                      }`}
                    >
                      {oz} oz
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="16"
                  value={targetOzInput}
                  onChange={(e) => setTargetOzInput(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-container-low text-[13px] font-bold tabular-nums"
                />
              </div>

              <div className="p-3 rounded-2xl bg-[#FFF8F5] border border-secondary-fixed/60 text-[12px] text-on-surface-variant leading-relaxed">
                ตัวอย่าง: หากตั้งทุก <strong>{intervalInput || 3} ชม.</strong> เป้าหมาย{' '}
                <strong>{targetOzInput || 4} ออนซ์</strong> แล้วมื้อ 14:00 น. น้องทานได้ครึ่งเดียว รอบถัดไปจะเลื่อนมาเป็น{' '}
                <strong>15:30 น. (รอบใหญ่ 17:00 น.)</strong>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFeedConfigOpen(false)}
                className="px-4 py-2.5 rounded-full text-[13px] font-semibold text-on-surface-variant cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-extrabold shadow-sm cursor-pointer"
              >
                บันทึกการตั้งค่า
              </button>
            </div>
          </form>
        </div>
      )}

    </div>
  );
}
