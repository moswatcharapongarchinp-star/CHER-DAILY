import React, { useMemo, useState } from 'react';
import { useBaby, type QuickLogKind } from '../context/BabyContext';
import { analyzeFussyReasons } from '../utils/formatters';

const FUSSY_CUES = [
  { id: 'sucking', labelTh: 'ดูดมือ / หันหาจุกนม', labelEn: 'Sucking hands / Rooting', icon: 'water_drop' },
  { id: 'gas', labelTh: 'บิดตัว / ถีบขา / แน่นท้อง', labelEn: 'Squirming / Pulling legs', icon: 'healing' },
  { id: 'yawning', labelTh: 'ขยี้ตา / หาว / ซบไหล่', labelEn: 'Rubbing eyes / Yawning', icon: 'bedtime' },
  { id: 'warm', labelTh: 'ตัวอุ่นผิดปกติ / ร้องกวน', labelEn: 'Feels warm / Irritable', icon: 'thermostat' },
];

export function FussyAnalysisModal() {
  const {
    fussyModalOpen,
    setFussyModalOpen,
    logs,
    activeChild,
    feedingSchedule,
    setQuickLogModal,
    preferences,
  } = useBaby();

  const [selectedCues, setSelectedCues] = useState<string[]>([]);
  const isEn = preferences.language === 'en';

  const insights = useMemo(
    () => analyzeFussyReasons(logs, activeChild, feedingSchedule, selectedCues),
    [logs, activeChild, feedingSchedule, selectedCues]
  );

  if (!fussyModalOpen) return null;

  const toggleCue = (id: string) => {
    setSelectedCues((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const mapToneClasses = (tone: 'secondary' | 'primary' | 'tertiary' | 'amber' | 'error') => {
    switch (tone) {
      case 'secondary':
        return {
          card: 'bg-[#FFF7F4] border-secondary-fixed',
          iconBg: 'bg-secondary-fixed text-secondary',
          badge: 'bg-secondary/15 text-secondary',
        };
      case 'primary':
        return {
          card: 'bg-[#F2FCF9] border-primary-fixed',
          iconBg: 'bg-primary-fixed text-primary',
          badge: 'bg-primary/15 text-primary',
        };
      case 'tertiary':
        return {
          card: 'bg-[#F2F7FF] border-tertiary-fixed',
          iconBg: 'bg-tertiary-fixed text-tertiary',
          badge: 'bg-tertiary/15 text-tertiary',
        };
      case 'error':
        return {
          card: 'bg-error-container/30 border-error/30',
          iconBg: 'bg-error-container text-error',
          badge: 'bg-error/15 text-error',
        };
      default:
        return {
          card: 'bg-amber-50/80 border-amber-200',
          iconBg: 'bg-amber-100 text-amber-800',
          badge: 'bg-amber-200/70 text-amber-900',
        };
    }
  };

  const quickJumpForInsight = (id: string): { kind: QuickLogKind; label: string } | null => {
    if (id.includes('hungry')) return { kind: 'feeding', label: 'บันทึกให้นม' };
    if (id.includes('diaper')) return { kind: 'diaper', label: 'เช็ก/เปลี่ยนผ้าอ้อม' };
    if (id.includes('sleep')) return { kind: 'sleep', label: 'บันทึกการนอน' };
    if (id.includes('fever')) return { kind: 'med', label: 'บันทึกวัดไข้' };
    return null;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-inverse-surface/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Fussy Analysis Mode"
    >
      <div className="bg-pure-card w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl border border-outline-variant/30 max-h-[90vh] overflow-y-auto flex flex-col gap-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">psychology</span>
            </div>
            <div>
              <h3 className="text-[18px] font-extrabold text-on-surface leading-snug">
                {isEn ? 'Fussy & Cry Analysis' : 'โหมดวิเคราะห์อาการงอแง'}
              </h3>
              <p className="text-[12px] text-on-surface-variant">
                {isEn
                  ? 'Predicts needs from logged milk, diaper, sleep & temperature data'
                  : 'คาดการณ์ความต้องการและอาการจากสถิติการกิน นอน ผ้าอ้อม และอุณหภูมิที่บันทึกไว้'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setFussyModalOpen(false)}
            className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Observed Cues Selector */}
        <div>
          <label className="block text-[12px] font-bold text-on-surface mb-2">
            {isEn
              ? 'Select any symptoms you observe right now (optional):'
              : 'เลือกอาการร่วมที่สังเกตเห็นตอนนี้ (แตะเลือกได้หลายข้อ):'}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {FUSSY_CUES.map((cue) => {
              const active = selectedCues.includes(cue.id);
              return (
                <button
                  key={cue.id}
                  type="button"
                  onClick={() => toggleCue(cue.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-2xl border text-[12px] font-semibold flex items-center gap-2 text-left transition-all cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary border-primary shadow-xs'
                      : 'bg-surface-container-low text-on-surface-variant border-outline-variant/25 hover:bg-surface-container'
                  }`}
                >
                  <span className="material-symbols-outlined text-[17px] shrink-0">{cue.icon}</span>
                  <span>{isEn ? cue.labelEn : cue.labelTh}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Data Summary Strip */}
        <div className="grid grid-cols-3 gap-2.5 bg-surface-container-low/70 p-3 rounded-2xl border border-outline-variant/20 text-center">
          <div>
            <span className="text-[11px] text-on-surface-variant block">นมรอบล่าสุด</span>
            <span className="text-[13px] font-bold text-secondary tabular-nums">
              {feedingSchedule.hasData
                ? `${feedingSchedule.cycleConsumedOz}/${feedingSchedule.targetPerMealOz} ออนซ์`
                : 'ยังไม่มีข้อมูล'}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-on-surface-variant block">รอบนมถัดไป</span>
            <span className="text-[13px] font-bold text-on-surface tabular-nums">
              {feedingSchedule.hasData ? `${feedingSchedule.nextFeedTimeLabel} น.` : '00:00 น.'}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-on-surface-variant block">บันทึกทั้งหมด</span>
            <span className="text-[13px] font-bold text-primary tabular-nums">
              {logs.filter((l) => l.childId === activeChild.id).length} รายการ
            </span>
          </div>
        </div>

        {/* Predictions */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-bold text-on-surface">
              ผลการวิเคราะห์สาเหตุที่เป็นไปได้ ({insights.length})
            </span>
          </div>

          {insights.length === 0 ? (
            <div className="p-6 rounded-2xl bg-surface-container-low/70 border border-outline-variant/25 text-center flex flex-col items-center gap-2">
              <span className="material-symbols-outlined text-[32px] text-primary">verified</span>
              <p className="text-[14px] font-bold text-on-surface">
                {logs.length === 0
                  ? 'ยังไม่มีสถิติบันทึกในระบบ'
                  : 'ยังไม่พบสัญญาณผิดปกติจากสถิติล่าสุด'}
              </p>
              <p className="text-[12px] text-on-surface-variant max-w-sm">
                {logs.length === 0
                  ? 'ลองเลือกอาการร่วมด้านบน หรือเริ่มบันทึกการให้นม ผ้าอ้อม และการนอนเพื่อให้ระบบช่วยวิเคราะห์แม่นยำขึ้น'
                  : 'ลองเลือกอาการร่วมด้านบน หรือเช็กอุ้มปลอบโยน ตรวจเสื้อผ้าว่าไม่ร้อน/อึดอัดเกินไป'}
              </p>
            </div>
          ) : (
            insights.map((ins) => {
              const cls = mapToneClasses(ins.tone);
              const jump = quickJumpForInsight(ins.id);
              return (
                <div
                  key={ins.id}
                  className={`p-4 rounded-2xl border ${cls.card} flex flex-col gap-2`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-9 h-9 rounded-xl ${cls.iconBg} flex items-center justify-center shrink-0`}>
                        <span className="material-symbols-outlined text-[19px]">{ins.icon}</span>
                      </div>
                      <div>
                        <h4 className="text-[14px] font-extrabold text-on-surface">{ins.title}</h4>
                        <span className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${cls.badge}`}>
                          {ins.likelihood === 'high' ? 'โอกาสสูง' : 'ปานกลาง'}
                        </span>
                      </div>
                    </div>
                    {jump && (
                      <button
                        type="button"
                        onClick={() => {
                          setFussyModalOpen(false);
                          setQuickLogModal(jump.kind);
                        }}
                        className="px-3 py-1.5 rounded-full bg-pure-card border border-outline-variant/40 text-[11px] font-bold text-primary hover:bg-surface-container whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {jump.label}
                      </button>
                    )}
                  </div>
                  <p className="text-[12px] text-on-surface-variant leading-relaxed">
                    <strong className="text-on-surface">ข้อมูลอ้างอิง:</strong> {ins.reason}
                  </p>
                  <p className="text-[12px] text-primary font-semibold leading-relaxed">
                    คำแนะนำ: {ins.action}
                  </p>
                </div>
              );
            })
          )}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={() => setFussyModalOpen(false)}
            className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-bold shadow-sm hover:bg-primary-container cursor-pointer"
          >
            {isEn ? 'Done' : 'ปิดหน้าต่าง'}
          </button>
        </div>
      </div>
    </div>
  );
}
