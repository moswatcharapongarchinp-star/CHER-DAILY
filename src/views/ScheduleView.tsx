import React, { useMemo, useState } from 'react';
import { useBaby } from '../context/BabyContext';
import type { Appointment, AppointmentCategory } from '../types/baby';
import { EN_MONTHS, getLocalDateIso, THAI_MONTHS } from '../utils/formatters';

const CATEGORY_META: Record<
  AppointmentCategory,
  { labelTh: string; labelEn: string; dot: string; chipBg: string; cardBg: string; icon: string }
> = {
  vaccine: {
    labelTh: 'วัคซีนตามเกณฑ์',
    labelEn: 'Vaccines',
    dot: 'bg-secondary-container',
    chipBg: 'bg-secondary-fixed/50 text-on-secondary-fixed-variant',
    cardBg: 'bg-secondary-fixed/55 text-on-secondary-fixed-variant',
    icon: 'vaccines',
  },
  checkup: {
    labelTh: 'ตรวจสุขภาพทั่วไป',
    labelEn: 'Checkups',
    dot: 'bg-tertiary',
    chipBg: 'bg-tertiary-fixed/50 text-on-tertiary-fixed-variant',
    cardBg: 'bg-tertiary-fixed/65 text-on-tertiary-fixed-variant',
    icon: 'stethoscope',
  },
  class: {
    labelTh: 'คลาสเสริมพัฒนาการ',
    labelEn: 'Dev Classes',
    dot: 'bg-soft-mint',
    chipBg: 'bg-primary-fixed/50 text-on-primary-fixed-variant',
    cardBg: 'bg-primary-fixed/45 text-on-primary-fixed-variant',
    icon: 'pool',
  },
  family: {
    labelTh: 'กิจกรรมครอบครัว',
    labelEn: 'Family',
    dot: 'bg-sunny-yellow',
    chipBg: 'bg-amber-100 text-amber-900',
    cardBg: 'bg-amber-100/80 text-amber-900',
    icon: 'park',
  },
};

