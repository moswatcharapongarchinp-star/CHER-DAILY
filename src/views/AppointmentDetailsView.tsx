import React, { useState } from 'react';
import { IMAGES } from '../data/initialData';
import { useBaby } from '../context/BabyContext';
import { formatWeight } from '../utils/formatters';

export function AppointmentDetailsView() {
  const {
    activeChild,
    appointments,
    selectedAppointmentId,
    setActiveTab,
    updateAppointment,
    togglePreVisitItem,
    addPreVisitItem,
    addDoctorQuestion,
    toggleDoctorQuestionAnswered,
    caregivers,
    preferences,
    showToast,
  } = useBaby();

  const appointment =
    appointments.find((a) => a.id === selectedAppointmentId) || appointments[0];

  const [showMap, setShowMap] = useState(true);
  const [newPrepOpen, setNewPrepOpen] = useState(false);
  const [newPrepText, setNewPrepText] = useState('');
  const [newQuestion, setNewQuestion] = useState('');
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editTitle, setEditTitle] = useState(appointment?.title || '');
  const [editDate, setEditDate] = useState(appointment?.dateIso || '');
  const [editTime, setEditTime] = useState(appointment?.startTime || '');
  const [editClinic, setEditClinic] = useState(appointment?.clinicName || '');
  const [calcWeight, setCalcWeight] = useState(activeChild.weightKg > 0 ? activeChild.weightKg : 7.0);

  const isEn = preferences.language === 'en';

  if (!appointment) {
    return (
      <div className="bg-pure-card rounded-3xl p-8 border border-outline-variant/25 text-center flex flex-col items-center gap-4 my-6">
        <span className="material-symbols-outlined text-[40px] text-outline">event_busy</span>
        <h2 className="text-[18px] font-bold text-on-surface">
          {isEn ? 'No Appointment Selected' : 'ยังไม่มีใบนัดหมายที่เลือก'}
        </h2>
        <p className="text-[13px] text-on-surface-variant">
          {isEn
            ? 'Please create or select an appointment from the calendar first.'
            : 'กรุณาเพิ่มหรือเลือกนัดหมายจากหน้าตารางนัดหมายก่อน'}
        </p>
        <button
          type="button"
          onClick={() => setActiveTab('schedule')}
          className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-bold cursor-pointer"
        >
          ไปที่หน้าตารางนัดหมาย
        </button>
      </div>
    );
  }

  const prepDoneCount = appointment.checklist.filter((c) => c.checked).length;
  const syrupMl = ((15 * calcWeight) / 24).toFixed(1);

  const handleDownloadIcs = (provider: string) => {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'BEGIN:VEVENT',
      `SUMMARY:${appointment.title} (${activeChild.nickname})`,
      `DESCRIPTION:${appointment.subtitle}`,
      `LOCATION:${appointment.clinicName} ${appointment.clinicLocation}`,
      `DTSTART:${appointment.dateIso.replace(/-/g, '')}T${appointment.startTime.replace(':', '')}00`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `littlesteps-${appointment.dateIso}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`ส่งออกไฟล์ปฏิทินสำหรับ ${provider} แล้ว`);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    updateAppointment(appointment.id, {
      title: editTitle,
      dateIso: editDate,
      startTime: editTime,
      timeRange: `${editTime} น.`,
      clinicName: editClinic,
    });
    setEditModalOpen(false);
  };

  return (
    <div className="flex flex-col w-full pb-8 space-y-5">
      {/* TOP NAVIGATION & ACTION BANNER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('schedule')}
            aria-label={isEn ? 'Back to schedule' : 'ย้อนกลับ'}
            className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-pure-card text-on-surface shadow-xs border border-outline-variant/30 hover:bg-surface-container transition-colors group cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[22px] text-text-primary group-hover:-translate-x-0.5 transition-transform">
              arrow_back
            </span>
          </button>
          <div className="flex flex-col">
            <div className="flex items-center gap-2.5 text-[12px]">
              <span className="inline-flex items-center gap-1.5 text-primary font-bold">
                <span className="material-symbols-outlined text-[15px]">verified</span>
                {isEn ? 'Confirmed' : 'ยืนยันนัดหมายแล้ว'}
              </span>
              <span aria-hidden="true" className="text-outline">
                ·
              </span>
              <span className="text-text-muted font-medium tabular-nums">
                รหัสใบนัด {appointment.code}
              </span>
            </div>
            <span className="text-[13px] text-text-muted mt-0.5">
              ตารางนัดหมาย &gt; รายละเอียดนัดหมาย
            </span>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2 no-print">
          <button
            type="button"
            onClick={() => window.print()}
            className="h-10 px-4 rounded-full bg-pure-card text-text-primary text-[12px] font-semibold flex items-center gap-1.5 shadow-xs border border-outline-variant/30 hover:bg-surface-container transition-all whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-tertiary">print</span>
            <span>พิมพ์ใบนัด</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownloadIcs('Calendar')}
            className="h-10 px-4 rounded-full bg-pure-card text-text-primary text-[12px] font-semibold flex items-center gap-1.5 shadow-xs border border-outline-variant/30 hover:bg-surface-container transition-all whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px] text-primary">ios_share</span>
            <span>เพิ่มลงปฏิทิน (.ics)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditTitle(appointment.title);
              setEditDate(appointment.dateIso);
              setEditTime(appointment.startTime);
              setEditClinic(appointment.clinicName);
              setEditModalOpen(true);
            }}
            className="h-10 px-4 rounded-full bg-primary text-on-primary text-[12px] font-bold flex items-center gap-1.5 shadow-sm hover:bg-primary-container transition-all whitespace-nowrap cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">edit_calendar</span>
            <span>แก้ไข / เลื่อนนัด</span>
          </button>
        </div>
      </div>

      {/* HEADER HIGHLIGHT BANNER */}
      <div className="bg-gradient-to-r from-pure-card via-surface-cream to-surface-container-low rounded-3xl p-5 sm:p-6 border border-outline-variant/25 shadow-xs relative overflow-hidden">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex flex-col gap-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-[12px] font-semibold">
              <span className="inline-flex items-center gap-1 text-secondary">
                <span className="material-symbols-outlined text-[16px]">event</span>
                {appointment.thaiDateLabel}
              </span>
              <span aria-hidden="true" className="text-outline">
                ·
              </span>
              <span className="inline-flex items-center gap-1 text-tertiary">
                <span className="material-symbols-outlined text-[16px]">child_friendly</span>
                {activeChild.nickname} ({activeChild.ageLabel})
              </span>
            </div>
            <h1 className="text-[24px] sm:text-[32px] font-extrabold text-text-primary tracking-tight leading-snug">
              {appointment.title}
            </h1>
            <p className="text-[14px] text-text-muted leading-relaxed">{appointment.subtitle}</p>
          </div>

          <div className="bg-pure-card rounded-2xl p-4 shadow-xs border border-outline-variant/25 flex items-center gap-3.5 min-w-[240px] shrink-0">
            <img
              alt={activeChild.nickname}
              referrerPolicy="no-referrer"
              src={activeChild.avatarUrl}
              className="w-14 h-14 rounded-full object-cover shadow-xs bg-primary-fixed shrink-0"
            />
            <div className="flex flex-col min-w-0">
              <span className="text-[15px] font-bold text-text-primary truncate">
                {activeChild.nickname}
              </span>
              <span className="text-[12px] text-text-muted tabular-nums">
                HN: {activeChild.hn}
              </span>
              {activeChild.weightKg > 0 && (
                <span className="text-[11px] text-primary font-bold mt-0.5">
                  น้ำหนัก {formatWeight(activeChild.weightKg, preferences.weightUnit, preferences.language)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* MAIN CONTENT GRID */}
      <div className="grid grid-cols-12 gap-6 items-start">
        <div className="col-span-12 xl:col-span-8 flex flex-col gap-6">
          <div className="bg-pure-card rounded-3xl p-5 sm:p-6 border border-outline-variant/25 shadow-xs flex flex-col gap-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-surface-cream rounded-2xl p-4">
                <span className="text-[12px] font-semibold text-text-muted">เวลานัดหมาย</span>
                <p className="text-[20px] font-bold text-text-primary tabular-nums mt-1">
                  {appointment.timeRange}
                </p>
              </div>
              <div className="bg-surface-cream rounded-2xl p-4">
                <span className="text-[12px] font-semibold text-text-muted">แพทย์ผู้ตรวจ</span>
                <p className="text-[14px] font-bold text-text-primary mt-1">{appointment.doctorName}</p>
                <p className="text-[12px] text-text-muted">{appointment.doctorPhone}</p>
              </div>
              <div className="bg-surface-cream rounded-2xl p-4">
                <span className="text-[12px] font-semibold text-text-muted">สถานที่นัด</span>
                <p className="text-[14px] font-bold text-text-primary mt-1">{appointment.clinicName}</p>
                <button
                  type="button"
                  onClick={() => setShowMap((v) => !v)}
                  className="text-[11px] text-secondary font-semibold hover:underline mt-1 cursor-pointer"
                >
                  {showMap ? 'ซ่อนภาพโรงพยาบาล' : 'แสดงภาพโรงพยาบาล'}
                </button>
              </div>
            </div>

            {showMap && (
              <div className="relative rounded-2xl overflow-hidden bg-surface-container h-44 shadow-inner">
                <img
                  alt={appointment.clinicName}
                  referrerPolicy="no-referrer"
                  src={IMAGES.hospitalCampus}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex items-end p-4 text-white">
                  <span className="text-[13px] font-bold">{appointment.clinicName}</span>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-pure-card rounded-3xl p-5 border border-outline-variant/25 shadow-xs flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-bold text-text-primary">เช็กลิสต์เตรียมตัว</h3>
                <span className="text-[12px] font-bold text-primary tabular-nums">
                  {prepDoneCount}/{appointment.checklist.length}
                </span>
              </div>
              <div className="flex flex-col gap-2">
                {appointment.checklist.map((item) => (
                  <label
                    key={item.id}
                    className="flex items-start gap-2.5 p-2.5 rounded-2xl bg-surface-cream hover:bg-surface-container-low cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={() => togglePreVisitItem(appointment.id, item.id)}
                      className="mt-0.5 w-4 h-4 rounded accent-primary cursor-pointer shrink-0"
                    />
                    <span
                      className={`text-[13px] font-medium ${
                        item.checked ? 'line-through text-text-muted' : 'text-text-primary'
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
                    value={newPrepText}
                    onChange={(e) => setNewPrepText(e.target.value)}
                    placeholder="ระบุของที่ต้องเตรียม..."
                    className="flex-1 px-3 py-1.5 rounded-xl bg-surface-container-low text-[12px]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (newPrepText.trim()) {
                        addPreVisitItem(appointment.id, newPrepText.trim(), '');
                        setNewPrepText('');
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
                  className="text-primary text-[12px] font-bold flex items-center gap-1 self-end cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">add_circle</span>
                  <span>เพิ่มรายการของจำเป็น</span>
                </button>
              )}
            </div>

            <div className="bg-pure-card rounded-3xl p-5 border border-outline-variant/25 shadow-xs flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-bold text-text-primary">คำถามปรึกษาคุณหมอ</h3>
                <span className="text-[12px] font-bold text-text-muted tabular-nums">
                  {appointment.questions.length} ข้อ
                </span>
              </div>
              <div className="flex flex-col gap-2">
                {appointment.questions.map((q, idx) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => toggleDoctorQuestionAnswered(appointment.id, q.id)}
                    className="w-full text-left p-3 rounded-2xl bg-surface-cream hover:bg-surface-container-low flex items-start justify-between gap-2 cursor-pointer"
                  >
                    <span className="text-[13px] font-semibold text-text-primary">
                      {idx + 1}. {q.text}
                    </span>
                    <span className={`text-[11px] font-bold ${q.answered ? 'text-primary' : 'text-secondary'}`}>
                      {q.answered ? 'ตอบแล้ว' : 'รอถาม'}
                    </span>
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newQuestion.trim()) return;
                  addDoctorQuestion(appointment.id, newQuestion.trim());
                  setNewQuestion('');
                }}
                className="flex items-center gap-2 bg-surface-cream rounded-full px-3.5 py-1.5"
              >
                <input
                  type="text"
                  value={newQuestion}
                  onChange={(e) => setNewQuestion(e.target.value)}
                  placeholder="พิมพ์คำถามใหม่..."
                  className="bg-transparent border-0 outline-none w-full text-[12px]"
                />
                <button
                  type="submit"
                  aria-label="เพิ่มคำถาม"
                  className="w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">send</span>
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="col-span-12 xl:col-span-4 flex flex-col gap-5">
          <div className="bg-pure-card rounded-3xl p-5 border border-outline-variant/25 shadow-xs flex flex-col gap-4">
            <h3 className="text-[15px] font-bold text-text-primary">คำนวณขนาดยาลดไข้เด็ก</h3>
            <div className="bg-surface-cream rounded-2xl p-4 flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-text-muted">น้ำหนักอ้างอิง</span>
                <span className="text-[12px] font-bold text-secondary tabular-nums">
                  {calcWeight.toFixed(1)} กก.
                </span>
              </div>
              <input
                type="range"
                min={3}
                max={20}
                step={0.2}
                value={calcWeight}
                onChange={(e) => setCalcWeight(Number(e.target.value))}
                className="w-full accent-secondary cursor-pointer"
              />
              <div className="flex items-baseline gap-2 tabular-nums">
                <span className="text-[24px] text-secondary font-extrabold">{syrupMl} มล.</span>
                <span className="text-[12px] text-text-muted">(พาราเซตามอล 120 มก./5 มล.)</span>
              </div>
            </div>
          </div>

          <div className="bg-pure-card rounded-3xl p-5 border border-outline-variant/25 shadow-xs flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[15px] font-bold text-text-primary">ผู้ร่วมดูแล</span>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="text-primary text-[12px] font-semibold cursor-pointer"
              >
                จัดการ
              </button>
            </div>
            {caregivers.length === 0 ? (
              <p className="text-[12px] text-text-muted">ยังไม่มีรายชื่อผู้ร่วมดูแล</p>
            ) : (
              caregivers.map((cg) => (
                <div key={cg.id} className="text-[13px] font-semibold text-text-primary">
                  {cg.name} · <span className="text-text-muted font-normal">{cg.roleLabel}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* EDIT APPOINTMENT MODAL */}
      {editModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveEdit}
            className="bg-pure-card rounded-3xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold text-on-surface">แก้ไข / เลื่อนนัดหมาย</h3>
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[12px] font-semibold mb-1">หัวข้อนัดหมาย</label>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold mb-1">วันที่</label>
                  <input
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">เวลา</label>
                  <input
                    type="time"
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1">สถานที่</label>
                <input
                  type="text"
                  value={editClinic}
                  onChange={(e) => setEditClinic(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="px-4 py-2 rounded-full text-[13px] font-semibold text-on-surface-variant cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-bold cursor-pointer"
              >
                บันทึกการเปลี่ยนแปลง
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
