import React, { useState } from 'react';
import { IMAGES } from '../data/initialData';
import { useBaby } from '../context/BabyContext';
import type { NavTab } from '../types/baby';
import { formatTimer } from '../utils/formatters';

interface NavItem {
  id: NavTab;
  labelTh: string;
  labelEn: string;
  mobileLabelTh: string;
  mobileLabelEn: string;
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    labelTh: 'แดชบอร์ดสรุปรายวัน',
    labelEn: 'Daily Dashboard',
    mobileLabelTh: 'แดชบอร์ด',
    mobileLabelEn: 'Home',
    icon: 'grid_view',
  },
  {
    id: 'activity-logs',
    labelTh: 'ประวัติและการบันทึก',
    labelEn: 'Activity Logs',
    mobileLabelTh: 'บันทึก',
    mobileLabelEn: 'Logs',
    icon: 'baby_changing_station',
  },
  {
    id: 'insights',
    labelTh: 'สถิติและพัฒนาการ',
    labelEn: 'Insights & Growth',
    mobileLabelTh: 'พัฒนาการ',
    mobileLabelEn: 'Growth',
    icon: 'insights',
  },
  {
    id: 'schedule',
    labelTh: 'ตารางนัดหมายรายเดือน',
    labelEn: 'Monthly Schedule',
    mobileLabelTh: 'ตารางนัด',
    mobileLabelEn: 'Schedule',
    icon: 'calendar_month',
  },
  {
    id: 'settings',
    labelTh: 'โปรไฟล์และการตั้งค่า',
    labelEn: 'Profile & Settings',
    mobileLabelTh: 'โปรไฟล์',
    mobileLabelEn: 'Profile',
    icon: 'tune',
  },
];