export function ScheduleView() {
  const {
    activeChild,
    appointments,
    addAppointment,
    openAppointmentDetails,
    toggleAppointmentReminder,
    togglePreVisitItem,
    addPreVisitItem,
    addDoctorQuestion,
    deleteDoctorQuestion,
    openInsightsTab,
    preferences,
    showToast,
  } = useBaby();

  const isEn = preferences.language === 'en';
  const todayIso = getLocalDateIso(0);
  const now = new Date();

  const [currentMonth, setCurrentMonth] = useState({
    year: now.getFullYear(),
    monthIndex: now.getMonth(),
  });
  const [viewMode, setViewMode] = useState<'month' | 'list'>('month');
  const [categoryFilter, setCategoryFilter] = useState<'all' | AppointmentCategory>('all');
  const [selectedDayIso, setSelectedDayIso] = useState<string>(todayIso);

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(todayIso);
  const [newTime, setNewTime] = useState('10:00');
  const [newCategory, setNewCategory] = useState<AppointmentCategory>('vaccine');
  const [newLocation, setNewLocation] = useState('โรงพยาบาล / คลินิกเด็ก');

  const [newPrepOpen, setNewPrepOpen] = useState(false);
  const [newPrepTitle, setNewPrepTitle] = useState('');
  const [newQuestionText, setNewQuestionText] = useState('');
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);

  const monthPrefix = `${currentMonth.year}-${String(currentMonth.monthIndex + 1).padStart(2, '0')}`;

  const shiftMonth = (delta: number) => {
    setCurrentMonth((prev) => {
      const d = new Date(prev.year, prev.monthIndex + delta, 1);
      return { year: d.getFullYear(), monthIndex: d.getMonth() };
    });
  };

  const childAppointments = useMemo(
    () =>
      appointments.filter((a) =>
        categoryFilter === 'all' ? true : a.category === categoryFilter
      ),
    [appointments, categoryFilter]
  );

  const primaryAppointment: Appointment | undefined =
    appointments.find((a) => a.dateIso === selectedDayIso) || appointments[0];

  const calendarCells = useMemo(() => {
    const year = currentMonth.year;
    const month = currentMonth.monthIndex;
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const cells: { day: number; inMonth: boolean; dateIso: string; dayOfWeek: number }[] = [];
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevDate = new Date(year, month - 1, d);
      const iso = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, inMonth: false, dateIso: iso, dayOfWeek: cells.length % 7 });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, inMonth: true, dateIso: iso, dayOfWeek: cells.length % 7 });
    }
    while (cells.length % 7 !== 0) {
      const d = cells.length - (firstDayOfWeek + daysInMonth) + 1;
      const nextDate = new Date(year, month + 1, d);
      const iso = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ day: d, inMonth: false, dateIso: iso, dayOfWeek: cells.length % 7 });
    }
    return cells;
  }, [currentMonth]);

  const monthAppointments = useMemo(
    () => childAppointments.filter((a) => a.dateIso.startsWith(monthPrefix)),
    [childAppointments, monthPrefix]
  );

  const handleSaveNewAppointment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const [y, m, d] = newDate.split('-').map(Number);
    const parsedDate = new Date(y, (m || 1) - 1, d || 1);
    const thaiYear = parsedDate.getFullYear() + 543;
    const thaiMonth = THAI_MONTHS[parsedDate.getMonth()] || 'มกราคม';
    const dayNum = parsedDate.getDate();

    addAppointment({
      childId: activeChild.id,
      title: newTitle.trim(),
      subtitle: `${CATEGORY_META[newCategory].labelTh} · ${newLocation}`,
      category: newCategory,
      dateIso: newDate,
      thaiDateLabel: `วันที่ ${dayNum} ${thaiMonth} ${thaiYear}`,
      shortDateLabel: `${dayNum} ${thaiMonth.slice(0, 4)} • ${newTime} น.`,
      timeRange: `${newTime} น.`,
      startTime: newTime,
      clinicName: newLocation,
      clinicLocation: newLocation,
      doctorName:
        activeChild.pediatrician && activeChild.pediatrician !== '-' && activeChild.pediatrician !== '00'
          ? activeChild.pediatrician
          : 'กุมารแพทย์',
      doctorRole: 'กุมารแพทย์ประจำตัว',
      doctorPhone: '02-000-0000',
      status: 'confirmed',
      reminderSet: true,
      vaccines: [],
      checklist: [
        {
          id: `c-${Date.now()}`,
          title: 'สมุดบันทึกสุขภาพแม่และเด็ก (เล่มสีชมพู)',
          subtitle: 'นำติดตัวไปด้วยทุกครั้ง',
          checked: false,
          icon: 'menu_book',
        },
      ],
      questions: [],
    });
    setNewTitle('');
    setAddModalOpen(false);
    setSelectedDayIso(newDate);
  };

  const prepDoneCount = primaryAppointment
    ? primaryAppointment.checklist.filter((c) => c.checked).length
    : 0;

  return (
    <div className="flex flex-col w-full pb-8 space-y-6">
      {/* TOP HEADER & FILTER CONTROLS */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 text-primary text-[12px] font-semibold">
              <span className="material-symbols-outlined text-[16px]">calendar_month</span>
              <span>
                {isEn ? 'Baby Health Calendar' : 'ปฏิทินการดูแลสุขภาพลูกน้อย'}
              </span>
            </div>
            <h1 className="text-[24px] sm:text-[30px] font-extrabold text-on-surface tracking-tight leading-tight mt-0.5">
              {isEn ? 'Schedule & Appointments' : 'ตารางนัดหมายและปฏิทินสุขภาพ'}
            </h1>
            <p className="text-[13px] sm:text-[14px] text-on-surface-variant max-w-2xl mt-0.5">
              {isEn
                ? 'Plan pediatrician visits, vaccinations, developmental checks, and family activities.'
                : 'วางแผนนัดพบกุมารแพทย์ ฉีดวัคซีนตามวัย ตรวจพัฒนาการ และบันทึกกิจกรรมครอบครัว'}
            </p>
          </div>

          {/* Month Switcher, View Mode, Add CTA */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center bg-surface-container-lowest rounded-full p-1 border border-outline-variant/30 shadow-xs">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label="เดือนก่อนหน้า"
                className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_left</span>
              </button>
              <div className="px-3 flex items-center gap-1.5 text-[14px] font-bold text-on-surface whitespace-nowrap">
                <span className="material-symbols-outlined text-[17px] text-primary">event</span>
                <span>
                  {THAI_MONTHS[currentMonth.monthIndex]} {currentMonth.year + 543}
                </span>
                <span className="text-on-surface-variant text-[12px] font-normal hidden sm:inline">
                  ({EN_MONTHS[currentMonth.monthIndex]} {currentMonth.year})
                </span>
              </div>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label="เดือนถัดไป"
                className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">chevron_right</span>
              </button>
            </div>

            <div className="flex items-center bg-surface-container-low rounded-full p-1 text-on-surface-variant">
              {(
                [
                  { id: 'month', label: isEn ? 'Month' : 'รายเดือน' },
                  { id: 'list', label: isEn ? 'List' : 'รายการนัด' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id)}
                  className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    viewMode === m.id
                      ? 'bg-surface-container-lowest text-primary shadow-xs'
                      : 'hover:text-on-surface'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="h-10 px-5 rounded-full bg-primary text-on-primary text-[13px] font-extrabold flex items-center gap-1.5 shadow-[0_4px_20px_-2px_rgba(0,104,93,0.25)] hover:bg-primary-container transition-all active:scale-95 whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">add_circle</span>
              <span>{isEn ? 'New Appointment' : 'เพิ่มนัดหมายใหม่'}</span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-semibold shrink-0 transition-all cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-primary text-on-primary shadow-xs'
                : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
            }`}
          >
            <span>
              {isEn ? 'All' : 'ทั้งหมด'} ({appointments.length})
            </span>
          </button>

          {(Object.keys(CATEGORY_META) as AppointmentCategory[]).map((cat) => {
            const meta = CATEGORY_META[cat];
            const count = appointments.filter((a) => a.category === cat).length;
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-semibold shrink-0 transition-all cursor-pointer ${
                  active
                    ? 'bg-primary text-on-primary shadow-xs'
                    : `${meta.chipBg} hover:opacity-90`
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${active ? 'bg-white' : meta.dot}`} />
                <span>
                  {isEn ? meta.labelEn : meta.labelTh} ({count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* MAIN GRID LAYOUT */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN */}
        <div className="xl:col-span-8 flex flex-col gap-5">
          {viewMode === 'month' && (
            <div className="bg-surface-container-lowest rounded-3xl p-4 sm:p-6 border border-surface-container-highest/50 shadow-[0_4px_20px_-2px_rgba(255,138,101,0.06)] flex flex-col gap-4">
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center pb-1">
                {['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'].map((d, idx) => (
                  <div
                    key={d}
                    className={`text-[13px] font-bold py-1 ${
                      idx === 0 ? 'text-secondary' : idx === 6 ? 'text-tertiary' : 'text-on-surface'
                    }`}
                  >
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
                {calendarCells.map((cell, idx) => {
                  const dayEvents = childAppointments.filter((a) => a.dateIso === cell.dateIso);
                  const isToday = cell.dateIso === todayIso;
                  const isSelected = cell.dateIso === selectedDayIso;
                  const firstEvent = dayEvents[0];
                  const isVaccineHighlight = firstEvent?.category === 'vaccine';

                  return (
                    <button
                      key={`${cell.dateIso}-${idx}`}
                      type="button"
                      onClick={() => {
                        if (!cell.inMonth) return;
                        setSelectedDayIso(cell.dateIso);
                        if (dayEvents.length === 0) {
                          setNewDate(cell.dateIso);
                        }
                      }}
                      className={`min-h-[68px] sm:min-h-[92px] p-1.5 sm:p-2 rounded-2xl flex flex-col justify-between text-left transition-all relative cursor-pointer ${
                        !cell.inMonth
                          ? 'bg-surface-cream/50 text-on-surface-variant/35 cursor-default'
                          : isVaccineHighlight
                            ? 'bg-secondary-fixed/35 ring-2 ring-secondary-container shadow-sm'
                            : isSelected
                              ? 'bg-pure-card ring-2 ring-primary shadow-sm'
                              : isToday
                                ? 'bg-surface-container-low ring-1 ring-primary/40'
                                : 'bg-surface hover:bg-surface-container-low'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`text-[12px] sm:text-[13px] font-bold tabular-nums ${
                            isVaccineHighlight
                              ? 'w-6 h-6 rounded-full bg-secondary-container text-on-secondary flex items-center justify-center'
                              : isToday
                                ? 'text-primary'
                                : cell.dayOfWeek === 0 && cell.inMonth
                                  ? 'text-secondary'
                                  : cell.dayOfWeek === 6 && cell.inMonth
                                    ? 'text-tertiary'
                                    : ''
                          }`}
                        >
                          {cell.day}
                        </span>
                        {isToday && (
                          <span className="hidden sm:inline text-[10px] font-bold text-primary">
                            วันนี้
                          </span>
                        )}
                        {firstEvent && (
                          <span
                            className={`material-symbols-outlined text-[14px] hidden sm:inline ${
                              firstEvent.category === 'vaccine'
                                ? 'text-secondary'
                                : firstEvent.category === 'checkup'
                                  ? 'text-tertiary'
                                  : 'text-primary'
                            }`}
                          >
                            {CATEGORY_META[firstEvent.category].icon}
                          </span>
                        )}
                      </div>

                      {firstEvent ? (
                        <>
                          <div
                            className={`hidden sm:flex mt-1 rounded-lg p-1.5 flex-col gap-0.5 w-full ${
                              CATEGORY_META[firstEvent.category].cardBg
                            }`}
                          >
                            <span className="text-[11px] font-bold truncate leading-tight">
                              {firstEvent.title}
                            </span>
                            <span className="text-[10px] opacity-85 truncate tabular-nums">
                              {firstEvent.startTime} น.
                            </span>
                          </div>
                          <div className="flex sm:hidden items-center justify-center w-full gap-0.5 mt-1">
                            {dayEvents.map((ev) => (
                              <span
                                key={ev.id}
                                className={`w-1.5 h-1.5 rounded-full ${
                                  CATEGORY_META[ev.category].dot
                                }`}
                              />
                            ))}
                          </div>
                        </>
                      ) : (
                        cell.inMonth && (
                          <div className="hidden sm:flex opacity-0 hover:opacity-100 justify-end w-full">
                            <span className="material-symbols-outlined text-[15px] text-primary">
                              add
                            </span>
                          </div>
                        )
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between pt-3 border-t border-surface-container gap-3 text-[12px] text-on-surface-variant">
                <div className="flex items-center gap-4 flex-wrap font-medium">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-secondary-container" />
                    วัคซีนตามเกณฑ์
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-tertiary" />
                    ตรวจสุขภาพ
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-soft-mint" />
                    คลาสพัฒนาการ
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-sunny-yellow" />
                    กิจกรรมครอบครัว
                  </span>
                </div>
                <span className="text-[11px] flex items-center gap-1">
                  <span className="material-symbols-outlined text-[15px] text-primary">
                    touch_app
                  </span>
                  แตะวันที่เพื่อเลือกวันนัด
                </span>
              </div>
            </div>
          )}

          {viewMode === 'list' && (
            <div className="bg-surface-container-lowest rounded-3xl p-5 border border-surface-container-highest/50 shadow-sm flex flex-col gap-3">
              <h2 className="text-[16px] font-bold text-on-surface">
                รายการนัดหมายทั้งหมด ({monthAppointments.length} รายการในเดือนนี้)
              </h2>

              {childAppointments.length === 0 ? (
                <div className="py-10 text-center text-[13px] text-on-surface-variant">
                  ยังไม่มีนัดหมายที่บันทึกไว้
                </div>
              ) : (
                childAppointments.map((apt) => {
                  const meta = CATEGORY_META[apt.category];
                  return (
                    <button
                      key={apt.id}
                      type="button"
                      onClick={() => openAppointmentDetails(apt.id)}
                      className="w-full text-left p-4 rounded-2xl bg-surface-container-low/70 hover:bg-surface-container border border-outline-variant/25 flex items-center justify-between gap-4 transition-colors cursor-pointer"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-2xl ${meta.chipBg} flex items-center justify-center shrink-0`}
                        >
                          <span className="material-symbols-outlined text-[22px]">{meta.icon}</span>
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex items-center gap-2 text-[12px] text-on-surface-variant">
                            <span className="font-bold text-primary">{meta.labelTh}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{apt.shortDateLabel}</span>
                          </div>
                          <span className="text-[15px] font-bold text-on-surface truncate">
                            {apt.title}
                          </span>
                          <span className="text-[12px] text-on-surface-variant truncate">
                            {apt.clinicName} · {apt.doctorName}
                          </span>
                        </div>
                      </div>
                      <span className="material-symbols-outlined text-outline shrink-0">
                        chevron_right
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {/* Vaccine Book Banner */}
          <div className="bg-gradient-to-r from-primary-fixed/35 via-cream-canvas to-secondary-fixed/35 rounded-3xl p-4 sm:p-5 border border-outline-variant/25 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-full bg-pure-card flex items-center justify-center text-primary shadow-xs shrink-0">
                <span className="material-symbols-outlined text-[22px]">verified</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[15px] font-bold text-on-surface">
                  สมุดวัคซีนดิจิทัล
                </span>
                <span className="text-[12px] text-on-surface-variant">
                  บันทึกและติดตามประวัติการรับวัคซีนตามช่วงวัยของลูกน้อย
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openInsightsTab('vaccines')}
              className="px-4 py-2 rounded-full bg-pure-card text-primary text-[13px] font-bold shadow-xs hover:bg-surface-container transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              เปิดสมุดวัคซีน
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="xl:col-span-4 flex flex-col gap-5">
          {!primaryAppointment ? (
            <div className="bg-pure-card rounded-3xl p-6 border border-outline-variant/30 shadow-xs text-center flex flex-col items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-primary-fixed/40 text-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[28px]">event_available</span>
              </div>
              <h3 className="text-[16px] font-extrabold text-on-surface">
                ยังไม่มีนัดหมายในปฏิทิน
              </h3>
              <p className="text-[13px] text-on-surface-variant">
                เลือกวันที่บนปฏิทิน หรือกดเพิ่มนัดฉีดวัคซีน/ตรวจสุขภาพลูกน้อยได้เลย
              </p>
              <button
                type="button"
                onClick={() => setAddModalOpen(true)}
                className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-extrabold shadow-sm cursor-pointer"
              >
                + เพิ่มนัดหมายแรก
              </button>
            </div>
          ) : (
            <>
              <div className="bg-pure-card rounded-3xl p-5 border border-secondary-fixed/60 shadow-[0_8px_24px_-4px_rgba(253,136,99,0.14)] relative overflow-hidden flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-secondary tracking-wide">
                    {selectedDayIso === primaryAppointment.dateIso
                      ? 'รายละเอียดนัดหมายที่เลือก'
                      : 'นัดหมายถัดไป'}
                  </span>
                  <span className="flex items-center gap-1 text-[12px] font-bold text-on-secondary-container">
                    <span className="material-symbols-outlined text-[16px]">alarm</span>
                    <span>{primaryAppointment.shortDateLabel}</span>
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-start gap-2 text-secondary text-[20px] font-extrabold leading-snug">
                    <span className="material-symbols-outlined text-[24px] mt-0.5 shrink-0">
                      {CATEGORY_META[primaryAppointment.category].icon}
                    </span>
                    <span>{primaryAppointment.title}</span>
                  </div>
                  <p className="text-[13px] text-on-surface-variant leading-relaxed">
                    {primaryAppointment.subtitle}
                  </p>
                </div>

                <div className="bg-surface-cream rounded-2xl p-3.5 flex flex-col gap-2 text-[13px]">
                  <div className="flex items-center gap-2 font-semibold text-on-surface">
                    <span className="material-symbols-outlined text-[17px] text-primary">
                      event_available
                    </span>
                    <span>{primaryAppointment.thaiDateLabel}</span>
                  </div>
                  <div className="flex items-center gap-2 text-on-surface tabular-nums">
                    <span className="material-symbols-outlined text-[17px] text-secondary">
                      schedule
                    </span>
                    <span>{primaryAppointment.timeRange}</span>
                  </div>
                  <div className="flex items-start gap-2 text-on-surface">
                    <span className="material-symbols-outlined text-[17px] text-tertiary mt-0.5">
                      local_hospital
                    </span>
                    <div className="flex flex-col">
                      <span className="font-medium">{primaryAppointment.clinicName}</span>
                      <span className="text-[12px] text-on-surface-variant">
                        {primaryAppointment.clinicLocation}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => openAppointmentDetails(primaryAppointment.id)}
                    className="h-11 rounded-full bg-primary text-on-primary text-[13px] font-bold flex items-center justify-center gap-1.5 shadow-xs hover:bg-primary-container transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[17px]">checklist</span>
                    <span>ดูรายละเอียด</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleAppointmentReminder(primaryAppointment.id)}
                    className={`h-11 rounded-full text-[13px] font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      primaryAppointment.reminderSet
                        ? 'bg-primary-fixed/50 text-on-primary-fixed'
                        : 'bg-surface-container text-on-surface hover:bg-surface-container-high'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[17px]">
                      {primaryAppointment.reminderSet ? 'notifications_active' : 'alarm_add'}
                    </span>
                    <span>{primaryAppointment.reminderSet ? 'ตั้งเตือนแล้ว' : 'ตั้งเตือนนัด'}</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setRescheduleModalOpen(true)}
                  className="text-[12px] font-semibold text-secondary hover:underline text-center cursor-pointer"
                >
                  ต้องการเลื่อนนัด? ดูเบอร์ติดต่อคลินิก
                </button>
              </div>

              {/* PRE-VISIT CHECKLIST */}
              <div className="bg-pure-card rounded-3xl p-5 border border-surface-container-highest/50 shadow-xs flex flex-col gap-3.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-soft-mint/20 text-primary flex items-center justify-center">
                      <span className="material-symbols-outlined text-[18px]">backpack</span>
                    </div>
                    <span className="text-[15px] font-bold text-on-surface">
                      สิ่งที่ต้องเตรียมไปพบแพทย์
                    </span>
                  </div>
                  <span className="text-[12px] text-primary font-bold tabular-nums">
                    พร้อม {prepDoneCount}/{primaryAppointment.checklist.length}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  {primaryAppointment.checklist.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-3 p-2.5 rounded-2xl bg-surface hover:bg-surface-container-low transition-colors cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => togglePreVisitItem(primaryAppointment.id, item.id)}
                        className="w-4 h-4 rounded accent-primary cursor-pointer shrink-0"
                      />
                      <span
                        className={`text-[13px] ${
                          item.checked ? 'line-through text-outline' : 'text-on-surface font-medium'
                        }`}
                      >
                        {item.title}
                      </span>
                    </label>
                  ))}
                </div>

                {newPrepOpen ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newPrepTitle}
                      onChange={(e) => setNewPrepTitle(e.target.value)}
                      placeholder="เพิ่มของที่ต้องเตรียม..."
                      className="flex-1 px-3 py-1.5 rounded-xl bg-surface-container-low text-[12px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (newPrepTitle.trim()) {
                          addPreVisitItem(primaryAppointment.id, newPrepTitle.trim(), '');
                          setNewPrepTitle('');
                          setNewPrepOpen(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-xl bg-primary text-on-primary text-[12px] font-bold cursor-pointer"
                    >
                      เพิ่ม
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setNewPrepOpen(true)}
                    className="text-primary flex items-center gap-1 text-[12px] font-semibold cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span>
                    <span>เพิ่มรายการเตรียมของ</span>
                  </button>
                )}
              </div>

              {/* QUESTIONS FOR DOCTOR */}
              <div className="bg-pure-card rounded-3xl p-5 border border-surface-container-highest/50 shadow-xs flex flex-col gap-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[15px] font-bold text-on-surface">
                    คำถามที่อยากปรึกษาคุณหมอ
                  </span>
                  <span className="text-[12px] text-on-surface-variant tabular-nums">
                    {primaryAppointment.questions.length} ข้อ
                  </span>
                </div>

                <div className="space-y-2">
                  {primaryAppointment.questions.map((q, i) => (
                    <div
                      key={q.id}
                      className="p-2.5 rounded-2xl bg-surface-cream text-[12px] text-on-surface flex items-start justify-between gap-2"
                    >
                      <div className="flex items-start gap-2">
                        <span className="font-bold text-primary tabular-nums">{i + 1}.</span>
                        <span>{q.text}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteDoctorQuestion(primaryAppointment.id, q.id)}
                        aria-label="ลบคำถาม"
                        className="text-on-surface-variant hover:text-error shrink-0 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]">close</span>
                      </button>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newQuestionText.trim()) return;
                    addDoctorQuestion(primaryAppointment.id, newQuestionText.trim());
                    setNewQuestionText('');
                  }}
                  className="relative"
                >
                  <input
                    type="text"
                    value={newQuestionText}
                    onChange={(e) => setNewQuestionText(e.target.value)}
                    placeholder="พิมพ์ข้อสงสัยที่ต้องการถามหมอ..."
                    className="w-full pl-3.5 pr-10 py-2.5 bg-surface-container-low rounded-full text-[12px] text-on-surface"
                  />
                  <button
                    type="submit"
                    aria-label="เพิ่มคำถาม"
                    className="absolute right-1.5 top-1.5 w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">send</span>
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ADD NEW APPOINTMENT MODAL */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveNewAppointment}
            className="bg-pure-card rounded-3xl max-w-lg w-full p-6 shadow-2xl flex flex-col gap-4 border border-outline-variant/30"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[18px] font-bold text-on-surface">เพิ่มนัดหมายใหม่</h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-semibold text-on-surface mb-1">
                  หัวข้อนัดหมาย
                </label>
                <input
                  required
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="เช่น วัคซีน 6 เดือน, นัดตรวจพัฒนาการ"
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-low text-[13px] text-on-surface"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold text-on-surface mb-1">
                    วันที่
                  </label>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px] text-on-surface"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-on-surface mb-1">
                    เวลา
                  </label>
                  <input
                    type="time"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px] text-on-surface"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-on-surface mb-1.5">
                  หมวดหมู่นัดหมาย
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(CATEGORY_META) as AppointmentCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setNewCategory(cat)}
                      className={`py-2 px-3 rounded-full text-[12px] font-semibold flex items-center gap-1.5 justify-center transition-all cursor-pointer ${
                        newCategory === cat
                          ? 'bg-secondary-fixed/70 text-on-secondary-fixed-variant ring-2 ring-secondary-container'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${CATEGORY_META[cat].dot}`} />
                      <span>{CATEGORY_META[cat].labelTh}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-on-surface mb-1">
                  สถานที่ / โรงพยาบาล
                </label>
                <input
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px] text-on-surface"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="px-5 py-2.5 rounded-full text-on-surface-variant text-[13px] font-semibold hover:bg-surface-container cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-extrabold shadow-sm cursor-pointer"
              >
                บันทึกนัดหมาย
              </button>
            </div>
          </form>
        </div>
      )}

      {/* RESCHEDULE CONTACT MODAL */}
      {rescheduleModalOpen && primaryAppointment && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-pure-card rounded-3xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold text-on-surface">ติดต่อคลินิกเพื่อเลื่อนนัด</h3>
              <button
                type="button"
                onClick={() => setRescheduleModalOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <div className="p-4 rounded-2xl bg-surface-container-low flex flex-col gap-1">
              <span className="text-[14px] font-bold text-on-surface">
                {primaryAppointment.clinicName}
              </span>
              <span className="text-[12px] text-on-surface-variant">
                {primaryAppointment.clinicLocation}
              </span>
              <span className="text-[14px] font-bold text-primary mt-2 tabular-nums">
                โทร: {primaryAppointment.doctorPhone}
              </span>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(primaryAppointment.doctorPhone).catch(() => {});
                  showToast('คัดลอกเบอร์โทรศัพท์แผนกเด็กแล้ว');
                  setRescheduleModalOpen(false);
                }}
                className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-bold cursor-pointer"
              >
                คัดลอกเบอร์โทร
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
