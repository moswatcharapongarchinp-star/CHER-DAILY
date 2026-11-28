import React, { useEffect, useRef, useState } from 'react';
import { useBaby } from '../context/BabyContext';
import {
  AGE_CARE_STAGES,
  getStageForAgeMonths,
  type CareGuideCategory,
} from '../data/ageCareGuide';

const CATEGORY_TABS: {
  id: 'all' | CareGuideCategory;
  label: string;
  icon: string;
  toneClass: string;
}[] = [
  { id: 'all', label: 'ทั้งหมด 5 หมวด', icon: 'dashboard', toneClass: 'bg-primary text-on-primary' },
  { id: 'food', label: 'อาหาร & นม', icon: 'restaurant', toneClass: 'bg-secondary text-on-secondary' },
  { id: 'care', label: 'การดูแล & นอน', icon: 'child_care', toneClass: 'bg-primary text-on-primary' },
  { id: 'meds', label: 'ยา & วิตามิน', icon: 'medication', toneClass: 'bg-amber-700 text-white' },
  { id: 'illnesses', label: 'โรค & สัญญาณอันตราย', icon: 'medical_services', toneClass: 'bg-error text-on-error' },
  { id: 'vaccines', label: 'วัคซีนตามวัย', icon: 'vaccines', toneClass: 'bg-tertiary text-on-tertiary' },
];

