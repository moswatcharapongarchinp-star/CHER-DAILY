import React, { useRef, useState } from 'react';
import { IMAGES } from '../data/initialData';
import { useBaby } from '../context/BabyContext';
import {
  calculateRealtimeAge,
  formatBirthDateDisplay,
  formatWeight,
  getLocalDateIso,
  isValidIsoBirthDate,
  ozToMl,
} from '../utils/formatters';

async function compressAvatarFile(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Invalid image file'));
      image.src = objectUrl;
    });

    const renderCompressed = (size: number, quality: number): string => {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
      return canvas.toDataURL('image/jpeg', quality);
    };

    let dataUrl = renderCompressed(192, 0.8);
    if (dataUrl.length > 90000) {
      dataUrl = renderCompressed(144, 0.7);
    }
    if (dataUrl.length > 95000) {
      dataUrl = renderCompressed(112, 0.6);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function SettingsView() {
  const {
    childrenList,
    hasProfile,
    activeChild,
    setActiveChildId,
    addChild,
    updateChild,
    updateFeedingTarget,
    reminders,
    toggleReminder,
    caregivers,
    addCaregiver,
    updateCaregiver,
    removeCaregiver,
    preferences,
    updatePreferences,
    logs,
    resetAllData,
    showToast,
    user,
    authLoading,
    familyId,
    familyName,
    inviteCode,
    familyMembers,
    signInWithGoogle,
    signOutGoogle,
    joinFamilyByCode,
    leaveFamilyToOwn,
    removeFamilyMember,
    accountOwnerRecorder,
    setRoleSetupModalOpen,
  } = useBaby();

  const isEn = preferences.language === 'en';
  const enabledCount = reminders.filter((r) => r.enabled).length;

  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editNickname, setEditNickname] = useState(activeChild.nickname);
  const [editFullName, setEditFullName] = useState(activeChild.fullName);
  const [editBirthDate, setEditBirthDate] = useState(
    isValidIsoBirthDate(activeChild.birthDate) ? activeChild.birthDate : ''
  );
  const [editBloodType, setEditBloodType] = useState(activeChild.bloodType || 'O Rh+');
  const [editAllergy, setEditAllergy] = useState(activeChild.allergy);
  const [editPediatrician, setEditPediatrician] = useState(activeChild.pediatrician);
  const [editWeight, setEditWeight] = useState(String(activeChild.weightKg || ''));
  const [editAvatarUrl, setEditAvatarUrl] = useState(activeChild.avatarUrl || IMAGES.babyProm);
  const editFileInputRef = useRef<HTMLInputElement | null>(null);

  const [addChildOpen, setAddChildOpen] = useState(false);
  const [newChildNick, setNewChildNick] = useState('');
  const [newChildFull, setNewChildFull] = useState('');
  const [newChildBirthDate, setNewChildBirthDate] = useState('');
  const [newChildBlood, setNewChildBlood] = useState('O Rh+');
  const [newChildAvatarUrl, setNewChildAvatarUrl] = useState(IMAGES.babyProm);
  const addFileInputRef = useRef<HTMLInputElement | null>(null);

  const todayIso = getLocalDateIso(0);
  const editAgePreview = calculateRealtimeAge(
    editBirthDate,
    preferences.language,
    activeChild.ageLabel,
    activeChild.ageMonths,
    todayIso
  );
  const newChildAgePreview = calculateRealtimeAge(
    newChildBirthDate,
    preferences.language,
    'ยังไม่ได้ระบุวันเกิด',
    0,
    todayIso
  );

  const [inviteOpen, setInviteOpen] = useState(false);
  const [editingCaregiverId, setEditingCaregiverId] = useState<string | null>(null);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteNote, setInviteNote] = useState('');
  const [inviteRole, setInviteRole] = useState<'Full Access' | 'Helper'>('Helper');

  const [intervalInput, setIntervalInput] = useState(String(activeChild.feedingIntervalHours || 3));
  const [targetOzInput, setTargetOzInput] = useState(String(activeChild.targetPerMealOz || 4));
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [removingMember, setRemovingMember] = useState<{
    uid: string;
    label: string;
    email?: string;
  } | null>(null);
  const [removingInProgress, setRemovingInProgress] = useState(false);

  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinRoleInput, setJoinRoleInput] = useState('คุณพ่อ / ผู้ช่วยดูแล');
  const [joiningFamily, setJoiningFamily] = useState(false);

  const toneStyleMap = {
    orange: 'bg-orange-100 border-orange-200/70 text-orange-600',
    emerald: 'bg-emerald-100 border-emerald-200/70 text-primary',
    indigo: 'bg-indigo-100 border-indigo-200/70 text-indigo-700',
    amber: 'bg-amber-100 border-amber-200/70 text-amber-800',
    sky: 'bg-sky-100 border-sky-200/70 text-sky-700',
  };

  const handleCopyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`คัดลอก${label}แล้ว`);
    } catch {
      showToast(`${label}: ${text}`);
    }
  };

  const handleJoinFamily = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    setJoiningFamily(true);
    try {
      const ok = await joinFamilyByCode(joinCodeInput.trim(), joinRoleInput.trim() || 'ผู้ช่วยดูแล');
      if (ok) {
        setJoinCodeInput('');
      }
    } finally {
      setJoiningFamily(false);
    }
  };

  const openEditChildProfile = () => {
    setEditNickname(activeChild.nickname);
    setEditFullName(activeChild.fullName);
    setEditBirthDate(isValidIsoBirthDate(activeChild.birthDate) ? activeChild.birthDate : '');
    setEditBloodType(activeChild.bloodType || 'O Rh+');
    setEditAllergy(activeChild.allergy);
    setEditPediatrician(activeChild.pediatrician);
    setEditWeight(String(activeChild.weightKg || ''));
    setEditAvatarUrl(activeChild.avatarUrl || IMAGES.babyProm);
    setEditProfileOpen(true);
  };

  const handleAvatarFileSelected = async (
    file: File | undefined,
    onDone: (dataUrl: string) => void
  ) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('กรุณาเลือกไฟล์รูปภาพ (JPG, PNG, WebP)', 'secondary');
      return;
    }
    try {
      const compressed = await compressAvatarFile(file);
      onDone(compressed);
    } catch {
      showToast('ไม่สามารถอ่านรูปภาพนี้ได้ กรุณาลองเลือกรูปอื่น', 'secondary');
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanBirthDate = editBirthDate.trim();
    const agePatch = isValidIsoBirthDate(cleanBirthDate)
      ? (() => {
          const info = calculateRealtimeAge(cleanBirthDate, preferences.language, '', 0, todayIso);
          return {
            birthDate: cleanBirthDate,
            ageLabel: info.ageLabel,
            ageMonths: info.totalMonths,
          };
        })()
      : {};

    updateChild(activeChild.id, {
      nickname: editNickname.trim() || activeChild.nickname,
      fullName: editFullName.trim() || activeChild.fullName,
      bloodType: editBloodType.trim() || activeChild.bloodType,
      allergy: editAllergy.trim() || 'ไม่มี',
      pediatrician: editPediatrician.trim() || '00',
      weightKg: parseFloat(editWeight) || 0,
      avatarUrl: editAvatarUrl || activeChild.avatarUrl || IMAGES.babyProm,
      ...agePatch,
    });
    setEditProfileOpen(false);
  };

  const handleCreateChild = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChildNick.trim()) return;
    const interval = parseFloat(intervalInput) || 3;
    const oz = parseFloat(targetOzInput) || 4;
    const cleanBirthDate = newChildBirthDate.trim();
    const ageInfo = calculateRealtimeAge(cleanBirthDate, preferences.language, 'แรกเกิด', 0, todayIso);

    addChild({
      nickname: newChildNick.trim(),
      fullName: newChildFull.trim() || newChildNick.trim(),
      englishName: newChildNick.trim(),
      ageLabel: ageInfo.hasValidBirthDate ? ageInfo.ageLabel : 'ยังไม่ได้ระบุวันเกิด',
      ageMonths: ageInfo.hasValidBirthDate ? ageInfo.totalMonths : 0,
      birthDate: ageInfo.hasValidBirthDate ? cleanBirthDate : '00',
      bloodType: newChildBlood,
      allergy: 'ไม่มี',
      hn: '00',
      pediatrician: '00',
      avatarUrl: newChildAvatarUrl || IMAGES.babyProm,
      weightKg: 0,
      heightCm: 0,
      headCircCm: 0,
      dailyMilkTargetMl: Math.round(ozToMl(oz) * (24 / interval)),
      dailySleepTargetHours: 14,
      feedingIntervalHours: interval,
      targetPerMealOz: oz,
      mood: 'happy',
    });
    setNewChildNick('');
    setNewChildFull('');
    setNewChildBirthDate('');
    setNewChildAvatarUrl(IMAGES.babyProm);
    setAddChildOpen(false);
  };

  const availableEmails = Array.from(
    new Map(
      [
        ...(user?.email
          ? [
              {
                email: user.email.trim().toLowerCase(),
                label: user.email.trim().toLowerCase(),
              },
            ]
          : []),
        ...familyMembers
          .filter((m) => m.email && m.email.trim())
          .map((m) => ({
            email: m.email!.trim().toLowerCase(),
            label: `${m.email} (${m.displayName})`,
          })),
      ].map((item) => [item.email, item])
    ).values()
  );

  const openAddCaregiverModal = (prefillEmail = '', prefillName = '') => {
    setEditingCaregiverId(null);
    setInviteName(prefillName);
    setInviteEmail(prefillEmail);
    setInviteNote('');
    setInviteRole('Full Access');
    setInviteOpen(true);
  };

  const openEditCaregiverModal = (cg: (typeof caregivers)[number]) => {
    setEditingCaregiverId(cg.id);
    setInviteName(cg.name);
    setInviteEmail(cg.email || '');
    setInviteNote(cg.contactOrNote || '');
    setInviteRole(cg.accessLevel === 'Owner' ? 'Full Access' : cg.accessLevel);
    setInviteOpen(true);
  };

  const handleSaveCaregiver = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = inviteName.trim();
    if (!cleanName) return;
    const cleanEmail = inviteEmail.trim().toLowerCase() || undefined;
    const cleanNote = inviteNote.trim() || 'ผู้ช่วยบันทึกกิจวัตร';
    const roleLabel = inviteRole === 'Full Access' ? 'ผู้ดูแลหลัก' : 'ผู้ช่วยบันทึก';

    if (editingCaregiverId) {
      updateCaregiver(editingCaregiverId, {
        name: cleanName,
        roleLabel,
        email: cleanEmail || '',
        contactOrNote: cleanNote,
        accessLevel: inviteRole,
      });
    } else {
      addCaregiver({
        name: cleanName,
        roleLabel,
        email: cleanEmail,
        contactOrNote: cleanNote,
        accessLevel: inviteRole,
      });
    }

    setEditingCaregiverId(null);
    setInviteName('');
    setInviteEmail('');
    setInviteNote('');
    setInviteOpen(false);
  };

  return (
    <div className="flex flex-col w-full pb-8 gap-6">
      {/* Page Title */}
      <div className="flex flex-col gap-1">
        <h1 className="text-[22px] sm:text-[26px] font-extrabold text-on-surface tracking-tight">
          {isEn ? 'Baby Profile & Settings' : 'โปรไฟล์ลูกน้อยและการตั้งค่า'}
        </h1>
        <p className="text-[13px] text-on-surface-variant">
          {isEn
            ? 'Configure feeding interval, target volume, baby profiles, caregivers, and units.'
            : 'ตั้งค่าความถี่รอบให้นม ปริมาณต่อมื้อ โปรไฟล์ลูกน้อย ผู้ร่วมดูแล และล้างข้อมูล'}
        </p>
      </div>

      {/* Main Responsive Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN */}
        <div className="lg:col-span-6 flex flex-col gap-6">
          {/* Active Baby Profile Card */}
          <section className="relative w-full rounded-3xl bg-surface-container-lowest border border-outline-variant/25 p-5 shadow-xs overflow-hidden">
            {!hasProfile ? (
              <div className="py-6 text-center flex flex-col items-center gap-3">
                <img
                  alt="Baby Avatar"
                  referrerPolicy="no-referrer"
                  src={IMAGES.babyProm}
                  className="w-16 h-16 rounded-full object-cover ring-4 ring-emerald-100"
                />
                <h2 className="text-[17px] font-bold text-on-surface">
                  ยังไม่ได้สร้างโปรไฟล์ลูกน้อย
                </h2>
                <p className="text-[13px] text-on-surface-variant max-w-sm">
                  ข้อมูลเริ่มต้นว่างเปล่า คุณสามารถสร้างโปรไฟล์ลูกน้อยหรือเริ่มบันทึกกิจกรรมได้ทันที
                </p>
                <button
                  type="button"
                  onClick={() => setAddChildOpen(true)}
                  className="px-6 py-2.5 rounded-full bg-primary text-on-primary text-[13px] font-extrabold shadow-sm cursor-pointer"
                >
                  + สร้างโปรไฟล์ลูกน้อย
                </button>
              </div>
            ) : (
              <div className="relative z-10 flex flex-col gap-4">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={openEditChildProfile}
                    title="เปลี่ยนรูปโปรไฟล์ลูกน้อย"
                    className="relative group shrink-0 cursor-pointer"
                  >
                    <img
                      alt={activeChild.nickname}
                      referrerPolicy="no-referrer"
                      src={activeChild.avatarUrl}
                      className="w-20 h-20 rounded-full object-cover ring-4 ring-emerald-100 shadow-sm bg-primary-fixed group-hover:brightness-95 transition-all"
                    />
                    <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-primary text-on-primary shadow-md flex items-center justify-center ring-2 ring-pure-card">
                      <span className="material-symbols-outlined text-[15px]">photo_camera</span>
                    </span>
                  </button>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[18px] font-bold text-on-surface truncate">
                      {activeChild.fullName}
                    </span>
                    <span className="font-bold text-[14px] text-primary truncate">
                      {activeChild.nickname} · {activeChild.ageLabel}
                    </span>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[12px] text-on-surface-variant mt-0.5">
                      {isValidIsoBirthDate(activeChild.birthDate) ? (
                        <span>
                          วันเกิด: {formatBirthDateDisplay(activeChild.birthDate, preferences.language)}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={openEditChildProfile}
                          className="text-secondary font-semibold hover:underline cursor-pointer"
                        >
                          + ระบุวันเกิดเพื่อคำนวณอายุอัตโนมัติ
                        </button>
                      )}
                      <span>·</span>
                      <span className="tabular-nums">
                        น้ำหนัก:{' '}
                        {activeChild.weightKg > 0
                          ? formatWeight(activeChild.weightKg, preferences.weightUnit, preferences.language)
                          : 'ยังไม่ได้ระบุ'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-2xl bg-amber-50/75 border border-amber-100">
                    <span className="text-[11px] font-medium text-amber-800/80 block">แพ้อาหาร/ยา</span>
                    <span className="text-[13px] font-semibold text-on-surface">
                      {activeChild.allergy}
                    </span>
                  </div>
                  <div className="p-3 rounded-2xl bg-rose-50/75 border border-rose-100">
                    <span className="text-[11px] font-medium text-rose-800/80 block">กรุ๊ปเลือด</span>
                    <span className="text-[13px] font-semibold text-on-surface">
                      {activeChild.bloodType}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openEditChildProfile}
                  className="w-full h-11 rounded-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-all flex items-center justify-center gap-2 text-primary font-semibold text-[13px] cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">edit_note</span>
                  <span>แก้ไขข้อมูล & รูปโปรไฟล์ลูกน้อย</span>
                </button>
              </div>
            )}
          </section>

          {/* Feeding Schedule Target Config */}
          <section className="rounded-3xl bg-surface-container-lowest border border-secondary-fixed/60 p-5 shadow-xs flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-secondary text-[20px]">schedule</span>
              <h2 className="text-[16px] font-bold text-on-surface">
                ตั้งค่ารอบให้นมและปริมาณเป้าหมายต่อมื้อ
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                  ความถี่รอบให้นม (ชม.)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="12"
                  value={intervalInput}
                  onChange={(e) => setIntervalInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-low text-[14px] font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-on-surface-variant mb-1">
                  ปริมาณเป้าหมาย (ออนซ์/มื้อ)
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="16"
                  value={targetOzInput}
                  onChange={(e) => setTargetOzInput(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-low text-[14px] font-bold tabular-nums"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                updateFeedingTarget(parseFloat(intervalInput) || 3, parseFloat(targetOzInput) || 4)
              }
              className="w-full h-11 rounded-full bg-secondary text-on-secondary text-[13px] font-extrabold shadow-xs hover:brightness-105 cursor-pointer"
            >
              บันทึกรอบให้นม (ทุก {intervalInput || 3} ชม. · {targetOzInput || 4} ออนซ์)
            </button>
          </section>

          {/* Child Profile Switcher */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[16px] font-bold text-on-surface">โปรไฟล์ลูกน้อยทั้งหมด</span>
              <span className="text-[12px] font-medium text-on-surface-variant tabular-nums">
                {childrenList.length} โปรไฟล์
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {childrenList.map((child) => {
                const isSelected = child.id === activeChild.id;
                return (
                  <button
                    key={child.id}
                    type="button"
                    onClick={() => {
                      setActiveChildId(child.id);
                      showToast(`สลับเป็นโปรไฟล์ ${child.nickname} แล้ว`);
                    }}
                    className={`relative flex flex-col items-center p-3 rounded-2xl bg-surface-container-lowest text-center transition-all cursor-pointer ${
                      isSelected
                        ? 'border-2 border-primary shadow-xs'
                        : 'border border-outline-variant/30 hover:border-primary/40'
                    }`}
                  >
                    <img
                      alt={child.nickname}
                      referrerPolicy="no-referrer"
                      src={child.avatarUrl}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                    <span className="text-[12px] font-bold text-on-surface mt-1.5 truncate w-full">
                      {child.nickname}
                    </span>
                    <span className="text-[10px] text-primary font-semibold truncate w-full">
                      {isSelected ? 'กำลังใช้งาน' : child.ageLabel}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setAddChildOpen(true)}
                className="flex flex-col items-center justify-center p-3 rounded-2xl bg-surface-container-lowest border border-dashed border-outline-variant/70 hover:border-primary/60 hover:bg-emerald-50/30 transition-all group cursor-pointer"
              >
                <div className="w-12 h-12 rounded-full bg-surface-container-low group-hover:bg-emerald-100 flex items-center justify-center text-on-surface-variant group-hover:text-primary">
                  <span className="material-symbols-outlined text-[22px]">add</span>
                </div>
                <span className="text-[12px] font-medium text-on-surface-variant mt-1.5">
                  เพิ่มลูกน้อย
                </span>
              </button>
            </div>
          </section>

          {/* Preferences */}
          <section className="rounded-3xl bg-surface-container-lowest border border-outline-variant/25 shadow-xs p-4 flex flex-col gap-4 divide-y divide-outline-variant/15">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col">
                <span className="text-[14px] font-semibold text-on-surface">หน่วยปริมาณนม</span>
                <span className="text-[12px] text-on-surface-variant">oz (ออนซ์) หรือ ml (มล.)</span>
              </div>
              <div className="flex rounded-full bg-surface-container-low p-1 border border-outline-variant/25 shrink-0">
                {(['oz', 'ml'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => updatePreferences({ liquidUnit: u })}
                    className={`px-3 py-1 rounded-full text-[12px] font-semibold cursor-pointer ${
                      preferences.liquidUnit === u
                        ? 'bg-primary text-white shadow-xs'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {u === 'oz' ? 'oz (ออนซ์)' : 'ml (มล.)'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-4">
              <div className="flex flex-col">
                <span className="text-[14px] font-semibold text-on-surface">ภาษาของแอป</span>
                <span className="text-[12px] text-on-surface-variant">Language Display</span>
              </div>
              <div className="flex rounded-full bg-surface-container-low p-1 border border-outline-variant/25 shrink-0">
                {(['th', 'en'] as const).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => updatePreferences({ language: lang })}
                    className={`px-3.5 py-1 rounded-full text-[12px] font-semibold cursor-pointer ${
                      preferences.language === lang
                        ? 'bg-primary text-white shadow-xs'
                        : 'text-on-surface-variant'
                    }`}
                  >
                    {lang === 'th' ? 'ไทย' : 'English'}
                  </button>
                ))}
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="lg:col-span-6 flex flex-col gap-6">
          {/* Google Login & Multi-Caregiver Family Sync */}
          <section className="rounded-3xl bg-surface-container-lowest border border-primary-fixed/70 p-5 shadow-xs flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-2xl bg-primary-fixed/60 text-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">cloud_sync</span>
                </div>
                <div>
                  <h2 className="text-[16px] font-bold text-on-surface">
                    บัญชี Google & ซิงค์ผู้ช่วยดูแล
                  </h2>
                  <p className="text-[11px] text-on-surface-variant">
                    ต่างคนต่างล็อกอิน Google ของตัวเอง เพื่อบันทึกและซิงค์ข้อมูลลูกน้อยร่วมกันแบบเรียลไทม์
                  </p>
                </div>
              </div>
            </div>

            {authLoading ? (
              <div className="py-4 text-center text-[13px] text-on-surface-variant">
                กำลังตรวจสอบสถานะบัญชี...
              </div>
            ) : !user ? (
              <div className="bg-surface-container-low/70 rounded-2xl p-4 border border-outline-variant/25 flex flex-col gap-3">
                <p className="text-[12px] text-on-surface leading-relaxed">
                  เข้าสู่ระบบด้วยบัญชี Google เพื่อสำรองข้อมูลบนคลาวด์ และรับรหัสเชิญส่งให้คุณพ่อ คุณยาย หรือพี่เลี้ยงเข้าร่วมบันทึกกิจกรรมพร้อมกัน
                </p>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="w-full h-11 rounded-full bg-primary text-on-primary text-[13px] font-extrabold shadow-sm hover:bg-primary-container transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[19px]">login</span>
                  <span>เข้าสู่ระบบด้วย Google</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5">
                {/* Active Signed-in User */}
                <div className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#F2FCF9] border border-primary-fixed/60">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      alt={user.displayName || 'Google User'}
                      referrerPolicy="no-referrer"
                      src={user.photoURL || IMAGES.momPloy}
                      className="w-10 h-10 rounded-full object-cover ring-2 ring-primary/30 shrink-0"
                    />
                    <div className="flex flex-col min-w-0">
                      <span className="text-[13px] font-bold text-on-surface truncate">
                        {accountOwnerRecorder || user.displayName || 'ผู้ใช้งาน Google'}
                      </span>
                      <span className="text-[11px] text-on-surface-variant truncate">
                        {user.email}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setRoleSetupModalOpen(true)}
                      className="px-3 py-1.5 rounded-full bg-pure-card border border-primary/30 text-[11px] font-bold text-primary hover:bg-primary-fixed/30 cursor-pointer"
                    >
                      บทบาท
                    </button>
                    <button
                      type="button"
                      onClick={() => void signOutGoogle()}
                      className="px-3 py-1.5 rounded-full bg-pure-card border border-outline-variant/40 text-[11px] font-bold text-on-surface-variant hover:text-error cursor-pointer"
                    >
                      ออกจากระบบ
                    </button>
                  </div>
                </div>

                {/* Invite Code & Share Link */}
                <div className="p-3.5 rounded-2xl bg-surface-container-low border border-outline-variant/25 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-on-surface-variant">
                      พื้นที่ปัจจุบัน: <strong className="text-primary">{familyName || 'ครอบครัวของฉัน'}</strong>
                    </span>
                    {familyId && familyId !== user.uid && (
                      <button
                        type="button"
                        onClick={() => void leaveFamilyToOwn()}
                        className="text-[11px] font-bold text-secondary hover:underline cursor-pointer"
                      >
                        กลับพื้นที่ตัวเอง
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="px-3 py-1.5 rounded-xl bg-pure-card border border-primary/25 text-[14px] font-extrabold text-primary tracking-wider tabular-nums">
                      {inviteCode || '00'}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyText(inviteCode, 'รหัสเชิญ')}
                        className="px-3 py-1.5 rounded-full bg-pure-card border border-outline-variant/40 text-[11px] font-bold text-on-surface hover:bg-surface-container cursor-pointer"
                      >
                        คัดลอกรหัส
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleCopyText(
                            `${window.location.origin}${window.location.pathname}?join=${inviteCode}`,
                            'ลิงก์เชิญ'
                          )
                        }
                        className="px-3 py-1.5 rounded-full bg-primary text-on-primary text-[11px] font-bold cursor-pointer"
                      >
                        คัดลอกลิงก์เชิญ
                      </button>
                    </div>
                  </div>
                </div>

                {/* Synced Google Members */}
                {familyMembers.length > 0 && (
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-bold text-on-surface-variant">
                      ผู้ร่วมดูแลที่เชื่อมต่อบัญชี Google ({familyMembers.length} คน)
                    </span>
                    <div className="flex flex-col gap-1.5">
                      {familyMembers.map((m) => {
                        const memberEmail = (
                          m.email || (m.uid === user.uid ? user.email || '' : '')
                        )
                          .trim()
                          .toLowerCase();
                        const assignedCg = memberEmail
                          ? caregivers.find(
                              (c) => (c.email || '').trim().toLowerCase() === memberEmail
                            )
                          : undefined;
                        const isFamilyOwner = Boolean(
                          familyId === user.uid ||
                            familyMembers.some(
                              (fm) => fm.uid === user.uid && fm.accessLevel === 'Owner'
                            )
                        );
                        const canRemoveMember =
                          (isFamilyOwner && m.uid !== user.uid && m.accessLevel !== 'Owner') ||
                          (!isFamilyOwner && m.uid === user.uid && familyId !== user.uid);
                        const memberLabel = assignedCg
                          ? `${assignedCg.name} (${m.displayName})`
                          : m.displayName;
                        return (
                          <div
                            key={m.uid}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-surface-container-low/60 border border-outline-variant/20"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                alt={m.displayName}
                                referrerPolicy="no-referrer"
                                src={m.photoURL || IMAGES.momPloy}
                                className="w-7 h-7 rounded-full object-cover shrink-0"
                              />
                              <div className="flex flex-col min-w-0">
                                <span className="text-[12px] font-bold text-on-surface truncate">
                                  {assignedCg ? (
                                    <>
                                      {assignedCg.name}{' '}
                                      <span className="text-[11px] font-normal text-on-surface-variant">
                                        ({m.displayName})
                                      </span>
                                    </>
                                  ) : (
                                    m.displayName
                                  )}{' '}
                                  {m.uid === user.uid ? '(คุณ)' : ''}
                                </span>
                                <span className="text-[10px] text-primary font-semibold truncate">
                                  {assignedCg?.name || m.roleLabel}
                                  {memberEmail ? ` · ${memberEmail}` : ''}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  if (assignedCg) {
                                    openEditCaregiverModal(assignedCg);
                                  } else {
                                    openAddCaregiverModal(memberEmail, '');
                                  }
                                }}
                                className="px-2.5 py-1 rounded-full bg-pure-card border border-outline-variant/35 text-[10px] font-bold text-primary hover:bg-primary-fixed/30 shrink-0 cursor-pointer"
                              >
                                {assignedCg ? 'แก้ไขบทบาท' : 'กำหนดบทบาท'}
                              </button>
                              {canRemoveMember && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRemovingMember({
                                      uid: m.uid,
                                      label: memberLabel,
                                      email: memberEmail || undefined,
                                    })
                                  }
                                  title="ลบผู้ร่วมดูแลที่เชื่อมต่อ"
                                  aria-label="ลบผู้ร่วมดูแลที่เชื่อมต่อ"
                                  className="w-7 h-7 rounded-full bg-pure-card border border-outline-variant/35 flex items-center justify-center text-on-surface-variant hover:text-error hover:border-error/40 cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-[16px]">
                                    delete
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Join Family Form */}
                <form
                  onSubmit={handleJoinFamily}
                  className="pt-2 border-t border-surface-container flex flex-col gap-2"
                >
                  <span className="text-[11px] font-bold text-on-surface-variant">
                    เข้าร่วมบันทึกข้อมูลกับครอบครัวอื่น (กรอกรหัสเชิญ)
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    <input
                      type="text"
                      value={joinCodeInput}
                      onChange={(e) => setJoinCodeInput(e.target.value)}
                      placeholder="รหัสเช่น LS-XXXXXX"
                      className="sm:col-span-2 px-3 py-2 rounded-xl bg-surface-container-low text-[12px] font-bold uppercase text-on-surface"
                    />
                    <input
                      type="text"
                      value={joinRoleInput}
                      onChange={(e) => setJoinRoleInput(e.target.value)}
                      placeholder="บทบาท เช่น คุณพ่อ"
                      className="sm:col-span-2 px-3 py-2 rounded-xl bg-surface-container-low text-[12px] text-on-surface"
                    />
                    <button
                      type="submit"
                      disabled={joiningFamily}
                      className="px-3 py-2 rounded-xl bg-secondary text-on-secondary text-[12px] font-bold cursor-pointer disabled:opacity-50"
                    >
                      {joiningFamily ? 'กำลังเชื่อม...' : 'เข้าร่วม'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </section>

          {/* Smart Reminders */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-[16px] font-bold text-on-surface">การแจ้งเตือน</span>
              <span className="text-[12px] font-semibold text-primary tabular-nums">
                เปิดใช้งาน {enabledCount} รายการ
              </span>
            </div>

            <div className="flex flex-col rounded-3xl bg-surface-container-lowest border border-outline-variant/25 shadow-xs divide-y divide-outline-variant/15 overflow-hidden">
              {reminders.map((rem) => (
                <div
                  key={rem.id}
                  className="flex items-center justify-between p-4 hover:bg-surface-container-low/40"
                >
                  <div className="flex items-center gap-3 min-w-0 pr-2">
                    <div
                      className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 ${
                        toneStyleMap[rem.tone]
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px]">{rem.icon}</span>
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="text-[14px] font-semibold text-on-surface truncate">
                        {rem.title}
                      </span>
                      <span className="text-[12px] text-on-surface-variant truncate">
                        {rem.description}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rem.enabled}
                    onClick={() => toggleReminder(rem.id)}
                    className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full p-0.5 transition-colors duration-200 ${
                      rem.enabled ? 'bg-primary' : 'bg-surface-variant'
                    }`}
                  >
                    <span
                      className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-md transition duration-200 ${
                        rem.enabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Family Caregivers */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[16px] font-bold text-on-surface block">ผู้ร่วมดูแล</span>
                <span className="text-[11px] text-on-surface-variant">
                  กำหนดบทบาทและผูกอีเมล Google เพื่อแสดงชื่อผู้บันทึกแทนชื่อไอดี
                </span>
              </div>
              <button
                type="button"
                onClick={() => openAddCaregiverModal()}
                className="flex items-center gap-1 text-[13px] font-semibold text-primary hover:text-primary-container shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[17px]">person_add</span>
                <span>เพิ่มผู้ดูแล</span>
              </button>
            </div>

            {caregivers.length === 0 ? (
              <div className="p-5 rounded-2xl bg-surface-container-lowest border border-outline-variant/25 text-center text-[13px] text-on-surface-variant">
                ยังไม่มีรายชื่อผู้ร่วมดูแล กด "เพิ่มผู้ดูแล" เพื่อระบุชื่อคนช่วยบันทึกและผูกอีเมล
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {caregivers.map((cg) => {
                  const isCurrentUser =
                    Boolean(user?.email && cg.email) &&
                    user!.email!.trim().toLowerCase() === cg.email!.trim().toLowerCase();
                  return (
                    <div
                      key={cg.id}
                      className={`flex items-center justify-between gap-2 p-3.5 rounded-2xl bg-surface-container-lowest border shadow-xs ${
                        isCurrentUser ? 'border-primary/45 bg-[#F4FCFA]' : 'border-outline-variant/25'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-primary-fixed/50 flex items-center justify-center text-primary shrink-0">
                          <span className="material-symbols-outlined text-[20px]">
                            {isCurrentUser ? 'verified_user' : 'person'}
                          </span>
                        </div>
                        <div className="flex flex-col min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[14px] font-bold text-on-surface truncate">
                              {cg.name}
                            </span>
                            <span className="text-[11px] font-semibold text-primary">
                              · {cg.roleLabel}
                            </span>
                          </div>
                          {cg.email ? (
                            <span className="text-[12px] font-medium text-primary truncate">
                              {cg.email}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openEditCaregiverModal(cg)}
                              className="text-left text-[11px] font-semibold text-secondary hover:underline cursor-pointer"
                            >
                              + ยังไม่ได้ผูกอีเมล (แตะเพื่อกำหนดอีเมล)
                            </button>
                          )}
                          {cg.contactOrNote && (
                            <span className="text-[11px] text-on-surface-variant truncate">
                              {cg.contactOrNote}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditCaregiverModal(cg)}
                          title="แก้ไข / กำหนดอีเมล"
                          className="px-2.5 h-8 rounded-full bg-surface-container-low hover:bg-primary-fixed/40 flex items-center gap-1 text-[11px] font-bold text-primary cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[15px]">edit</span>
                          <span className="hidden sm:inline">แก้ไข/อีเมล</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeCaregiver(cg.id)}
                          title="นำออก"
                          className="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant hover:text-error cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Reset All Data */}
          <section className="rounded-3xl bg-error-container/25 border border-error/25 p-5 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-[15px] font-bold text-error">ล้างข้อมูลทั้งหมด</h3>
              <p className="text-[12px] text-on-surface-variant">
                ลบบันทึกกิจกรรม นัดหมาย และโปรไฟล์ทั้งหมด ({logs.length} รายการ) เพื่อเริ่มต้นใหม่
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="px-4 py-2.5 rounded-full bg-error text-on-error text-[12px] font-bold shrink-0 cursor-pointer"
            >
              ล้างข้อมูล
            </button>
          </section>
        </div>
      </div>

      {/* EDIT BABY PROFILE MODAL */}
      {editProfileOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveProfile}
            className="bg-pure-card rounded-3xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold">แก้ไขข้อมูลลูกน้อย</h3>
              <button
                type="button"
                onClick={() => setEditProfileOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <div className="space-y-3">
              {/* Baby Avatar Editor */}
              <div className="p-3.5 rounded-2xl bg-surface-container-low/80 border border-outline-variant/25 flex items-center gap-3.5">
                <img
                  alt="Baby Avatar Preview"
                  referrerPolicy="no-referrer"
                  src={editAvatarUrl}
                  className="w-16 h-16 rounded-full object-cover ring-2 ring-primary/30 bg-primary-fixed shrink-0"
                />
                <div className="flex flex-col gap-2 min-w-0 flex-1">
                  <span className="text-[12px] font-bold text-on-surface">รูปโปรไฟล์ลูกน้อย</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      ref={editFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handleAvatarFileSelected(e.target.files?.[0], setEditAvatarUrl);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => editFileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-full bg-primary text-on-primary text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[14px]">upload</span>
                      <span>เลือกรูปจากเครื่อง</span>
                    </button>
                    {[
                      { url: IMAGES.babyProm, label: 'เบบี๋' },
                      { url: IMAGES.toddlerPreem, label: 'วัยหัดเดิน' },
                    ].map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setEditAvatarUrl(preset.url)}
                        className={`p-0.5 rounded-full border-2 cursor-pointer ${
                          editAvatarUrl === preset.url ? 'border-primary' : 'border-transparent'
                        }`}
                        title={preset.label}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="w-7 h-7 rounded-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold mb-1">ชื่อเล่น</label>
                <input
                  type="text"
                  value={editNickname}
                  onChange={(e) => setEditNickname(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1">ชื่อ-นามสกุล</label>
                <input
                  type="text"
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1">
                  วันเกิดลูกน้อย (คำนวณอายุเป็นเดือนแบบเรียลไทม์)
                </label>
                <input
                  type="date"
                  max={todayIso}
                  value={editBirthDate}
                  onChange={(e) => setEditBirthDate(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px] font-semibold"
                />
                {editAgePreview.hasValidBirthDate ? (
                  <p className="mt-1.5 text-[12px] font-bold text-primary flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px]">cake</span>
                    <span>อายุปัจจุบัน (Realtime): {editAgePreview.ageLabel}</span>
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] text-on-surface-variant">
                    เลือกวันเกิดเพื่อให้ระบบนับจำนวนเดือนและปรับคำแนะนำตามวัยให้อัตโนมัติในระยะยาว
                  </p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold mb-1">น้ำหนักปัจจุบัน (กก.)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={editWeight}
                    onChange={(e) => setEditWeight(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">กรุ๊ปเลือด</label>
                  <input
                    type="text"
                    value={editBloodType}
                    onChange={(e) => setEditBloodType(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1">ประวัติการแพ้อาหาร/ยา</label>
                <input
                  type="text"
                  value={editAllergy}
                  onChange={(e) => setEditAllergy(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1">กุมารแพทย์</label>
                <input
                  type="text"
                  value={editPediatrician}
                  onChange={(e) => setEditPediatrician(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditProfileOpen(false)}
                className="px-4 py-2 rounded-full text-[13px] font-semibold text-on-surface-variant cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-bold cursor-pointer"
              >
                บันทึกข้อมูล
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD NEW CHILD MODAL */}
      {addChildOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateChild}
            className="bg-pure-card rounded-3xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold">เพิ่มโปรไฟล์ลูกน้อยใหม่</h3>
              <button
                type="button"
                onClick={() => setAddChildOpen(false)}
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <div className="space-y-3">
              {/* Baby Avatar Picker for New Child */}
              <div className="p-3.5 rounded-2xl bg-surface-container-low/80 border border-outline-variant/25 flex items-center gap-3.5">
                <img
                  alt="New Baby Avatar Preview"
                  referrerPolicy="no-referrer"
                  src={newChildAvatarUrl}
                  className="w-16 h-16 rounded-full object-cover ring-2 ring-primary/30 bg-primary-fixed shrink-0"
                />
                <div className="flex flex-col gap-2 min-w-0 flex-1">
                  <span className="text-[12px] font-bold text-on-surface">เลือกรูปโปรไฟล์ลูกน้อย</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      ref={addFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        void handleAvatarFileSelected(e.target.files?.[0], setNewChildAvatarUrl);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => addFileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-full bg-primary text-on-primary text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[14px]">upload</span>
                      <span>อัปโหลดรูป</span>
                    </button>
                    {[
                      { url: IMAGES.babyProm, label: 'เบบี๋' },
                      { url: IMAGES.toddlerPreem, label: 'วัยหัดเดิน' },
                    ].map((preset) => (
                      <button
                        key={preset.url}
                        type="button"
                        onClick={() => setNewChildAvatarUrl(preset.url)}
                        className={`p-0.5 rounded-full border-2 cursor-pointer ${
                          newChildAvatarUrl === preset.url ? 'border-primary' : 'border-transparent'
                        }`}
                        title={preset.label}
                      >
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="w-7 h-7 rounded-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold mb-1">ชื่อเล่นลูกน้อย</label>
                <input
                  required
                  type="text"
                  value={newChildNick}
                  onChange={(e) => setNewChildNick(e.target.value)}
                  placeholder="เช่น น้องพร้อม"
                  className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold mb-1">ชื่อ-นามสกุล</label>
                <input
                  type="text"
                  value={newChildFull}
                  onChange={(e) => setNewChildFull(e.target.value)}
                  placeholder="ด.ช. / ด.ญ. ..."
                  className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-semibold mb-1">วันเกิดลูกน้อย</label>
                  <input
                    required
                    type="date"
                    max={todayIso}
                    value={newChildBirthDate}
                    onChange={(e) => setNewChildBirthDate(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px] font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold mb-1">กรุ๊ปเลือด</label>
                  <input
                    type="text"
                    value={newChildBlood}
                    onChange={(e) => setNewChildBlood(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px]"
                  />
                </div>
              </div>
              {newChildAgePreview.hasValidBirthDate ? (
                <div className="px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200/70 text-[12px] font-bold text-primary flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px]">cake</span>
                  <span>อายุปัจจุบัน (Realtime): {newChildAgePreview.ageLabel}</span>
                </div>
              ) : (
                <p className="text-[11px] text-on-surface-variant">
                  เลือกวันเกิดเพื่อให้นับอายุเป็นเดือนแบบเรียลไทม์อัตโนมัติในระยะยาว
                </p>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddChildOpen(false)}
                className="px-4 py-2 rounded-full text-[13px] font-semibold text-on-surface-variant cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-bold cursor-pointer"
              >
                สร้างโปรไฟล์
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD / EDIT CAREGIVER + EMAIL ASSIGNMENT MODAL */}
      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveCaregiver}
            className="bg-pure-card rounded-3xl max-w-md w-full p-6 shadow-2xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[17px] font-bold">
                {editingCaregiverId ? 'แก้ไขผู้ดูแล & กำหนดอีเมล' : 'เพิ่มผู้ร่วมดูแล & กำหนดอีเมล'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setInviteOpen(false);
                  setEditingCaregiverId(null);
                }}
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
            <div className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-semibold mb-1.5">
                  ชื่อ / บทบาทผู้ดูแล (แสดงในปุ่มผู้บันทึก)
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {['คุณพ่อ', 'คุณแม่', 'คุณยาย', 'คุณตา', 'พี่เลี้ยง'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setInviteName(preset)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer ${
                        inviteName === preset
                          ? 'bg-primary text-on-primary border-primary'
                          : 'bg-surface-container-low text-on-surface border-outline-variant/30 hover:bg-surface-container'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  required
                  type="text"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  placeholder="เช่น คุณพ่อ, คุณแม่, คุณยาย"
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-low text-[13px] font-semibold"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[12px] font-semibold">
                    อีเมลบัญชี Google ที่ผูกกับบทบาทนี้
                  </label>
                  {inviteEmail && (
                    <button
                      type="button"
                      onClick={() => setInviteEmail('')}
                      className="text-[11px] font-semibold text-error hover:underline cursor-pointer"
                    >
                      ล้างอีเมล
                    </button>
                  )}
                </div>
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="ระบุอีเมล เช่น dad@gmail.com (หรือเลือกด้านล่าง)"
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-surface-container-low text-[13px]"
                />
                {availableEmails.length > 0 && (
                  <div className="mt-2 flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-on-surface-variant">
                      เลือกจากอีเมลที่เชื่อมต่ออยู่ในระบบ:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {availableEmails.map((item) => {
                        const selected = inviteEmail.trim().toLowerCase() === item.email;
                        return (
                          <button
                            key={item.email}
                            type="button"
                            onClick={() => setInviteEmail(item.email)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer max-w-full truncate ${
                              selected
                                ? 'bg-primary text-on-primary border-primary'
                                : 'bg-pure-card text-on-surface border-outline-variant/40 hover:bg-primary-fixed/30'
                            }`}
                          >
                            {item.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                <p className="text-[11px] text-on-surface-variant mt-1.5 leading-relaxed">
                  เมื่อเข้าสู่ระบบด้วยอีเมลนี้ ระบบจะแสดงบทบาท (เช่น "{inviteName || 'คุณพ่อ'}") ขึ้นคนแรกในช่องผู้บันทึกแทนชื่อไอดีอัตโนมัติ
                </p>
              </div>

              <div>
                <label className="block text-[12px] font-semibold mb-1">หน้าที่ / หมายเหตุ (ไม่บังคับ)</label>
                <input
                  type="text"
                  value={inviteNote}
                  onChange={(e) => setInviteNote(e.target.value)}
                  placeholder="เช่น บันทึกนม & เปลี่ยนผ้าอ้อม"
                  className="w-full px-3.5 py-2 rounded-2xl bg-surface-container-low text-[13px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold mb-1">สิทธิ์การเข้าถึง</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Full Access', 'Helper'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setInviteRole(r)}
                      className={`py-2 rounded-xl text-[12px] font-semibold cursor-pointer ${
                        inviteRole === r
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container-low text-on-surface-variant'
                      }`}
                    >
                      {r === 'Full Access' ? 'ผู้ดูแลหลัก' : 'ผู้ช่วยบันทึก'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setInviteOpen(false);
                  setEditingCaregiverId(null);
                }}
                className="px-4 py-2 rounded-full text-[13px] font-semibold text-on-surface-variant cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-primary text-on-primary text-[13px] font-bold cursor-pointer"
              >
                บันทึก
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CONFIRM RESET MODAL */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-pure-card rounded-3xl max-w-sm w-full p-6 shadow-2xl flex flex-col gap-4">
            <h3 className="text-[17px] font-bold text-error">ยืนยันการล้างข้อมูลทั้งหมด?</h3>
            <p className="text-[13px] text-on-surface-variant leading-relaxed">
              ข้อมูลบันทึกกิจกรรม โปรไฟล์ลูกน้อย และตารางนัดหมายทั้งหมดจะถูกลบออกเพื่อให้เริ่มบันทึกใหม่ทั้งหมด
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="px-4 py-2 rounded-full text-[13px] font-semibold text-on-surface-variant cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  resetAllData();
                  setConfirmResetOpen(false);
                }}
                className="px-5 py-2 rounded-full bg-error text-on-error text-[13px] font-bold cursor-pointer"
              >
                ยืนยันล้างข้อมูล
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM REMOVE CONNECTED MEMBER MODAL */}
      {removingMember && (
        <div
          className="fixed inset-0 z-50 bg-inverse-surface/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-pure-card rounded-3xl max-w-sm w-full p-6 shadow-2xl flex flex-col gap-4">
            <h3 className="text-[17px] font-bold text-error">นำผู้ร่วมดูแลที่เชื่อมต่อออก?</h3>
            <p className="text-[13px] text-on-surface-variant leading-relaxed">
              ต้องการนำ <strong className="text-on-surface">{removingMember.label}</strong>
              {removingMember.email ? ` (${removingMember.email})` : ''} ออกจากพื้นที่ครอบครัวนี้ใช่หรือไม่? บัญชีนี้จะไม่สามารถเข้าดูหรือบันทึกข้อมูลร่วมกันได้อีกจนกว่าจะได้รับรหัสเชิญใหม่
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={removingInProgress}
                onClick={() => setRemovingMember(null)}
                className="px-4 py-2 rounded-full text-[13px] font-semibold text-on-surface-variant cursor-pointer disabled:opacity-50"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={removingInProgress}
                onClick={async () => {
                  setRemovingInProgress(true);
                  try {
                    await removeFamilyMember(removingMember.uid);
                    setRemovingMember(null);
                  } finally {
                    setRemovingInProgress(false);
                  }
                }}
                className="px-5 py-2 rounded-full bg-error text-on-error text-[13px] font-bold cursor-pointer disabled:opacity-50"
              >
                {removingInProgress ? 'กำลังนำออก...' : 'ยืนยันนำออก'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
