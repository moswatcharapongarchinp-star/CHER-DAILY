import React, { useEffect, useState } from 'react';
import { IMAGES } from '../data/initialData';
import { useBaby } from '../context/BabyContext';

const ROLE_PRESETS = ['คุณพ่อ', 'คุณแม่', 'คุณยาย', 'คุณตา', 'พี่เลี้ยง'];

export function RoleSetupModal() {
  const {
    user,
    caregivers,
    accountOwnerRecorder,
    roleSetupModalOpen,
    dismissRoleSetupModal,
    completeRoleSetup,
    preferences,
  } = useBaby();

  const [roleInput, setRoleInput] = useState('');
  const [saving, setSaving] = useState(false);

  const isEn = preferences.language === 'en';
  const userEmail = (user?.email || '').trim().toLowerCase();

  useEffect(() => {
    if (!roleSetupModalOpen || !user) return;
    const matched = userEmail
      ? caregivers.find((c) => (c.email || '').trim().toLowerCase() === userEmail)
      : undefined;
    if (matched?.name) {
      setRoleInput(matched.name);
    } else if (
      accountOwnerRecorder &&
      accountOwnerRecorder !== user.displayName &&
      accountOwnerRecorder !== user.email
    ) {
      setRoleInput(accountOwnerRecorder);
    } else {
      setRoleInput('');
    }
  }, [roleSetupModalOpen, user, userEmail, caregivers, accountOwnerRecorder]);

  if (!roleSetupModalOpen || !user) return null;

  const existingUnassigned = caregivers.filter(
    (c) => !(c.email || '').trim() && !ROLE_PRESETS.includes(c.name.trim())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleInput.trim()) return;
    setSaving(true);
    try {
      await completeRoleSetup(roleInput);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-inverse-surface/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Role Setup"
    >
      <form
        onSubmit={handleSubmit}
        className="bg-pure-card w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl border border-outline-variant/30 max-h-[90vh] overflow-y-auto flex flex-col gap-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              alt={user.displayName || 'Google User'}
              referrerPolicy="no-referrer"
              src={user.photoURL || IMAGES.momPloy}
              className="w-11 h-11 rounded-full object-cover ring-2 ring-primary/30 shrink-0"
            />
            <div className="min-w-0">
              <h3 className="text-[17px] font-bold text-on-surface leading-snug">
                {isEn ? 'Choose Your Caregiver Role' : 'ระบุบทบาทของคุณในครอบครัว'}
              </h3>
              <p className="text-[12px] text-on-surface-variant truncate">
                {user.email || user.displayName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissRoleSetupModal}
            className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:bg-surface-container-high cursor-pointer shrink-0"
            aria-label="Close"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <p className="text-[13px] text-on-surface-variant leading-relaxed">
          {isEn
            ? 'Select or type the caregiver name you want displayed first when logging activities.'
            : 'เลือกหรือกรอกบทบาทที่ต้องการให้แสดงในช่องผู้บันทึก (จะผูกกับอีเมลนี้และขึ้นเป็นคนแรกอัตโนมัติ)'}
        </p>

        {/* Quick Presets + Existing Caregivers */}
        <div className="flex flex-col gap-2">
          <span className="text-[12px] font-bold text-on-surface-variant">
            {isEn ? 'Quick select role' : 'เลือกบทบาทด่วน'}
          </span>
          <div className="flex flex-wrap gap-2">
            {[...ROLE_PRESETS, ...existingUnassigned.map((c) => c.name)].map((preset) => {
              const selected = roleInput.trim() === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setRoleInput(preset)}
                  className={`px-3.5 py-2 rounded-full text-[13px] font-bold border transition-all cursor-pointer ${
                    selected
                      ? 'bg-primary text-on-primary border-primary shadow-xs'
                      : 'bg-surface-container-low text-on-surface border-outline-variant/30 hover:bg-surface-container'
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Role Input */}
        <div>
          <label className="block text-[12px] font-bold text-on-surface-variant mb-1.5">
            {isEn ? 'Role / Display Name' : 'ชื่อบทบาทของคุณ'}
          </label>
          <input
            required
            type="text"
            value={roleInput}
            onChange={(e) => setRoleInput(e.target.value)}
            placeholder="เช่น คุณพ่อ, คุณแม่, คุณยาย, พี่เลี้ยง..."
            autoFocus
            className="w-full px-4 py-3 rounded-2xl bg-surface-container-low border border-outline-variant/30 text-[14px] font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={dismissRoleSetupModal}
            className="px-4 min-h-[46px] rounded-full bg-surface-container-low text-[13px] font-semibold text-on-surface-variant hover:bg-surface-container cursor-pointer shrink-0"
          >
            {isEn ? 'Skip' : 'ข้ามไปก่อน'}
          </button>
          <button
            type="submit"
            disabled={!roleInput.trim() || saving}
            className="flex-1 min-h-[46px] px-5 rounded-full bg-gradient-to-r from-primary to-primary-container text-on-primary text-[14px] font-extrabold shadow-[0_6px_20px_rgba(0,104,93,0.25)] hover:brightness-105 disabled:opacity-50 cursor-pointer"
          >
            {saving
              ? isEn
                ? 'Saving...'
                : 'กำลังบันทึก...'
              : isEn
                ? 'Save Role'
                : 'บันทึกบทบาท'}
          </button>
        </div>
      </form>
    </div>
  );
}
