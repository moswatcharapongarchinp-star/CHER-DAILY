import React, { useMemo, useState } from 'react';
import { useBaby } from '../context/BabyContext';
import type { ActivityType } from '../types/baby';
import {
  formatDiaperVolumeLabel,
  formatDurationThai,
  formatVolume,
  getLocalDateIso,
} from '../utils/formatters';

export function ActivityLogsView() {
  const {
    activeChild,
    logs,
    openEditLog,
    deleteLog,
    setQuickLogModal,
    searchQuery,
    setSearchQuery,
    preferences,
  } = useBaby();

  const [typeFilter, setTypeFilter] = useState<'all' | ActivityType>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday'>('all');

  const todayIso = getLocalDateIso(0);
  const yesterdayIso = getLocalDateIso(-1);
  const isEn = preferences.language === 'en';

  const filteredLogs = useMemo(() => {
    return logs
      .filter((l) => l.childId === activeChild.id)
      .filter((l) => {
        if (dateFilter === 'today') return l.dateIso === todayIso;
        if (dateFilter === 'yesterday') return l.dateIso === yesterdayIso;
        return true;
      })
      .filter((l) => (typeFilter === 'all' ? true : l.type === typeFilter))
      .filter((l) => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          l.title.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q) ||
          l.caregiver.toLowerCase().includes(q) ||
          (l.foodDescription && l.foodDescription.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => `${b.dateIso} ${b.time}`.localeCompare(`${a.dateIso} ${a.time}`));
  }, [logs, activeChild.id, dateFilter, typeFilter, searchQuery, todayIso, yesterdayIso]);

  const totalMilkMl = filteredLogs.reduce((s, l) => s + (l.milkMl || 0), 0);
  const totalSleepMin = filteredLogs
    .filter((l) => l.type === 'sleep' || l.type === 'wake')
    .reduce((s, l) => s + (l.durationMinutes || 0), 0);
  const diaperCount = filteredLogs.filter((l) => l.type === 'diaper').length;

  const formatDateBadge = (dateIso: string) => {
    if (dateIso === todayIso) return isEn ? 'Today' : 'วันนี้';
    if (dateIso === yesterdayIso) return isEn ? 'Yesterday' : 'เมื่อวาน';
    return dateIso;
  };

  return (
    <div className="flex flex-col w-full pb-8 gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] sm:text-[26px] font-extrabold text-on-surface tracking-tight">
            {isEn ? `Activity Logs · ${activeChild.nickname}` : `ประวัติและการบันทึก · ${activeChild.nickname}`}
          </h1>
          <p className="text-[13px] text-on-surface-variant">
            {isEn
              ? 'Search, filter, backdate, and edit all recorded logs.'
              : 'ค้นหา ดูย้อนหลัง และแก้ไขข้อมูลการให้นม อาหาร ผ้าอ้อม การนอน และสุขภาพ'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setQuickLogModal('feeding')}
          className="h-12 px-6 rounded-full bg-gradient-to-r from-primary to-primary-container text-on-primary text-[14px] font-extrabold flex items-center justify-center gap-2 shadow-[0_6px_20px_rgba(0,104,93,0.28)] hover:brightness-105 active:scale-95 transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]">add_circle</span>
          <span>{isEn ? 'Save New Log' : 'บันทึกกิจกรรมใหม่'}</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/25">
          <span className="text-[11px] font-semibold text-on-surface-variant">รายการที่แสดง</span>
          <div className="text-[22px] font-extrabold text-on-surface mt-1 tabular-nums">
            {filteredLogs.length} <span className="text-[12px] font-normal text-outline">รายการ</span>
          </div>
        </div>
        <div className="bg-surface-container-lowest rounded-2xl p-4 border border-secondary-fixed/60">
          <span className="text-[11px] font-semibold text-secondary">ปริมาณนมรวม</span>
          <div className="text-[22px] font-extrabold text-secondary mt-1 tabular-nums">
            {formatVolume(totalMilkMl, preferences.liquidUnit, preferences.language)}
          </div>
        </div>
        <div className="bg-surface-container-lowest rounded-2xl p-4 border border-tertiary-fixed/60">
          <span className="text-[11px] font-semibold text-tertiary">เวลานอนรวม</span>
          <div className="text-[22px] font-extrabold text-tertiary mt-1 tabular-nums">
            {formatDurationThai(totalSleepMin, preferences.language)}
          </div>
        </div>
        <div className="bg-surface-container-lowest rounded-2xl p-4 border border-primary-fixed/60">
          <span className="text-[11px] font-semibold text-primary">เปลี่ยนผ้าอ้อม</span>
          <div className="text-[22px] font-extrabold text-primary mt-1 tabular-nums">
            {diaperCount} <span className="text-[12px] font-normal text-outline">ครั้ง</span>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/25 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 bg-surface-container-low rounded-full px-3.5 py-2 flex-1 max-w-md">
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant">search</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isEn ? 'Search logs, food, caregiver...' : 'ค้นหาชื่อกิจกรรม, เมนูอาหาร, หมายเหตุ, ผู้บันทึก...'
            }
            className="bg-transparent border-0 outline-none w-full text-[13px] text-on-surface placeholder:text-on-surface-variant"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-on-surface-variant hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-surface-container-low rounded-full p-1">
            {(
              [
                { id: 'all', label: 'ทุกวัน' },
                { id: 'today', label: 'วันนี้' },
                { id: 'yesterday', label: 'เมื่อวาน' },
              ] as const
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDateFilter(d.id)}
                className={`px-3 py-1 rounded-full text-[12px] font-semibold cursor-pointer ${
                  dateFilter === d.id
                    ? 'bg-pure-card text-primary shadow-xs'
                    : 'text-on-surface-variant'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all', label: 'ทั้งหมด' },
                { id: 'feeding', label: 'นม/อาหาร' },
                { id: 'diaper', label: 'ผ้าอ้อม' },
                { id: 'sleep', label: 'การนอน' },
                { id: 'med', label: 'ยา/ไข้' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTypeFilter(t.id)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-semibold whitespace-nowrap cursor-pointer ${
                  typeFilter === t.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Logs List */}
      <div className="bg-surface-container-lowest rounded-3xl border border-outline-variant/25 shadow-xs overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="py-14 text-center flex flex-col items-center gap-3 px-4">
            <span className="material-symbols-outlined text-[36px] text-outline">event_note</span>
            <p className="text-[15px] font-bold text-on-surface">
              {logs.length === 0
                ? 'ยังไม่มีประวัติการบันทึกในระบบ'
                : 'ไม่พบรายการบันทึกที่ตรงกับเงื่อนไข'}
            </p>
            <p className="text-[13px] text-on-surface-variant">
              {logs.length === 0
                ? 'เริ่มต้นบันทึกมื้อนม อาหาร ผ้าอ้อม หรือการนอนได้ทันที (เลือกวันเวลาย้อนหลังได้)'
                : 'ลองล้างคำค้นหา หรือกดเพิ่มรายการบันทึกใหม่'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
              {(searchQuery || typeFilter !== 'all' || dateFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setTypeFilter('all');
                    setDateFilter('all');
                  }}
                  className="px-4 py-2 rounded-full bg-surface-container text-on-surface text-[12px] font-semibold cursor-pointer"
                >
                  ล้างตัวกรองทั้งหมด
                </button>
              )}
              <button
                type="button"
                onClick={() => setQuickLogModal('feeding')}
                className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-extrabold shadow-sm cursor-pointer"
              >
                + บันทึกกิจกรรมแรก
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-surface-container">
            {filteredLogs.map((item) => {
              const badgeColor =
                item.type === 'feeding'
                  ? 'bg-[#FFF1EB] text-secondary'
                  : item.type === 'diaper'
                    ? 'bg-[#E9FAF5] text-primary'
                    : item.type === 'sleep'
                      ? 'bg-[#EEF4FF] text-tertiary'
                      : 'bg-amber-50 text-amber-800';
              const iconName =
                item.type === 'feeding'
                  ? item.feedingKind === 'solid'
                    ? 'restaurant'
                    : 'child_care'
                  : item.type === 'diaper'
                    ? 'baby_changing_station'
                    : item.type === 'sleep'
                      ? 'bedtime'
                      : item.type === 'wake'
                        ? 'sunny'
                        : 'thermostat';

              return (
                <div
                  key={item.id}
                  className="p-4 flex items-start sm:items-center justify-between gap-4 hover:bg-surface-container-low/50 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-2xl ${badgeColor} flex items-center justify-center shrink-0`}
                    >
                      <span className="material-symbols-outlined text-[20px]">{iconName}</span>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[12px]">
                        <span className="font-bold text-on-surface tabular-nums">
                          {formatDateBadge(item.dateIso)} · {item.time} น.
                        </span>
                        <span aria-hidden="true" className="text-outline">
                          ·
                        </span>
                        <span className="font-bold text-primary">{item.title}</span>
                        {(item.milkOz || item.milkMl) && (
                          <>
                            <span aria-hidden="true" className="text-outline">
                              ·
                            </span>
                            <span className="font-semibold text-secondary tabular-nums">
                              {formatVolume(
                                item.milkMl || 0,
                                preferences.liquidUnit,
                                preferences.language,
                                item.milkOz
                              )}
                            </span>
                          </>
                        )}
                        {item.diaperVolume && (
                          <span className="px-2 py-0.5 rounded-full bg-[#E9FAF5] text-primary text-[11px] font-bold">
                            {formatDiaperVolumeLabel(item.diaperVolume, preferences.language)}
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] text-on-surface-variant mt-0.5 leading-relaxed">
                        {item.description}
                      </p>
                      <span className="text-[11px] text-outline mt-1">
                        บันทึกโดย {item.caregiver}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditLog(item)}
                      aria-label="แก้ไขรายการ"
                      title="แก้ไขข้อมูลย้อนหลัง"
                      className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-primary-fixed/30 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteLog(item.id)}
                      aria-label="ลบรายการ"
                      title="ลบรายการ"
                      className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-error-container/30 transition-colors cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