function LittleStepsLogo() {
  return (
    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-primary-fixed to-emerald-200 flex items-center justify-center p-1.5 shadow-sm shrink-0">
      <svg viewBox="0 0 36 36" className="w-full h-full" fill="none" aria-hidden="true">
        <ellipse cx="13" cy="21" rx="4.2" ry="6.2" transform="rotate(-12 13 21)" fill="#00685d" />
        <circle cx="9.5" cy="12" r="1.4" fill="#00685d" />
        <circle cx="13" cy="11" r="1.4" fill="#00685d" />
        <circle cx="16.2" cy="12.5" r="1.3" fill="#00685d" />
        <ellipse cx="23.5" cy="16.5" rx="3.8" ry="5.5" transform="rotate(14 23.5 16.5)" fill="#fd8863" />
        <circle cx="21" cy="8.5" r="1.2" fill="#fd8863" />
        <circle cx="24" cy="7.8" r="1.2" fill="#fd8863" />
        <circle cx="26.8" cy="9.2" r="1.1" fill="#fd8863" />
      </svg>
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    activeTab,
    setActiveTab,
    childrenList,
    hasProfile,
    activeChild,
    setActiveChildId,
    setQuickLogModal,
    setFussyModalOpen,
    feedingSchedule,
    sleepTimer,
    toggleSleepTimer,
    feedingTimer,
    searchQuery,
    setSearchQuery,
    preferences,
    reminders,
    appointments,
    logs,
    openAppointmentDetails,
    toast,
    user,
    authLoading,
    signInWithGoogle,
    familyMembers,
    accountOwnerRecorder,
  } = useBaby();

  const [childMenuOpen, setChildMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const isEn = preferences.language === 'en';
  const isNavActive = (id: NavTab) =>
    activeTab === id || (id === 'schedule' && activeTab === 'appointment-details');

  const enabledRemindersCount = reminders.filter((r) => r.enabled).length;
  const recentLogs = logs.slice(0, 2);
  const nextAppointment = appointments[0];

  return (
    <div className="min-h-screen bg-background text-on-surface flex flex-col">
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-72 bg-surface-container-lowest border-r border-surface-container-highest/60 shadow-[4px_0_24px_rgba(0,104,93,0.03)] z-50 flex-col justify-between py-6 px-4">
        <div className="flex flex-col gap-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2.5 px-2 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-primary rounded-xl"
          >
            <LittleStepsLogo />
            <div className="flex flex-col">
              <span className="text-[16px] text-primary font-bold leading-tight tracking-tight whitespace-nowrap">
                LittleSteps
              </span>
              <span className="text-[11px] font-semibold text-on-surface-variant tracking-wide whitespace-nowrap">
                {isEn ? 'Baby Care & Growth' : 'บันทึกกิจวัตรลูกน้อย'}
              </span>
            </div>
          </button>

          {/* Child Profile Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setChildMenuOpen((v) => !v)}
              className="w-full bg-surface-container-low/80 border border-outline-variant/30 rounded-2xl p-2.5 flex items-center justify-between transition-all hover:bg-surface-container cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  alt={activeChild.nickname}
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-full object-cover shrink-0 ring-2 ring-emerald-300/50 bg-primary-fixed"
                  src={activeChild.avatarUrl}
                />
                <div className="flex flex-col min-w-0 text-left">
                  <span className="text-[14px] text-on-surface font-semibold truncate">
                    {hasProfile ? activeChild.nickname : isEn ? 'No Profile Yet' : 'ยังไม่มีโปรไฟล์'}
                  </span>
                  <span className="text-[11px] text-primary font-medium truncate">
                    {hasProfile ? activeChild.ageLabel : isEn ? 'Tap to add baby profile' : 'แตะเพื่อเพิ่มข้อมูลลูกน้อย'}
                  </span>
                </div>
              </div>
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant shrink-0">
                unfold_more
              </span>
            </button>

            {childMenuOpen && (
              <div className="absolute left-0 right-0 top-full mt-2 bg-pure-card border border-outline-variant/40 rounded-2xl shadow-xl p-1.5 z-50">
                {childrenList.map((child) => (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => {
                      setActiveChildId(child.id);
                      setChildMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 p-2 rounded-xl text-left transition-colors ${
                      child.id === activeChild.id
                        ? 'bg-primary-fixed/35 text-on-primary-fixed font-semibold'
                        : 'hover:bg-surface-container-low text-on-surface'
                    }`}
                  >
                    <img
                      alt={child.nickname}
                      referrerPolicy="no-referrer"
                      src={child.avatarUrl}
                      className="w-8 h-8 rounded-full object-cover shrink-0 bg-primary-fixed"
                    />
                    <div className="flex flex-col min-w-0 flex-1">
                      <span className="text-[13px] font-semibold truncate">{child.nickname}</span>
                      <span className="text-[11px] text-on-surface-variant truncate">
                        {child.ageLabel}
                      </span>
                    </div>
                    {child.id === activeChild.id && (
                      <span className="material-symbols-outlined text-[16px] text-primary">
                        check_circle
                      </span>
                    )}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setChildMenuOpen(false);
                    setActiveTab('settings');
                  }}
                  className="w-full mt-1 flex items-center gap-2 p-2 rounded-xl text-[12px] font-semibold text-primary hover:bg-surface-container-low transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">person_add</span>
                  <span>{isEn ? 'Manage Baby Profiles' : 'จัดการ / เพิ่มโปรไฟล์ลูกน้อย'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex flex-col gap-1.5" aria-label="Primary Navigation">
            {NAV_ITEMS.map((item) => {
              const active = isNavActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl text-[14px] transition-all text-left whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary font-semibold shadow-[0_4px_16px_rgba(0,104,93,0.18)]'
                      : 'text-on-surface-variant font-semibold hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  <span
                    className={`material-symbols-outlined text-[20px] ${
                      active ? 'text-on-primary' : 'text-primary/75'
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span className="truncate">{isEn ? item.labelEn : item.labelTh}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Reminder Card (Dynamic from feedingSchedule) */}
        <div className="flex flex-col gap-3 px-1">
          <div className="bg-gradient-to-br from-[#FFF3EE] to-[#FFE8DF] border border-secondary-fixed rounded-2xl p-4 flex flex-col gap-1.5 shadow-sm">
            <div className="flex items-center gap-1.5 text-secondary">
              <span className="material-symbols-outlined text-[16px]">notifications_active</span>
              <span className="text-[11px] font-bold tracking-wide">
                {isEn ? 'Next Feeding Schedule' : 'รอบให้นมถัดไป'}
              </span>
            </div>
            {feedingSchedule.hasData ? (
              <>
                <p className="text-[13px] text-on-surface font-extrabold leading-snug tabular-nums">
                  {feedingSchedule.nextFeedTimeLabel} น.
                  {feedingSchedule.isProportionalEarly && (
                    <span className="text-[11px] font-semibold text-secondary block">
                      (รอบใหญ่ {feedingSchedule.majorFeedTimeLabel} น.)
                    </span>
                  )}
                </p>
                <div className="w-full bg-pure-card/80 h-1.5 rounded-full overflow-hidden mt-0.5">
                  <div
                    className="h-full bg-secondary rounded-full transition-all"
                    style={{ width: `${feedingSchedule.progressPct}%` }}
                  />
                </div>
                <span className="text-[11px] text-secondary font-medium tabular-nums">
                  ทานแล้ว {feedingSchedule.cycleConsumedOz}/{feedingSchedule.targetPerMealOz} ออนซ์ · ทุก{' '}
                  {feedingSchedule.intervalHours} ชม.
                </span>
              </>
            ) : (
              <>
                <p className="text-[12px] text-on-surface font-semibold leading-snug">
                  {isEn ? 'No feeding logged yet' : 'ยังไม่มีรอบนมที่บันทึกไว้'}
                </p>
                <span className="text-[11px] text-secondary font-medium tabular-nums">
                  ตั้งเป้า {feedingSchedule.targetPerMealOz} ออนซ์ / ทุก {feedingSchedule.intervalHours} ชม.
                </span>
              </>
            )}
          </div>
          <div className="pt-1 flex items-center justify-between px-2 text-on-surface-variant text-[11px]">
            <span>{isEn ? 'Smart Alerts' : 'การแจ้งเตือน'}</span>
            <span className="text-primary font-semibold tabular-nums">
              {enabledRemindersCount} {isEn ? 'on' : 'รายการเปิดอยู่'}
            </span>
          </div>

          {/* Google Account Sync Card */}
          {!authLoading && (
            user ? (
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="flex items-center gap-2.5 p-2.5 rounded-2xl bg-surface-container-low/90 border border-outline-variant/30 hover:bg-surface-container transition-colors text-left cursor-pointer"
              >
                <img
                  alt={user.displayName || 'User'}
                  referrerPolicy="no-referrer"
                  src={user.photoURL || IMAGES.momPloy}
                  className="w-8 h-8 rounded-full object-cover shrink-0 ring-2 ring-primary/30"
                />
                <div className="flex flex-col min-w-0 flex-1">
                  <span className="text-[12px] font-bold text-on-surface truncate">
                    {accountOwnerRecorder || user.displayName || user.email}
                  </span>
                  <span className="text-[10px] font-semibold text-primary truncate">
                    ซิงค์ผู้ดูแล {Math.max(1, familyMembers.length)} คนแล้ว
                  </span>
                </div>
                <span className="material-symbols-outlined text-[16px] text-primary shrink-0">
                  cloud_done
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl bg-pure-card border border-outline-variant/50 hover:border-primary text-[12px] font-bold text-on-surface shadow-xs transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px] text-primary">login</span>
                <span>{isEn ? 'Sign in with Google' : 'เข้าสู่ระบบด้วย Google'}</span>
              </button>
            )
          )}
        </div>
      </aside>

      {/* DESKTOP HEADER */}
      <header className="hidden lg:flex fixed top-0 left-72 right-0 h-16 bg-surface-container-lowest/85 backdrop-blur-xl border-b border-surface-container-highest/60 shadow-[0_2px_12px_rgba(0,0,0,0.02)] z-40 px-8 items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (sleepTimer.running) {
                setQuickLogModal('sleep');
              } else {
                toggleSleepTimer();
              }
            }}
            className="flex items-center gap-2 bg-[#EAF2FF] text-tertiary px-3.5 py-1.5 rounded-full text-[12px] font-semibold border border-tertiary-fixed hover:bg-tertiary-fixed/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">bedtime</span>
            <span className="tabular-nums">
              {sleepTimer.running
                ? `${isEn ? 'Sleeping' : 'กำลังนอนหลับ'} (${formatTimer(sleepTimer.elapsedSec)})`
                : isEn
                  ? 'Start Sleep Timer'
                  : 'แตะเพื่อเริ่มจับเวลานอน'}
            </span>
          </button>

          {feedingTimer.running && (
            <button
              type="button"
              onClick={() => setQuickLogModal('feeding')}
              className="flex items-center gap-1.5 bg-[#FFF1EB] text-secondary px-3.5 py-1.5 rounded-full text-[12px] font-bold border border-secondary-fixed whitespace-nowrap shrink-0 tabular-nums cursor-pointer"
            >
              <span className="material-symbols-outlined text-[15px]">timer</span>
              <span>
                {isEn ? 'Feeding' : 'กำลังจับเวลาให้นม'}: {formatTimer(feedingTimer.elapsedSec)}
              </span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {searchOpen ? (
            <div className="flex items-center gap-2 bg-surface-container-low border border-outline-variant/40 rounded-full px-3 py-1.5">
              <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (activeTab !== 'activity-logs' && e.target.value.trim().length > 0) {
                    setActiveTab('activity-logs');
                  }
                }}
                placeholder={isEn ? 'Search logs, notes...' : 'ค้นหากิจกรรม, บันทึก...'}
                className="bg-transparent border-0 outline-none text-[13px] w-44 text-on-surface placeholder:text-on-surface-variant"
                autoFocus
              />
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchOpen(false);
                }}
                className="text-on-surface-variant hover:text-on-surface cursor-pointer"
                aria-label="Close search"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setFussyModalOpen(true)}
              className="hidden xl:flex items-center gap-1.5 bg-[#FFF9E6] text-amber-900 border border-amber-200 px-3.5 py-1.5 rounded-full text-[12px] font-bold hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px] text-amber-700">psychology</span>
              <span>{isEn ? 'Fussy Analysis' : 'วิเคราะห์อาการงอแง'}</span>
            </button>
          )}

          {/* Prominent Save/Log CTA */}
          <button
            type="button"
            onClick={() => setQuickLogModal('feeding')}
            className="flex items-center gap-1.5 bg-gradient-to-r from-primary to-primary-container hover:brightness-105 text-on-primary py-2 px-5 rounded-full text-[13px] font-extrabold transition-all active:scale-95 shadow-[0_4px_16px_rgba(0,104,93,0.28)] ring-2 ring-primary-fixed/40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>{isEn ? 'Log Activity' : 'บันทึกกิจกรรม'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label={isEn ? 'Search' : 'ค้นหา'}
            className="p-2 text-on-surface-variant hover:text-on-surface rounded-full hover:bg-surface-container transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]">search</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              aria-label={isEn ? 'Notifications' : 'การแจ้งเตือน'}
              className="p-2 text-on-surface-variant hover:text-on-surface rounded-full hover:bg-surface-container transition-colors relative cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]">notifications</span>
              {(nextAppointment || feedingSchedule.hasData) && (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-secondary ring-2 ring-surface-container-lowest" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 bg-pure-card border border-outline-variant/40 rounded-2xl shadow-xl p-4 z-50">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[14px] font-bold text-on-surface">
                    {isEn ? 'Notifications' : 'การแจ้งเตือน'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-[12px] text-primary font-semibold cursor-pointer"
                  >
                    {isEn ? 'Close' : 'ปิด'}
                  </button>
                </div>
                <div className="flex flex-col gap-2.5">
                  {feedingSchedule.hasData && (
                    <div className="p-2.5 rounded-xl bg-[#FFF8F5] border border-secondary-fixed/50 text-left">
                      <p className="text-[12px] font-bold text-secondary tabular-nums">
                        รอบนมถัดไป: {feedingSchedule.nextFeedTimeLabel} น.
                        {feedingSchedule.isProportionalEarly
                          ? ` (รอบใหญ่ ${feedingSchedule.majorFeedTimeLabel} น.)`
                          : ''}
                      </p>
                      <p className="text-[11px] text-on-surface-variant mt-0.5 tabular-nums">
                        รอบนี้ทานไปแล้ว {feedingSchedule.cycleConsumedOz}/{feedingSchedule.targetPerMealOz} ออนซ์
                      </p>
                    </div>
                  )}
                  {nextAppointment && (
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        openAppointmentDetails(nextAppointment.id);
                      }}
                      className="text-left p-2.5 rounded-xl bg-surface-container-low hover:bg-surface-container transition-colors cursor-pointer"
                    >
                      <p className="text-[12px] font-bold text-primary">
                        {nextAppointment.shortDateLabel} · {nextAppointment.title}
                      </p>
                      <p className="text-[11px] text-on-surface-variant mt-0.5">
                        {nextAppointment.clinicName}
                      </p>
                    </button>
                  )}
                  {recentLogs.map((rl) => (
                    <div key={rl.id} className="p-2.5 rounded-xl bg-surface-container-low text-left">
                      <p className="text-[12px] font-semibold text-on-surface">
                        {rl.time} น. · {rl.title}
                      </p>
                      <p className="text-[11px] text-on-surface-variant mt-0.5 truncate">
                        {rl.description}
                      </p>
                    </div>
                  ))}
                  {!feedingSchedule.hasData && !nextAppointment && recentLogs.length === 0 && (
                    <div className="p-4 text-center text-[12px] text-on-surface-variant">
                      ยังไม่มีการแจ้งเตือนในระบบ
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {!authLoading && !user ? (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="ml-1 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-pure-card border border-outline-variant/50 hover:border-primary text-[12px] font-bold text-on-surface shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px] text-primary">account_circle</span>
              <span>{isEn ? 'Google Login' : 'เข้าสู่ระบบ Google'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="ml-1 flex items-center gap-2 pr-2.5 pl-1 py-1 rounded-full bg-surface-container-low border border-outline-variant/30 hover:bg-surface-container transition-colors cursor-pointer"
              title={isEn ? 'Profile & Settings' : 'โปรไฟล์และการตั้งค่า'}
            >
              <img
                alt={user?.displayName || 'Parent Profile'}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover ring-2 ring-soft-mint bg-primary-fixed"
                src={user?.photoURL || IMAGES.momPloy}
              />
              {user && (
                <span className="text-[11px] font-bold text-on-surface max-w-[90px] truncate hidden xl:inline">
                  {accountOwnerRecorder || user.displayName}
                </span>
              )}
            </button>
          )}
        </div>
      </header>

      {/* MOBILE TOP HEADER */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-surface/90 backdrop-blur-xl border-b border-outline-variant/20 z-50 px-3.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setChildMenuOpen((v) => !v)}
          className="min-h-[44px] flex items-center gap-2 py-1 pr-3 pl-1 rounded-full bg-surface-container-lowest border border-outline-variant/30 text-left shadow-xs max-w-[215px]"
        >
          <img
            alt={activeChild.nickname}
            referrerPolicy="no-referrer"
            src={activeChild.avatarUrl}
            className="w-8 h-8 rounded-full object-cover shrink-0 bg-primary-fixed"
          />
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-0.5">
              <span className="text-[13px] font-bold text-on-surface truncate">
                {hasProfile ? activeChild.nickname : 'เพิ่มโปรไฟล์'}
              </span>
              <span className="material-symbols-outlined text-[15px] text-on-surface-variant">
                expand_more
              </span>
            </div>
            <span className="text-[10px] font-medium text-primary truncate tabular-nums">
              {sleepTimer.running
                ? `กำลังหลับ ${formatTimer(sleepTimer.elapsedSec)}`
                : feedingSchedule.hasData
                  ? `นมถัดไป ${feedingSchedule.nextFeedTimeLabel} น.`
                  : 'ยังไม่มีรอบนม'}
            </span>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          {!authLoading && !user && (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              aria-label="เข้าสู่ระบบด้วย Google"
              className="w-10 h-10 rounded-full bg-pure-card border border-outline-variant/40 text-primary flex items-center justify-center shrink-0"
            >
              <span className="material-symbols-outlined text-[19px]">account_circle</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setFussyModalOpen(true)}
            aria-label="วิเคราะห์อาการงอแง"
            className="w-10 h-10 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center shrink-0"
          >
            <span className="material-symbols-outlined text-[19px]">psychology</span>
          </button>
          <button
            type="button"
            onClick={() => setQuickLogModal('feeding')}
            aria-label="Quick Log"
            className="min-h-[40px] px-3.5 rounded-full bg-primary text-on-primary text-[12px] font-extrabold flex items-center gap-1 shadow-sm whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined text-[17px]">add_circle</span>
            <span>{isEn ? 'Log' : 'บันทึก'}</span>
          </button>
        </div>

        {/* Mobile child dropdown */}
        {childMenuOpen && (
          <div className="absolute left-4 top-14 w-64 bg-pure-card border border-outline-variant/40 rounded-2xl shadow-xl p-1.5 z-50">
            {childrenList.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => {
                  setActiveChildId(child.id);
                  setChildMenuOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 p-2 rounded-xl text-left ${
                  child.id === activeChild.id ? 'bg-primary-fixed/35 font-semibold' : ''
                }`}
              >
                <img
                  alt={child.nickname}
                  referrerPolicy="no-referrer"
                  src={child.avatarUrl}
                  className="w-8 h-8 rounded-full object-cover"
                />
                <div className="flex flex-col min-w-0">
                  <span className="text-[13px] font-semibold truncate">{child.nickname}</span>
                  <span className="text-[11px] text-on-surface-variant">{child.ageLabel}</span>
                </div>
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setChildMenuOpen(false);
                setActiveTab('settings');
              }}
              className="w-full mt-1 flex items-center gap-2 p-2 rounded-xl text-[12px] font-semibold text-primary hover:bg-surface-container-low"
            >
              <span className="material-symbols-outlined text-[16px]">person_add</span>
              <span>จัดการ / เพิ่มโปรไฟล์ลูกน้อย</span>
            </button>
          </div>
        )}
      </header>

      {/* MAIN CONTENT VIEWPORT */}
      <main className="lg:pl-72 pt-16 lg:pt-20 pb-20 lg:pb-12 flex-1 w-full">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">{children}</div>
      </main>

      {/* MOBILE BOTTOM TAB BAR */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-surface-container-lowest/95 backdrop-blur-xl border-t border-outline-variant/25 shadow-[0_-2px_12px_rgba(0,0,0,0.04)]"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center min-h-[44px] py-1 rounded-xl transition-colors ${
                  active ? 'text-primary font-bold' : 'text-on-surface-variant font-medium'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-[22px] ${
                    active ? 'material-symbols-filled' : ''
                  }`}
                >
                  {item.icon}
                </span>
                <span className="text-[10px] mt-0.5 truncate max-w-full px-0.5">
                  {isEn ? item.mobileLabelEn : item.mobileLabelTh}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 lg:bottom-6 right-4 lg:right-8 z-50 bg-inverse-surface text-inverse-on-surface px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-[13px] font-medium max-w-sm"
        >
          <span className="material-symbols-outlined text-[18px] text-soft-mint">check_circle</span>
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
