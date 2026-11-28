import React, { useEffect, useRef, useState } from 'react';
import { useBaby } from '../context/BabyContext';
import type { DiaperVolume, FeedingKind, SleepLogMode } from '../types/baby';
import {
  formatDurationThai,
  formatTimer,
  getCurrentTimeHHMM,
  getLocalDateIso,
  mlToOz,
  ozToMl,
} from '../utils/formatters';

export function QuickLogModal() {
  const {
    quickLogModal,
    setQuickLogModal,
    editingLog,
    closeQuickLogModal,
    activeChild,
    addLog,
    updateLog,
    caregivers,
    feedingTimer,
    toggleFeedingTimer,
    resetFeedingTimer,
    saveFeedingLog,
    sleepTimer,
    toggleSleepTimer,
    resetSleepTimer,
    preferences,
    showToast,
    user,
    addCaregiver,
    updateCaregiver,
    removeCaregiver,
    accountOwnerRecorder,
    recorderOptions,
    setActiveTab,
  } = useBaby();

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const defaultCaregiver = accountOwnerRecorder || recorderOptions[0]?.name || 'ผู้ดูแล';

  const [dateIso, setDateIso] = useState(getLocalDateIso(0));
  const [time, setTime] = useState(getCurrentTimeHHMM());
  const [caregiver, setCaregiver] = useState(defaultCaregiver);
  const [note, setNote] = useState('');
  const [addingRecorder, setAddingRecorder] = useState(false);
  const [newRecorderName, setNewRecorderName] = useState('');
  const [bindToCurrentEmail, setBindToCurrentEmail] = useState(false);

  // Feeding & Solid food state
  const [feedingKind, setFeedingKind] = useState<FeedingKind>('milk');
  const [milkOz, setMilkOz] = useState<number>(activeChild.targetPerMealOz || 4);
  const [foodDescription, setFoodDescription] = useState('');
  const [foodAmount, setFoodAmount] = useState('');

  // Diaper state
  const [diaperKind, setDiaperKind] = useState<'wet' | 'dirty' | 'both'>('wet');
  const [diaperVolume, setDiaperVolume] = useState<DiaperVolume>('moderate');
  const [diaperColor, setDiaperColor] = useState('เหลืองทอง ปกติดี');

  // Sleep state
  const [sleepMode, setSleepMode] = useState<SleepLogMode>('timer');
  const [sleepDurationMin, setSleepDurationMin] = useState(60);

  // Med/Temp state
  const [tempC, setTempC] = useState('36.7');
  const [medItem, setMedItem] = useState('วัดไข้ประจำวัน (ไม่มียา)');

  // Keep modal scrolled to top whenever switching category tabs or opening edit mode
  useEffect(() => {
    if (quickLogModal && scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [quickLogModal, editingLog]);

  // Populate form when opening for Edit or fresh New Entry
  useEffect(() => {
    if (!quickLogModal) return;

    if (editingLog) {
      setDateIso(editingLog.dateIso);
      setTime(editingLog.time);
      setCaregiver(editingLog.caregiver || defaultCaregiver);
      setNote(editingLog.description || '');

      if (editingLog.type === 'feeding') {
        setFeedingKind(
          editingLog.feedingKind ||
            (editingLog.foodDescription && (editingLog.milkOz || editingLog.milkMl)
              ? 'both'
              : editingLog.foodDescription
                ? 'solid'
                : 'milk')
        );
        const oz =
          editingLog.milkOz !== undefined
            ? editingLog.milkOz
            : editingLog.milkMl
              ? mlToOz(editingLog.milkMl)
              : 0;
        setMilkOz(oz);
        setFoodDescription(editingLog.foodDescription || '');
        setFoodAmount(editingLog.foodAmount || '');
      } else if (editingLog.type === 'diaper') {
        setDiaperKind(editingLog.diaperType || 'wet');
        setDiaperVolume(editingLog.diaperVolume || 'moderate');
        setDiaperColor(editingLog.description || 'เหลืองทอง ปกติดี');
      } else if (editingLog.type === 'sleep' || editingLog.type === 'wake') {
        setSleepMode('manual');
        setSleepDurationMin(editingLog.durationMinutes || 60);
      } else if (editingLog.type === 'med') {
        setTempC(editingLog.temperatureC ? editingLog.temperatureC.toFixed(1) : '36.7');
        setMedItem(editingLog.title.replace('วัดไข้ & ', '') || 'วัดไข้ประจำวัน (ไม่มียา)');
      }
    } else {
      setDateIso(getLocalDateIso(0));
      setTime(getCurrentTimeHHMM());
      setCaregiver(defaultCaregiver);
      setNote('');
      setFeedingKind('milk');
      setMilkOz(activeChild.targetPerMealOz || 4);
      setFoodDescription('');
      setFoodAmount('');
      setDiaperKind('wet');
      setDiaperVolume('moderate');
      setDiaperColor('เหลืองทอง ปกติดี');
      setSleepMode(sleepTimer.running || sleepTimer.elapsedSec > 0 ? 'timer' : 'manual');
      setSleepDurationMin(60);
      setTempC('36.7');
      setMedItem('วัดไข้ประจำวัน (ไม่มียา)');
      setAddingRecorder(false);
      setNewRecorderName('');
      setBindToCurrentEmail(false);
    }
  }, [quickLogModal, editingLog]);

  // Keep selected recorder synced to resolved accountOwnerRecorder when role assignment updates
  useEffect(() => {
    if (!quickLogModal || editingLog) return;
    if (defaultCaregiver && !recorderOptions.some((opt) => opt.name === caregiver)) {
      setCaregiver(defaultCaregiver);
    }
  }, [quickLogModal, editingLog, defaultCaregiver, recorderOptions, caregiver]);

  if (!quickLogModal) return null;
  const isEn = preferences.language === 'en';
  const isEditing = Boolean(editingLog);

  const tabs: { key: NonNullable<typeof quickLogModal>; label: string; icon: string }[] = [
    { key: 'feeding', label: isEn ? 'Milk & Food' : 'นม/อาหาร', icon: 'child_care' },
    { key: 'diaper', label: isEn ? 'Diaper' : 'ผ้าอ้อม', icon: 'baby_changing_station' },
    { key: 'sleep', label: isEn ? 'Sleep' : 'การนอน', icon: 'bedtime' },
    { key: 'med', label: isEn ? 'Med & Temp' : 'ยา/วัดไข้', icon: 'thermostat' },
  ];

  const ownerFallbackOption = recorderOptions.find((o) => o.isOwner && o.isMemberFallback);
  const handleAddInlineRecorder = () => {
    const cleanName = newRecorderName.trim();
    if (!cleanName) return;
    const assignedEmail = bindToCurrentEmail && user?.email ? user.email : undefined;
    addCaregiver({
      name: cleanName,
      roleLabel: cleanName,
      email: assignedEmail,
      contactOrNote: assignedEmail ? 'ผู้ดูแลหลัก' : 'ผู้ช่วยบันทึกกิจกรรม',
      accessLevel: assignedEmail ? 'Full Access' : 'Helper',
    });
    setCaregiver(cleanName);
    setNewRecorderName('');
    setBindToCurrentEmail(false);
    setAddingRecorder(false);
  };

  const safeCaregiver = caregiver.trim() || defaultCaregiver || 'ผู้ดูแล';

  const handleSaveDiaper = () => {
    const labelMap = {
      wet: 'เปลี่ยนผ้าอ้อม (ปัสสาวะ)',
      dirty: 'เปลี่ยนผ้าอ้อม (อุจจาระ)',
      both: 'เปลี่ยนผ้าอ้อม (ปัสสาวะ & อุจจาระ)',
    };
    const volLabel =
      diaperVolume === 'light' ? 'ปริมาณน้อย' : diaperVolume === 'moderate' ? 'ปริมาณปานกลาง' : 'ปริมาณมาก';
    const hour = Number(time.split(':')[0] || 12);

    const payload = {
      childId: activeChild.id,
      dateIso,
      time,
      type: 'diaper' as const,
      title: labelMap[diaperKind],
      description: note.trim() || `${volLabel} · ${diaperColor}`,
      caregiver: safeCaregiver,
      caregiverRole: (safeCaregiver.includes('พ่อ') ? 'dad' : safeCaregiver.includes('ยาย') ? 'grandma' : 'mom') as
        | 'mom'
        | 'dad'
        | 'grandma',
      diaperType: diaperKind,
      diaperVolume,
      periodTag: (hour < 12 ? 'morning' : 'afternoon') as 'morning' | 'afternoon',
    };

    if (editingLog) {
      updateLog(editingLog.id, payload);
    } else {
      addLog(payload);
    }
    closeQuickLogModal();
  };

  const handleSaveSleep = () => {
    const hour = Number(time.split(':')[0] || 12);
    if (sleepMode === 'timer' && !isEditing) {
      const mins = Math.max(1, Math.round(sleepTimer.elapsedSec / 60));
      if (sleepTimer.elapsedSec === 0) {
        showToast('กรุณาเริ่มจับเวลานอนก่อนบันทึก หรือสลับเป็นโหมดบันทึกย้อนหลัง', 'secondary');
        return;
      }
      addLog({
        childId: activeChild.id,
        dateIso,
        time: sleepTimer.startedTime || time,
        endTime: getCurrentTimeHHMM(),
        type: 'sleep',
        title: 'งีบหลับ (จับเวลาสด)',
        description: note.trim() || `จับเวลาการนอน ${formatDurationThai(mins, preferences.language)}`,
        caregiver: safeCaregiver,
        caregiverRole: safeCaregiver.includes('พ่อ') ? 'dad' : safeCaregiver.includes('ยาย') ? 'grandma' : 'mom',
        durationMinutes: mins,
        sleepMode: 'timer',
        periodTag: hour < 12 ? 'morning' : 'afternoon',
      });
      resetSleepTimer();
      closeQuickLogModal();
      return;
    }

    const payload = {
      childId: activeChild.id,
      dateIso,
      time,
      type: 'sleep' as const,
      title: 'งีบหลับ (บันทึกย้อนหลัง)',
      description: note.trim() || `หลับต่อเนื่อง ${formatDurationThai(sleepDurationMin, preferences.language)}`,
      caregiver: safeCaregiver,
      caregiverRole: (safeCaregiver.includes('พ่อ') ? 'dad' : safeCaregiver.includes('ยาย') ? 'grandma' : 'mom') as
        | 'mom'
        | 'dad'
        | 'grandma',
      durationMinutes: sleepDurationMin,
      sleepMode: 'manual' as const,
      periodTag: (hour < 12 ? 'morning' : 'afternoon') as 'morning' | 'afternoon',
    };

    if (editingLog) {
      updateLog(editingLog.id, payload);
    } else {
      addLog(payload);
    }
    closeQuickLogModal();
  };

  const handleSaveMed = () => {
    const parsedTemp = parseFloat(tempC) || 36.7;
    const hour = Number(time.split(':')[0] || 12);
    const payload = {
      childId: activeChild.id,
      dateIso,
      time,
      type: 'med' as const,
      title: `วัดไข้ & ${medItem}`,
      description: note.trim() || `อุณหภูมิ ${parsedTemp.toFixed(1)}°C • ${medItem}`,
      caregiver: safeCaregiver,
      caregiverRole: (safeCaregiver.includes('พ่อ') ? 'dad' : safeCaregiver.includes('ยาย') ? 'grandma' : 'mom') as
        | 'mom'
        | 'dad'
        | 'grandma',
      temperatureC: parsedTemp,
      periodTag: (hour < 12 ? 'morning' : 'afternoon') as 'morning' | 'afternoon',
    };

    if (editingLog) {
      updateLog(editingLog.id, payload);
    } else {
      addLog(payload);
    }
    closeQuickLogModal();
  };

  const handlePrimarySave = () => {
    if (quickLogModal === 'feeding') {
      saveFeedingLog({
        dateIso,
        time,
        feedingKind,
        milkOz,
        foodDescription,
        foodAmount,
        caregiver: safeCaregiver,
        note,
        useTimerDuration: !isEditing && feedingTimer.elapsedSec > 0,
      });
    } else if (quickLogModal === 'diaper') {
      handleSaveDiaper();
    } else if (quickLogModal === 'sleep') {
      handleSaveSleep();
    } else {
      handleSaveMed();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-inverse-surface/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Quick Log"
    >
      <div
        ref={scrollContainerRef}
        className="bg-pure-card w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl border border-outline-variant/30 max-h-[92vh] overflow-y-auto flex flex-col"
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-primary-fixed/60 text-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[20px]">
                {isEditing ? 'edit_note' : 'bolt'}
              </span>
            </div>
            <div>
              <h3 className="text-[16px] font-bold text-on-surface">
                {isEditing
                  ? isEn
                    ? `Edit Log · ${activeChild.nickname}`
                    : `แก้ไขข้อมูลย้อนหลัง · ${activeChild.nickname}`
                  : isEn
                    ? `Quick Log · ${activeChild.nickname}`
                    : `บันทึกด่วน · ${activeChild.nickname}`}
              </h3>
              <p className="text-[12px] text-on-surface-variant">
                {isEditing
                  ? 'แก้ไขวัน เวลา ปริมาณ และรายละเอียดได้ทันที'
                  : isEn
                    ? 'Record now or pick a past date & time'
                    : 'บันทึกทันทีหรือเลือกวัน-เวลาย้อนหลังได้'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeQuickLogModal}
            className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Category Switcher (disabled during Edit of another type to preserve record type) */}
        {!isEditing && (
          <div className="grid grid-cols-4 gap-1.5 bg-surface-container-low p-1 rounded-2xl mb-4">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setQuickLogModal(t.key)}
                className={`py-2 px-1.5 rounded-xl text-[12px] font-semibold flex flex-col sm:flex-row items-center justify-center gap-1 transition-all cursor-pointer ${
                  quickLogModal === t.key
                    ? 'bg-pure-card text-primary shadow-sm'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[17px]">{t.icon}</span>
                <span className="whitespace-nowrap">{t.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Backdate Date & Time Picker (Available on ALL tabs) */}
        <div className="bg-surface-container-low/75 border border-outline-variant/25 rounded-2xl p-3 mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-[15px] text-primary">calendar_clock</span>
              {isEn ? 'Date & Time (Supports backdating)' : 'วันที่และเวลาที่ทำกิจกรรม (เลือกย้อนหลังได้)'}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setDateIso(getLocalDateIso(0));
                  setTime(getCurrentTimeHHMM());
                }}
                className="px-2.5 py-0.5 rounded-full bg-pure-card text-[11px] font-semibold text-primary border border-primary/20 hover:bg-primary-fixed/30 cursor-pointer"
              >
                ตอนนี้
              </button>
              <button
                type="button"
                onClick={() => setDateIso(getLocalDateIso(-1))}
                className="px-2.5 py-0.5 rounded-full bg-pure-card text-[11px] font-semibold text-on-surface-variant border border-outline-variant/30 hover:bg-surface-container cursor-pointer"
              >
                เมื่อวาน
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="date"
              value={dateIso}
              onChange={(e) => setDateIso(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-pure-card border border-outline-variant/30 text-[13px] font-semibold text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-pure-card border border-outline-variant/30 text-[13px] font-semibold text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
        </div>

        {/* FEEDING & FOOD TAB */}
        {quickLogModal === 'feeding' && (
          <div className="flex flex-col gap-4">
            {/* Kind Switcher: Milk / Solid Food / Both (No Left/Right Breast) */}
            <div>
              <label className="block text-[12px] font-bold text-on-surface-variant mb-1.5">
                {isEn ? 'Type' : 'ประเภทการทาน'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'milk' as const, label: isEn ? 'Milk' : 'นม (ขวด/แม่)', icon: 'water_drop' },
                  { id: 'solid' as const, label: isEn ? 'Solid Food' : 'อาหารเสริม', icon: 'restaurant' },
                  { id: 'both' as const, label: isEn ? 'Milk + Food' : 'นม + อาหาร', icon: 'lunch_dining' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFeedingKind(opt.id)}
                    className={`py-2.5 px-2 rounded-xl text-[12px] font-bold border flex items-center justify-center gap-1 transition-all cursor-pointer ${
                      feedingKind === opt.id
                        ? 'bg-secondary-fixed text-on-secondary-fixed-variant border-secondary-container shadow-xs'
                        : 'bg-surface-container-low text-on-surface-variant border-transparent hover:bg-surface-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">{opt.icon}</span>
                    <span className="whitespace-nowrap">{opt.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Milk Section */}
            {feedingKind !== 'solid' && (
              <div className="bg-[#FFF7F4] border border-secondary-fixed rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-bold text-secondary">
                    {isEn ? 'Milk Amount' : 'ปริมาณนมที่ทานได้'}
                  </span>
                  <span className="text-[16px] font-extrabold text-secondary tabular-nums">
                    {milkOz.toFixed(1).replace(/\.0$/, '')} ออนซ์ ({ozToMl(milkOz)} มล.)
                  </span>
                </div>

                {/* Quick Ounce Presets */}
                <div className="grid grid-cols-6 gap-1.5">
                  {[1, 2, 3, 4, 5, 6].map((ozVal) => (
                    <button
                      key={ozVal}
                      type="button"
                      onClick={() => setMilkOz(ozVal)}
                      className={`py-2 rounded-xl text-[12px] font-bold tabular-nums border transition-all cursor-pointer ${
                        milkOz === ozVal
                          ? 'bg-secondary text-on-secondary border-secondary shadow-xs'
                          : 'bg-pure-card text-on-surface border-secondary-fixed hover:bg-secondary-fixed/40'
                      }`}
                    >
                      {ozVal} oz
                    </button>
                  ))}
                </div>

                <input
                  type="range"
                  min={0.5}
                  max={10}
                  step={0.5}
                  value={milkOz}
                  onChange={(e) => setMilkOz(Number(e.target.value))}
                  className="w-full accent-secondary cursor-pointer"
                />

                <div className="flex items-center justify-between text-[11px] text-on-surface-variant tabular-nums">
                  <span>เป้าหมายที่ตั้งไว้: {activeChild.targetPerMealOz} ออนซ์/มื้อ</span>
                  <span>ทุก {activeChild.feedingIntervalHours} ชม.</span>
                </div>

                {/* Optional Feeding Timer */}
                {!isEditing && (
                  <div className="pt-2 border-t border-secondary-fixed/60 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-on-surface-variant">จับเวลา (ไม่บังคับ):</span>
                      <span className="text-[14px] font-extrabold text-on-surface tabular-nums">
                        {formatTimer(feedingTimer.elapsedSec)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={toggleFeedingTimer}
                        className="px-3 py-1 rounded-full bg-pure-card border border-secondary-fixed text-secondary text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[15px]">
                          {feedingTimer.running ? 'pause' : 'play_arrow'}
                        </span>
                        <span>{feedingTimer.running ? 'หยุด' : 'จับเวลา'}</span>
                      </button>
                      {feedingTimer.elapsedSec > 0 && (
                        <button
                          type="button"
                          onClick={resetFeedingTimer}
                          className="px-2.5 py-1 rounded-full bg-pure-card text-on-surface-variant text-[11px] font-semibold border border-outline-variant/30 cursor-pointer"
                        >
                          รีเซ็ต
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Solid Food Section (for growing baby) */}
            {feedingKind !== 'milk' && (
              <div className="bg-[#FFFDF2] border border-amber-200 rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-amber-700">restaurant</span>
                  <span className="text-[12px] font-bold text-amber-900">
                    บันทึกเมนูอาหารเสริม / อาหารตามวัย
                  </span>
                </div>
                <input
                  type="text"
                  value={foodDescription}
                  onChange={(e) => setFoodDescription(e.target.value)}
                  placeholder="เช่น ข้าวกล้องบดฟักทอง, โจ๊กหมูสับไข่แดง, ผลไม้หั่นชิ้น"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-pure-card border border-amber-200 text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <div className="flex flex-wrap gap-1.5">
                  {['ข้าวบดฟักทอง', 'ข้าวต้มปลาน้ำซุปผัก', 'กล้วยบด / อะโวคาโด', 'อาหารหลักครอบครัว'].map(
                    (preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setFoodDescription(preset)}
                        className="px-2.5 py-1 rounded-full bg-pure-card border border-amber-200 text-[11px] font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
                      >
                        + {preset}
                      </button>
                    )
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] font-semibold text-on-surface-variant shrink-0">ปริมาณที่ทาน:</span>
                  <input
                    type="text"
                    value={foodAmount}
                    onChange={(e) => setFoodAmount(e.target.value)}
                    placeholder="เช่น 3 ช้อนโต๊ะ, ครึ่งถ้วย, หมดชาม"
                    className="flex-1 px-3 py-2 rounded-xl bg-pure-card border border-amber-200 text-[12px] text-on-surface"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* DIAPER TAB */}
        {quickLogModal === 'diaper' && (
          <div className="flex flex-col gap-4">
            <div>
              <label className="block text-[12px] font-bold text-on-surface-variant mb-1.5">
                {isEn ? 'Diaper Status' : 'ประเภทขับถ่าย'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'wet' as const, label: isEn ? 'Wet Only' : 'ปัสสาวะ (ฉี่)' },
                  { id: 'dirty' as const, label: isEn ? 'Dirty Only' : 'อุจจาระ (อึ)' },
                  { id: 'both' as const, label: isEn ? 'Both' : 'ทั้งสองอย่าง' },
                ].map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDiaperKind(d.id)}
                    className={`py-2.5 px-2 rounded-xl text-[12px] font-bold border transition-all cursor-pointer ${
                      diaperKind === d.id
                        ? 'bg-primary-fixed text-on-primary-fixed-variant border-primary shadow-xs'
                        : 'bg-surface-container-low text-on-surface-variant border-transparent'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Volume Selector: Light / Moderate / Heavy */}
            <div>
              <label className="block text-[12px] font-bold text-on-surface-variant mb-1.5">
                {isEn ? 'Volume / Fullness' : 'ปริมาณ (น้อย / ปานกลาง / มาก)'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'light' as const, label: isEn ? 'Light' : 'น้อย', sub: 'ซึมเบาๆ' },
                  { id: 'moderate' as const, label: isEn ? 'Moderate' : 'ปานกลาง', sub: 'ปกติทั่วไป' },
                  { id: 'heavy' as const, label: isEn ? 'Heavy' : 'มาก', sub: 'เต็ม/หนักมาก' },
                ].map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setDiaperVolume(v.id)}
                    className={`py-2.5 px-2 rounded-xl border flex flex-col items-center transition-all cursor-pointer ${
                      diaperVolume === v.id
                        ? 'bg-primary text-on-primary border-primary shadow-xs'
                        : 'bg-surface-container-low text-on-surface border-outline-variant/25 hover:bg-surface-container'
                    }`}
                  >
                    <span className="text-[13px] font-extrabold">{v.label}</span>
                    <span
                      className={`text-[10px] ${
                        diaperVolume === v.id ? 'text-on-primary/85' : 'text-on-surface-variant'
                      }`}
                    >
                      {v.sub}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-bold text-on-surface-variant mb-1.5">
                {isEn ? 'Observation' : 'ลักษณะ / สี'}
              </label>
              <div className="flex flex-wrap gap-2">
                {['เหลืองทอง ปกติดี', 'นุ่มไม่เหลว', 'ใส ไม่มีกลิ่น', 'เหลวกว่าปกติ / มีมูก'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDiaperColor(opt)}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-medium border cursor-pointer ${
                      diaperColor === opt
                        ? 'bg-primary-fixed text-on-primary-fixed-variant border-primary font-bold'
                        : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* SLEEP TAB: Separate Timer Mode vs Manual Backlog Mode (with Halftone on Timer when Manual) */}
        {quickLogModal === 'sleep' && (
          <div className="flex flex-col gap-4">
            {!isEditing && (
              <div className="grid grid-cols-2 gap-1.5 bg-surface-container-low p-1 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setSleepMode('timer')}
                  className={`py-2 px-3 rounded-xl text-[12px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    sleepMode === 'timer'
                      ? 'bg-tertiary text-on-tertiary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">timer</span>
                  <span>จับเวลาสด</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSleepMode('manual')}
                  className={`py-2 px-3 rounded-xl text-[12px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    sleepMode === 'manual'
                      ? 'bg-tertiary text-on-tertiary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">history</span>
                  <span>บันทึกย้อนหลัง</span>
                </button>
              </div>
            )}

            {/* Stopwatch Panel (Halftone / disabled when in manual backlog mode) */}
            <div className="relative rounded-2xl overflow-hidden border border-tertiary-fixed">
              <div
                className={`bg-[#F2F7FF] p-4 flex flex-col items-center gap-3 transition-all ${
                  sleepMode === 'manual' ? 'opacity-30 grayscale pointer-events-none select-none' : ''
                }`}
              >
                <span className="text-[12px] font-bold text-tertiary">
                  {isEn ? 'Live Sleep Stopwatch' : 'นาฬิกาจับเวลาการนอนหลับ'}
                </span>
                <div className="text-[38px] font-extrabold text-on-surface tabular-nums tracking-tight">
                  {formatTimer(sleepTimer.elapsedSec)}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleSleepTimer}
                    className="px-5 py-2.5 rounded-full bg-tertiary text-on-tertiary font-bold text-[13px] flex items-center gap-1.5 shadow-sm hover:bg-tertiary-container transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {sleepTimer.running ? 'pause' : 'bedtime'}
                    </span>
                    <span>
                      {sleepTimer.running
                        ? isEn
                          ? 'Pause Timer'
                          : 'หยุดชั่วคราว'
                        : isEn
                          ? 'Start Sleep Timer'
                          : 'เริ่มจับเวลานอน'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={resetSleepTimer}
                    className="px-3.5 py-2.5 rounded-full bg-pure-card text-on-surface-variant border border-outline-variant/40 text-[12px] font-semibold hover:bg-surface-container cursor-pointer"
                  >
                    {isEn ? 'Reset' : 'รีเซ็ต'}
                  </button>
                </div>
                <p className="text-[11px] text-tertiary/85 text-center">
                  เมื่อจับเวลาเสร็จแล้ว กดปุ่ม <strong>"บันทึกกิจกรรม"</strong> ด้านล่างเพื่อรวมเวลานอน
                </p>
              </div>

              {/* Halftone overlay when in manual backlog mode */}
              {sleepMode === 'manual' && (
                <div
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                  style={{
                    backgroundImage: 'radial-gradient(rgba(55, 93, 145, 0.22) 1.5px, transparent 1.5px)',
                    backgroundSize: '8px 8px',
                  }}
                >
                  <span className="px-3.5 py-1.5 rounded-full bg-pure-card/95 border border-outline-variant/50 text-[11px] font-bold text-on-surface-variant shadow-xs">
                    ปิดนาฬิกาจับเวลา (กำลังใช้โหมดบันทึกย้อนหลัง)
                  </span>
                </div>
              )}
            </div>

            {/* Manual Duration Selector (Active only in Manual Mode) */}
            <div
              className={`p-4 rounded-2xl border transition-all ${
                sleepMode === 'manual'
                  ? 'bg-[#F7FAFF] border-tertiary/40'
                  : 'bg-surface-container-low/50 border-outline-variant/20 opacity-45 pointer-events-none select-none'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <label className="text-[12px] font-bold text-on-surface">
                  {isEn ? 'Backlog Sleep Duration' : 'ระยะเวลาที่นอน (บันทึกย้อนหลัง)'}
                </label>
                <span className="text-[14px] font-extrabold text-tertiary tabular-nums">
                  {formatDurationThai(sleepDurationMin, preferences.language)}
                </span>
              </div>

              <div className="grid grid-cols-5 gap-1.5 mb-3">
                {[30, 45, 60, 90, 120].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSleepDurationMin(m)}
                    className={`py-1.5 rounded-xl text-[11px] font-bold tabular-nums border cursor-pointer ${
                      sleepDurationMin === m
                        ? 'bg-tertiary text-on-tertiary border-tertiary'
                        : 'bg-pure-card text-on-surface-variant border-outline-variant/30'
                    }`}
                  >
                    {m >= 60 ? `${m / 60} ชม.` : `${m} น.`}
                  </button>
                ))}
              </div>

              <input
                type="range"
                min={15}
                max={480}
                step={15}
                value={sleepDurationMin}
                onChange={(e) => setSleepDurationMin(Number(e.target.value))}
                className="w-full accent-tertiary cursor-pointer"
              />
            </div>
          </div>
        )}

        {/* MED & TEMP TAB */}
        {quickLogModal === 'med' && (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                  {isEn ? 'Temperature (°C)' : 'อุณหภูมิ (°C)'}
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="34"
                  max="42"
                  value={tempC}
                  onChange={(e) => setTempC(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low text-on-surface font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                  {isEn ? 'Medication / Supplement' : 'ยา / วิตามิน'}
                </label>
                <select
                  value={medItem}
                  onChange={(e) => setMedItem(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-surface-container-low text-on-surface text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="วัดไข้ประจำวัน (ไม่มียา)">วัดไข้ประจำวัน (ไม่มียา)</option>
                  <option value="วิตามิน D เสริม (400 IU)">วิตามิน D เสริม (400 IU)</option>
                  <option value="พาราเซตามอลเด็ก">พาราเซตามอลเด็ก</option>
                  <option value="น้ำเกลือล้างจมูก">น้ำเกลือล้างจมูก</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Shared Caregiver, Notes & Prominent Save Button */}
        <div className="mt-4 pt-4 border-t border-surface-container flex flex-col gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-[12px] font-semibold text-on-surface-variant">
                {isEn ? 'Logged by' : 'ผู้บันทึก'}
              </label>
              <button
                type="button"
                onClick={() => setAddingRecorder((v) => !v)}
                className="inline-flex items-center gap-0.5 text-[11px] font-bold text-primary hover:underline cursor-pointer"
              >
                <span className="material-symbols-outlined text-[15px]">
                  {addingRecorder ? 'close' : 'person_add'}
                </span>
                <span>{addingRecorder ? 'ปิด' : '+ เพิ่มผู้บันทึก'}</span>
              </button>
            </div>

            {recorderOptions.length === 0 ? (
              <div className="p-2.5 rounded-xl bg-surface-container-low text-[12px] text-on-surface-variant flex items-center justify-between gap-2">
                <span>ยังไม่มีปุ่มผู้บันทึก กด "+ เพิ่มผู้บันทึก" เพื่อกำหนดชื่อผู้ดูแล</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                {recorderOptions.map((opt) => {
                  const selected = caregiver === opt.name;
                  return (
                    <div
                      key={`${opt.name}-${opt.caregiverId || 'member'}`}
                      className={`inline-flex items-center rounded-full border transition-all ${
                        selected
                          ? 'bg-primary text-on-primary border-primary shadow-xs'
                          : 'bg-surface-container-low text-on-surface-variant border-outline-variant/25 hover:bg-surface-container'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setCaregiver(opt.name)}
                        className="pl-3 pr-2.5 py-1.5 text-[12px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <span>{opt.name}</span>
                      </button>
                      {opt.caregiverId && (
                        <button
                          type="button"
                          onClick={() => {
                            const deletedId = opt.caregiverId!;
                            removeCaregiver(deletedId);
                            if (caregiver === opt.name) {
                              const remaining = recorderOptions.filter((r) => r.caregiverId !== deletedId);
                              setCaregiver(remaining[0]?.name || '');
                            }
                          }}
                          aria-label={`ลบ ${opt.name}`}
                          title={`ลบ ${opt.name}`}
                          className={`pr-2 pl-0.5 py-1.5 flex items-center justify-center rounded-r-full transition-colors cursor-pointer ${
                            selected
                              ? 'text-on-primary/80 hover:text-on-primary'
                              : 'text-on-surface-variant/70 hover:text-error'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[14px]">close</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quick assign hint if Google account isn't bound to an existing caregiver yet */}
            {user?.email && ownerFallbackOption && caregivers.length > 0 && (
              <div className="mt-2 p-2.5 rounded-xl bg-amber-50/80 border border-amber-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-amber-900">
                <span>
                  อีเมล <strong>{user.email}</strong> ยังไม่ได้ผูกบทบาทกับผู้ดูแล:
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {caregivers.map((cg) => (
                    <button
                      key={cg.id}
                      type="button"
                      onClick={() => {
                        updateCaregiver(cg.id, { email: user.email || '' });
                        setCaregiver(cg.name);
                      }}
                      className="px-2.5 py-1 rounded-full bg-pure-card border border-amber-300 text-amber-950 font-bold hover:bg-amber-100 cursor-pointer"
                    >
                      ตั้งเป็น "{cg.name}"
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      closeQuickLogModal();
                      setActiveTab('settings');
                    }}
                    className="text-primary font-bold underline cursor-pointer ml-1"
                  >
                    จัดการในตั้งค่า
                  </button>
                </div>
              </div>
            )}

            {/* Inline Add Recorder Panel */}
            {(addingRecorder || recorderOptions.length === 0) && (
              <div className="mt-2.5 p-3 rounded-2xl bg-surface-container-low/90 border border-outline-variant/30 flex flex-col gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {['คุณพ่อ', 'คุณแม่', 'คุณยาย', 'คุณตา', 'พี่เลี้ยง']
                    .filter((preset) => !recorderOptions.some((r) => r.name === preset))
                    .map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setNewRecorderName(preset)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                          newRecorderName === preset
                            ? 'bg-primary text-on-primary border-primary'
                            : 'bg-pure-card text-on-surface border-outline-variant/30 hover:bg-surface-container'
                        }`}
                      >
                        + {preset}
                      </button>
                    ))}
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newRecorderName}
                    onChange={(e) => setNewRecorderName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddInlineRecorder();
                      }
                    }}
                    placeholder="พิมพ์ชื่อผู้บันทึก เช่น คุณพ่อ, คุณแม่..."
                    className="flex-1 px-3 py-2 rounded-xl bg-pure-card border border-outline-variant/30 text-[12px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={handleAddInlineRecorder}
                    disabled={!newRecorderName.trim()}
                    className="px-3.5 py-2 rounded-xl bg-primary text-on-primary text-[12px] font-bold disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    เพิ่มปุ่ม
                  </button>
                </div>
                {user?.email && (
                  <label className="flex items-center gap-2 text-[11px] text-on-surface-variant cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bindToCurrentEmail}
                      onChange={(e) => setBindToCurrentEmail(e.target.checked)}
                      className="accent-primary rounded"
                    />
                    <span>ผูกบทบาทนี้กับอีเมล {user.email} (แสดงแทนชื่อไอดี)</span>
                  </label>
                )}
              </div>
            )}
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={isEn ? 'Optional note...' : 'หมายเหตุเพิ่มเติม (ถ้ามี)...'}
            className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-low text-[13px] text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary"
          />

          <div className="flex items-center gap-2.5 mt-1 pt-1">
            <button
              type="button"
              onClick={closeQuickLogModal}
              className="px-5 min-h-[48px] rounded-full bg-surface-container-low text-[13px] font-semibold text-on-surface-variant hover:bg-surface-container cursor-pointer shrink-0"
            >
              {isEn ? 'Cancel' : 'ยกเลิก'}
            </button>
            <button
              type="button"
              onClick={handlePrimarySave}
              className="flex-1 min-h-[48px] px-6 rounded-full bg-gradient-to-r from-primary to-primary-container text-on-primary text-[15px] font-extrabold shadow-[0_6px_20px_rgba(0,104,93,0.28)] hover:brightness-105 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">check_circle</span>
              <span>
                {isEditing
                  ? isEn
                    ? 'Save Changes'
                    : 'บันทึกการแก้ไข'
                  : isEn
                    ? 'Save Activity'
                    : 'บันทึกกิจกรรม'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