export function AgeCareGuideModal() {
  const { ageGuideModalOpen, setAgeGuideModalOpen, activeChild } = useBaby();

  const [selectedStageId, setSelectedStageId] = useState<string>(() =>
    getStageForAgeMonths(activeChild.ageMonths ?? 6).id
  );
  const [selectedCat, setSelectedCat] = useState<'all' | CareGuideCategory>('all');
  const contentScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (ageGuideModalOpen) {
      setSelectedStageId(getStageForAgeMonths(activeChild.ageMonths ?? 6).id);
      setSelectedCat('all');
    }
  }, [ageGuideModalOpen, activeChild.ageMonths]);

  // Keep content scrolled to top whenever modal opens, stage changes, or category changes
  useEffect(() => {
    if (ageGuideModalOpen && contentScrollRef.current) {
      contentScrollRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [ageGuideModalOpen, selectedStageId, selectedCat]);

  if (!ageGuideModalOpen) return null;

  const stage =
    AGE_CARE_STAGES.find((s) => s.id === selectedStageId) || AGE_CARE_STAGES[0];

  const categoriesToRender: {
    key: CareGuideCategory;
    title: string;
    icon: string;
    cardClass: string;
    badgeClass: string;
  }[] = [
    {
      key: 'food',
      title: 'อาหาร นม และโภชนาการ',
      icon: 'restaurant',
      cardClass: 'bg-[#FFF8F5] border-secondary-fixed',
      badgeClass: 'bg-secondary-fixed text-secondary',
    },
    {
      key: 'care',
      title: 'การดูแล การนอน และพัฒนาการ',
      icon: 'child_care',
      cardClass: 'bg-[#F2FCF9] border-primary-fixed',
      badgeClass: 'bg-primary-fixed text-primary',
    },
    {
      key: 'meds',
      title: 'การใช้ยา วิตามิน และข้อควรระวัง',
      icon: 'medication',
      cardClass: 'bg-[#FFFDF2] border-amber-200',
      badgeClass: 'bg-amber-100 text-amber-900',
    },
    {
      key: 'illnesses',
      title: 'โรคที่พบบ่อย & สัญญาณอันตราย',
      icon: 'medical_services',
      cardClass: 'bg-error-container/20 border-error/25',
      badgeClass: 'bg-error-container text-error',
    },
    {
      key: 'vaccines',
      title: 'วัคซีนหลัก & วัคซีนเสริม',
      icon: 'vaccines',
      cardClass: 'bg-[#F2F7FF] border-tertiary-fixed',
      badgeClass: 'bg-tertiary-fixed text-tertiary',
    },
  ];

  const visibleCategories =
    selectedCat === 'all'
      ? categoriesToRender
      : categoriesToRender.filter((c) => c.key === selectedCat);

  return (
    <div
      className="fixed inset-0 z-50 bg-inverse-surface/45 backdrop-blur-sm flex items-start justify-center p-2 sm:pt-6 sm:px-4 pb-4"
      role="dialog"
      aria-modal="true"
      aria-label="Age Care Guide"
    >
      <div className="bg-pure-card w-full sm:max-w-3xl rounded-3xl shadow-2xl border border-outline-variant/30 h-[92vh] sm:h-[86vh] flex flex-col overflow-hidden">
        {/* PINNED TOP HEADER + STAGE & CATEGORY SELECTORS (NEVER SHRINKS OR SCROLLS AWAY) */}
        <div className="shrink-0 px-5 sm:px-6 pt-5 pb-3.5 border-b border-outline-variant/20 bg-pure-card flex flex-col gap-3">
          {/* Title Bar */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]">menu_book</span>
              </div>
              <div className="min-w-0">
                <h3 className="text-[16px] sm:text-[18px] font-extrabold text-on-surface leading-snug">
                  คู่มือดูแลลูกน้อยครบทุกช่วงเดือน & ช่วงปี
                </h3>
                <p className="text-[11px] sm:text-[12px] text-on-surface-variant truncate">
                  ครอบคลุม อาหาร · การดูแล · ยา · โรคที่พบบ่อย · วัคซีน
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAgeGuideModalOpen(false)}
              aria-label="ปิดคู่มือ"
              className="w-9 h-9 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          {/* Stage Selector (Month / Year Pills - Wrap cleanly with zero overlap) */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-on-surface-variant">
              เลือกช่วงอายุ:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {AGE_CARE_STAGES.map((s) => {
                const active = s.id === stage.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSelectedStageId(s.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] sm:text-[12px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-primary text-on-primary shadow-xs'
                        : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    {s.shortLabelTh}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Category Filter Tabs (Wrap cleanly with zero overlap) */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-bold text-on-surface-variant">
              เลือกหมวดคำแนะนำ:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {CATEGORY_TABS.map((cat) => {
                const active = selectedCat === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCat(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? cat.toneClass
                        : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[14px] shrink-0">{cat.icon}</span>
                    <span>{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* SCROLLABLE BODY (RESETS TO TOP ON EVERY STAGE / CATEGORY CHANGE) */}
        <div
          ref={contentScrollRef}
          className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4 flex flex-col gap-3.5"
        >
          {/* Stage Header Summary */}
          <div className="bg-gradient-to-r from-primary-fixed/30 to-amber-50 border border-outline-variant/25 rounded-2xl p-4 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <span className="text-[15px] font-extrabold text-primary">{stage.labelTh}</span>
              <span className="text-[11px] font-semibold text-on-surface-variant">
                {stage.labelEn}
              </span>
            </div>
            <p className="text-[12px] text-on-surface leading-relaxed">{stage.summaryTh}</p>
          </div>

          {/* Category Cards */}
          <div className="flex flex-col gap-3">
            {visibleCategories.map((cat) => {
              const detail = stage[cat.key];
              return (
                <div
                  key={cat.key}
                  className={`rounded-2xl p-4 border ${cat.cardClass} flex flex-col gap-2.5`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-8 h-8 rounded-xl ${cat.badgeClass} flex items-center justify-center shrink-0`}
                    >
                      <span className="material-symbols-outlined text-[18px]">{cat.icon}</span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-on-surface-variant block">
                        {cat.title}
                      </span>
                      <h4 className="text-[14px] font-extrabold text-on-surface leading-snug">
                        {detail.headline}
                      </h4>
                    </div>
                  </div>

                  <ul className="space-y-1.5 pl-1">
                    {detail.bullets.map((b, idx) => (
                      <li
                        key={idx}
                        className="text-[12px] text-on-surface leading-relaxed flex items-start gap-2"
                      >
                        <span className="text-primary font-bold mt-0.5">•</span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>

                  {detail.caution && (
                    <div className="p-2.5 rounded-xl bg-error-container/35 border border-error/25 text-[11px] font-semibold text-error flex items-start gap-1.5">
                      <span className="material-symbols-outlined text-[15px] shrink-0 mt-0.5">
                        warning
                      </span>
                      <span>ข้อควรระวัง: {detail.caution}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* PINNED FOOTER */}
        <div className="shrink-0 px-5 sm:px-6 py-3 border-t border-outline-variant/20 bg-pure-card flex items-center justify-between gap-3">
          <span className="text-[11px] text-on-surface-variant">
            หมายเหตุ: ข้อมูลนี้ใช้ประกอบการดูแลเบื้องต้น หากมีอาการผิดปกติควรปรึกษากุมารแพทย์
          </span>
          <button
            type="button"
            onClick={() => setAgeGuideModalOpen(false)}
            className="px-6 py-2 rounded-full bg-primary text-on-primary text-[13px] font-bold shrink-0 cursor-pointer"
          >
            ปิดคู่มือ
          </button>
        </div>
      </div>
    </div>
  );
}
