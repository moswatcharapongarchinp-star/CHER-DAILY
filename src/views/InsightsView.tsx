import React, { useMemo, useState } from 'react';
import { useBaby } from '../context/BabyContext';
import {
  formatDurationThai,
  formatVolume,
  formatWeight,
  getLocalDateIso,
} from '../utils/formatters';

const THAI_SHORT_DAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

export function InsightsView() {
  const {
    activeChild,
    logs,
    vaccineBook,
    toggleVaccineRecord,
    addVaccineRecord,
    milestones,
    toggleMilestone,
    addMilestone,
    preferences,
    setActiveTab,
    insightsSectionTab,
    setInsightsSectionTab,
    setAgeGuideModalOpen,
    setQuickLogModal,
  } = useBaby();

  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newVaccineName, setNewVaccineName] = useState('');
  const [newVaccineAge, setNewVaccineAge] = useState('6 เดือน');
  const isEn = preferences.language === 'en';

  const achievedCount = milestones.filter((m) => m.achieved).length;
  const vaccineDoneCount = vaccineBook.filter((v) => v.completed).length;

  // Compute real 7-day data from actual logs
  const weeklyStats = useMemo(() => {
    const childLogs = logs.filter((l) => l.childId === activeChild.id);
    const days = Array.from({ length: 7 }, (_, i) => {
      const offset = i - 6;
      const dateIso = getLocalDateIso(offset);
      const d = new Date();
      d.setDate(d.getDate() + offset);
      const dayLabel = THAI_SHORT_DAYS[d.getDay()];

      const dayEntries = childLogs.filter((l) => l.dateIso === dateIso);
      const ml = dayEntries
        .filter((l) => l.type === 'feeding')
        .reduce((s, l) => s + (l.milkMl || 0), 0);
      const sleepMins = dayEntries
        .filter((l) => l.type === 'sleep' || l.type === 'wake')
        .reduce((s, l) => s + (l.durationMinutes || 0), 0);

      return {
        dateIso,
        day: dayLabel,
        ml,
        sleepHours: Number((sleepMins / 60).toFixed(1)),
      };
    });

    const milkDaysWithData = days.filter((d) => d.ml > 0);
    const avgMilkMl =
      milkDaysWithData.length > 0
        ? Math.round(milkDaysWithData.reduce((s, d) => s + d.ml, 0) / milkDaysWithData.length)
        : 0;

    const sleepDaysWithData = days.filter((d) => d.sleepHours > 0);
    const avgSleepHours =
      sleepDaysWithData.length > 0
        ? Number(
            (
              sleepDaysWithData.reduce((s, d) => s + d.sleepHours, 0) / sleepDaysWithData.length
            ).toFixed(1)
          )
        : 0;

    const maxMilkMl = Math.max(activeChild.dailyMilkTargetMl || 720, ...days.map((d) => d.ml));

    return { days, avgMilkMl, avgSleepHours, maxMilkMl };
  }, [logs, activeChild.id, activeChild.dailyMilkTargetMl]);

  const handleCreateMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMilestoneTitle.trim()) return;
    addMilestone({
      domain: 'gross_motor',
      domainLabel: 'พัฒนาการตามวัย',
      title: newMilestoneTitle.trim(),
      ageTarget: activeChild.ageLabel || '6 เดือน',
      achieved: false,
    });
    setNewMilestoneTitle('');
  };

  const handleCreateVaccine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVaccineName.trim()) return;
    addVaccineRecord({
      ageStage: newVaccineAge.trim() || 'ตามนัด',
      vaccineName: newVaccineName.trim(),
      protection: 'วัคซีนป้องกันโรคตามช่วงวัย',
      completed: false,
      dateGiven: 'รอรับวัคซีน',
    });
    setNewVaccineName('');
  };

  return (
    <div className="flex flex-col w-full pb-8 gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-[26px] font-extrabold text-on-surface tracking-tight">
            {isEn
              ? `Insights & Growth · ${activeChild.nickname}`
              : `สถิติ พัฒนาการ และสมุดวัคซีน · ${activeChild.nickname}`}
          </h1>
          <p className="text-[13px] text-on-surface-variant">
            {isEn
              ? 'Weekly intake & sleep trends computed from your saved logs.'
              : 'คำนวณกราฟสถิติการกิน การนอน พัฒนาการ และสมุดวัคซีนจากข้อมูลที่คุณบันทึกจริง'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center bg-surface-container-low rounded-full p-1">
            {(
              [
                { id: 'charts', label: isEn ? 'Trends' : 'สถิติ 7 วัน' },
                { id: 'milestones', label: isEn ? 'Milestones' : 'พัฒนาการ' },
                { id: 'vaccines', label: isEn ? 'Vaccines' : 'สมุดวัคซีน' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setInsightsSectionTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  insightsSectionTab === tab.id
                    ? 'bg-pure-card text-primary shadow-xs'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setAgeGuideModalOpen(true)}
            className="px-3.5 py-1.5 rounded-full bg-amber-100 hover:bg-amber-200/80 border border-amber-300 text-amber-900 text-[12px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[15px]">menu_book</span>
            <span>คู่มือทุกช่วงวัย</span>
          </button>
        </div>
      </div>

      {/* Top Growth KPIs (Real Profile values, empty-safe) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface-container-lowest rounded-2xl p-5 border border-primary-fixed/60">
          <div className="flex items-center justify-between text-[12px] text-on-surface-variant font-semibold">
            <span>น้ำหนักตัวล่าสุด</span>
            <span className="material-symbols-outlined text-[18px] text-primary">scale</span>
          </div>
          <div className="text-[28px] font-extrabold text-on-surface mt-1 tabular-nums">
            {activeChild.weightKg > 0
              ? formatWeight(activeChild.weightKg, preferences.weightUnit, preferences.language)
              : '00'}
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className="text-[12px] font-semibold text-primary hover:underline cursor-pointer mt-1"
          >
            {activeChild.weightKg > 0 ? 'อัปเดตน้ำหนักในหน้าโปรไฟล์' : '+ เพิ่มข้อมูลน้ำหนักในโปรไฟล์'}
          </button>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-5 border border-tertiary-fixed/60">
          <div className="flex items-center justify-between text-[12px] text-on-surface-variant font-semibold">
            <span>ความยาว / ส่วนสูง</span>
            <span className="material-symbols-outlined text-[18px] text-tertiary">straighten</span>
          </div>
          <div className="text-[28px] font-extrabold text-on-surface mt-1 tabular-nums">
            {activeChild.heightCm > 0 ? (
              <>
                {activeChild.heightCm} <span className="text-[14px] font-normal text-outline">ซม.</span>
              </>
            ) : (
              '00'
            )}
          </div>
          <span className="text-[12px] font-medium text-on-surface-variant">
            {activeChild.heightCm > 0 ? 'บันทึกในโปรไฟล์แล้ว' : 'ยังไม่ได้ระบุส่วนสูง'}
          </span>
        </div>

        <div className="bg-surface-container-lowest rounded-2xl p-5 border border-secondary-fixed/60">
          <div className="flex items-center justify-between text-[12px] text-on-surface-variant font-semibold">
            <span>รอบศีรษะ</span>
            <span className="material-symbols-outlined text-[18px] text-secondary">
              radio_button_checked
            </span>
          </div>
          <div className="text-[28px] font-extrabold text-on-surface mt-1 tabular-nums">
            {activeChild.headCircCm > 0 ? (
              <>
                {activeChild.headCircCm}{' '}
                <span className="text-[14px] font-normal text-outline">ซม.</span>
              </>
            ) : (
              '00'
            )}
          </div>
          <span className="text-[12px] font-medium text-on-surface-variant">
            {activeChild.headCircCm > 0 ? 'บันทึกในโปรไฟล์แล้ว' : 'ยังไม่ได้ระบุรอบศีรษะ'}
          </span>
        </div>
      </div>

      {/* SECTION 1: CHARTS */}
      {insightsSectionTab === 'charts' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Milk Intake 7 Days */}
          <div className="lg:col-span-6 bg-surface-container-lowest rounded-3xl p-5 sm:p-6 border border-outline-variant/25 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-[16px] font-bold text-on-surface">
                  ปริมาณนม 7 วันล่าสุด
                </h2>
                <p className="text-[12px] text-on-surface-variant">
                  เป้าหมายรายวัน{' '}
                  {formatVolume(
                    activeChild.dailyMilkTargetMl || 720,
                    preferences.liquidUnit,
                    preferences.language
                  )}
                </p>
              </div>
              <span className="text-[13px] font-bold text-secondary tabular-nums">
                เฉลี่ย {formatVolume(weeklyStats.avgMilkMl, preferences.liquidUnit, preferences.language)}/วัน
              </span>
            </div>

            <div className="h-52 flex items-end justify-between gap-2 sm:gap-4 pt-4">
              {weeklyStats.days.map((d) => {
                const heightPct = d.ml > 0 ? Math.max(8, Math.min(100, Math.round((d.ml / weeklyStats.maxMilkMl) * 100))) : 0;
                return (
                  <div key={d.dateIso} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-bold text-secondary tabular-nums">
                      {d.ml > 0 ? formatVolume(d.ml, preferences.liquidUnit, preferences.language) : '0'}
                    </span>
                    <div className="w-full max-w-[36px] bg-surface-container-low rounded-t-xl h-36 flex items-end overflow-hidden">
                      <div
                        className="w-full bg-gradient-to-t from-secondary to-secondary-container rounded-t-xl transition-all duration-500"
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[12px] font-semibold text-on-surface-variant">
                      {d.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sleep 7 Days */}
          <div className="lg:col-span-6 bg-surface-container-lowest rounded-3xl p-5 sm:p-6 border border-outline-variant/25 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-[16px] font-bold text-on-surface">
                  ชั่วโมงการนอนหลับ 7 วันล่าสุด
                </h2>
                <p className="text-[12px] text-on-surface-variant">
                  เป้าหมาย {activeChild.dailySleepTargetHours} ชม./วัน
                </p>
              </div>
              <span className="text-[13px] font-bold text-tertiary tabular-nums">
                เฉลี่ย {weeklyStats.avgSleepHours} ชม./วัน
              </span>
            </div>

            <div className="h-52 flex items-end justify-between gap-2 sm:gap-4 pt-4">
              {weeklyStats.days.map((d) => {
                const totalPct = d.sleepHours > 0 ? Math.max(8, Math.min(100, Math.round((d.sleepHours / 16) * 100))) : 0;
                return (
                  <div key={d.dateIso} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[10px] font-bold text-tertiary tabular-nums">
                      {d.sleepHours > 0 ? `${d.sleepHours}h` : '0'}
                    </span>
                    <div className="w-full max-w-[36px] bg-surface-container-low rounded-t-xl h-36 flex items-end overflow-hidden">
                      <div
                        className="w-full bg-gradient-to-t from-tertiary to-tertiary-fixed-dim rounded-t-xl transition-all duration-500"
                        style={{ height: `${totalPct}%` }}
                      />
                    </div>
                    <span className="text-[12px] font-semibold text-on-surface-variant">
                      {d.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Summary Card */}
          <div className="lg:col-span-12 bg-surface-container-lowest rounded-3xl p-5 sm:p-6 border border-outline-variant/25 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-[16px] font-bold text-on-surface">
                สรุปสถิติจากรายการที่บันทึกจริง
              </h2>
              <p className="text-[12px] text-on-surface-variant mt-0.5">
                {logs.length === 0
                  ? 'ยังไม่มีข้อมูลการบันทึก กราฟด้านบนจะอัปเดตอัตโนมัติทันทีที่คุณเริ่มบันทึกนมและการนอน'
                  : `บันทึกแล้วทั้งหมด ${logs.filter((l) => l.childId === activeChild.id).length} รายการ · เวลานอนสะสมรวม ${formatDurationThai(
                      logs
                        .filter((l) => l.childId === activeChild.id && (l.type === 'sleep' || l.type === 'wake'))
                        .reduce((s, l) => s + (l.durationMinutes || 0), 0),
                      preferences.language
                    )}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQuickLogModal('feeding')}
              className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-extrabold shadow-sm whitespace-nowrap cursor-pointer"
            >
              + บันทึกกิจกรรมใหม่
            </button>
          </div>
        </div>
      )}

      {/* SECTION 2: MILESTONES */}
      {insightsSectionTab === 'milestones' && (
        <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 border border-outline-variant/25 shadow-xs flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-bold text-on-surface">
                แบบบันทึกพัฒนาการตามวัย
              </h2>
              <p className="text-[12px] text-on-surface-variant">
                เพิ่มและแตะบันทึกทักษะที่ลูกน้อยทำได้แล้ว
              </p>
            </div>
            <span className="text-[13px] font-bold text-primary tabular-nums">
              ทำได้ {achievedCount}/{milestones.length} ทักษะ
            </span>
          </div>

          <form onSubmit={handleCreateMilestone} className="flex gap-2">
            <input
              type="text"
              value={newMilestoneTitle}
              onChange={(e) => setNewMilestoneTitle(e.target.value)}
              placeholder="เพิ่มพัฒนาการใหม่ เช่น พลิกคว่ำได้คล่อง, เริ่มนั่งทรงตัว..."
              className="flex-1 px-4 py-2.5 rounded-2xl bg-surface-container-low text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-2xl bg-primary text-on-primary text-[13px] font-bold whitespace-nowrap cursor-pointer"
            >
              + เพิ่มทักษะ
            </button>
          </form>

          {milestones.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-on-surface-variant">
              ยังไม่มีรายการพัฒนาการ เพิ่มรายการแรกด้านบนได้เลย
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {milestones.map((ms) => (
                <button
                  key={ms.id}
                  type="button"
                  onClick={() => toggleMilestone(ms.id)}
                  className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition-colors cursor-pointer ${
                    ms.achieved
                      ? 'bg-[#F2FCF9] border-primary-fixed'
                      : 'bg-surface-container-low border-outline-variant/30 hover:bg-surface-container'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      ms.achieved
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-highest text-transparent'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">check</span>
                  </div>
                  <div className="flex flex-col">
                    <div className="flex items-center gap-2 text-[11px] font-bold">
                      <span className="text-primary">{ms.domainLabel}</span>
                      <span aria-hidden="true" className="text-outline">
                        ·
                      </span>
                      <span className="text-outline">วัย {ms.ageTarget}</span>
                    </div>
                    <span className="text-[13px] font-semibold text-on-surface mt-0.5">
                      {ms.title}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: DIGITAL VACCINE BOOK */}
      {insightsSectionTab === 'vaccines' && (
        <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 border border-outline-variant/25 shadow-xs flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[17px] font-bold text-on-surface">
                สมุดวัคซีนดิจิทัล
              </h2>
              <p className="text-[12px] text-on-surface-variant">
                บันทึกประวัติการรับวัคซีนของลูกน้อย · ครบแล้ว {vaccineDoneCount}/{vaccineBook.length} รายการ
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('schedule')}
              className="px-4 py-2 rounded-full bg-surface-container text-primary text-[12px] font-bold cursor-pointer"
            >
              ไปที่ตารางนัดหมาย
            </button>
          </div>

          <form onSubmit={handleCreateVaccine} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={newVaccineName}
              onChange={(e) => setNewVaccineName(e.target.value)}
              placeholder="ชื่อวัคซีน เช่น วัคซีน 6 เดือน (DTP-HB-Hib)"
              className="sm:col-span-2 px-4 py-2.5 rounded-2xl bg-surface-container-low text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <input
              type="text"
              value={newVaccineAge}
              onChange={(e) => setNewVaccineAge(e.target.value)}
              placeholder="ช่วงวัย เช่น 6 เดือน"
              className="px-4 py-2.5 rounded-2xl bg-surface-container-low text-[13px] text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-2xl bg-primary text-on-primary text-[13px] font-bold whitespace-nowrap cursor-pointer"
            >
              + เพิ่มวัคซีน
            </button>
          </form>

          {vaccineBook.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-on-surface-variant">
              ยังไม่มีรายการวัคซีนในสมุดบันทึก เพิ่มรายการด้านบนได้เลย
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {vaccineBook.map((v) => (
                <div
                  key={v.id}
                  className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    v.completed
                      ? 'bg-[#F2FCF9] border-primary-fixed/70'
                      : 'bg-surface-cream border-outline-variant/35'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => toggleVaccineRecord(v.id)}
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 cursor-pointer ${
                        v.completed
                          ? 'bg-primary text-on-primary'
                          : 'bg-secondary-fixed text-secondary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {v.completed ? 'verified' : 'vaccines'}
                      </span>
                    </button>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2 text-[12px]">
                        <span className="font-bold text-primary">ช่วงวัย {v.ageStage}</span>
                        {v.dateGiven && (
                          <>
                            <span aria-hidden="true" className="text-outline">
                              ·
                            </span>
                            <span className="text-on-surface-variant">{v.dateGiven}</span>
                          </>
                        )}
                      </div>
                      <span className="text-[14px] font-bold text-on-surface mt-0.5">
                        {v.vaccineName}
                      </span>
                      <span className="text-[12px] text-on-surface-variant">{v.protection}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleVaccineRecord(v.id)}
                    className={`px-3.5 py-1.5 rounded-full text-[12px] font-bold shrink-0 self-end sm:self-center cursor-pointer ${
                      v.completed
                        ? 'bg-primary-fixed/60 text-on-primary-fixed'
                        : 'bg-secondary-fixed text-on-secondary-fixed-variant'
                    }`}
                  >
                    {v.completed ? 'ฉีดเรียบร้อยแล้ว' : 'รอรับวัคซีน'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
