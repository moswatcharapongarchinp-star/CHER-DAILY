import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  sanitizeForFirestore,
} from '../firebase';
import {
  DEFAULT_BLANK_CHILD,
  IMAGES,
  INITIAL_APPOINTMENTS,
  INITIAL_CAREGIVERS,
  INITIAL_CHECKLIST,
  INITIAL_CHILDREN,
  INITIAL_LOGS,
  INITIAL_MILESTONES,
  INITIAL_PREFERENCES,
  INITIAL_REMINDERS,
  INITIAL_VACCINE_BOOK,
} from '../data/initialData';
import type {
  ActivityLog,
  Appointment,
  BabyMood,
  Caregiver,
  ChildProfile,
  FamilyMemberProfile,
  FeedingKind,
  InsightsSubTab,
  MilestoneRecord,
  NavTab,
  Preferences,
  RoutineChecklistItem,
  SmartReminder,
  VaccineBookRecord,
} from '../types/baby';
import {
  computeNextFeedingSchedule,
  getCurrentTimeHHMM,
  getLocalDateIso,
  hydrateChildRealtimeAge,
  mlToOz,
  ozToMl,
  type NextFeedingSchedule,
} from '../utils/formatters';

export type QuickLogKind = 'feeding' | 'diaper' | 'sleep' | 'med' | null;

export interface RecorderOption {
  name: string;
  isOwner: boolean;
  caregiverId?: string;
  email?: string;
  isMemberFallback?: boolean;
}

interface FeedingTimerState {
  running: boolean;
  elapsedSec: number;
}

interface SleepTimerState {
  running: boolean;
  elapsedSec: number;
  startedTime: string | null;
}

interface ToastMessage {
  id: string;
  text: string;
  tone?: 'primary' | 'secondary' | 'tertiary';
}

interface BabyContextValue {
  // Auth & Family Sync
  user: User | null;
  authLoading: boolean;
  syncReady: boolean;
  familyId: string | null;
  familyName: string;
  inviteCode: string;
  familyMembers: FamilyMemberProfile[];
  signInWithGoogle: () => Promise<void>;
  signOutGoogle: () => Promise<void>;
  joinFamilyByCode: (code: string, roleLabel?: string) => Promise<boolean>;
  leaveFamilyToOwn: () => Promise<void>;
  roleSetupModalOpen: boolean;
  setRoleSetupModalOpen: (open: boolean) => void;
  dismissRoleSetupModal: () => void;
  completeRoleSetup: (roleName: string) => Promise<void>;

  // Navigation & Modals
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  insightsSectionTab: InsightsSubTab;
  setInsightsSectionTab: (tab: InsightsSubTab) => void;
  openInsightsTab: (tab: InsightsSubTab) => void;
  selectedAppointmentId: string;
  openAppointmentDetails: (appointmentId: string) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  ageGuideModalOpen: boolean;
  setAgeGuideModalOpen: (open: boolean) => void;

  childrenList: ChildProfile[];
  hasProfile: boolean;
  activeChildId: string;
  activeChild: ChildProfile;
  setActiveChildId: (id: string) => void;
  addChild: (child: Omit<ChildProfile, 'id'>) => void;
  updateChild: (id: string, patch: Partial<ChildProfile>) => void;
  updateFeedingTarget: (intervalHours: number, targetPerMealOz: number) => void;
  setChildMood: (mood: BabyMood) => void;

  logs: ActivityLog[];
  addLog: (log: Omit<ActivityLog, 'id'>) => void;
  updateLog: (id: string, patch: Partial<ActivityLog>) => void;
  deleteLog: (id: string) => void;

  editingLog: ActivityLog | null;
  openEditLog: (log: ActivityLog) => void;
  closeQuickLogModal: () => void;

  checklist: RoutineChecklistItem[];
  toggleChecklistItem: (id: string) => void;
  addChecklistItem: (title: string, subtitle: string) => void;
  incrementTummyTime: (id: string) => void;

  appointments: Appointment[];
  addAppointment: (apt: Omit<Appointment, 'id' | 'code'>) => void;
  updateAppointment: (id: string, patch: Partial<Appointment>) => void;
  toggleAppointmentReminder: (id: string) => void;
  togglePreVisitItem: (appointmentId: string, itemId: string) => void;
  addPreVisitItem: (appointmentId: string, title: string, subtitle: string) => void;
  addDoctorQuestion: (appointmentId: string, text: string, category?: string) => void;
  toggleDoctorQuestionAnswered: (appointmentId: string, questionId: string) => void;
  deleteDoctorQuestion: (appointmentId: string, questionId: string) => void;

  reminders: SmartReminder[];
  toggleReminder: (id: string) => void;

  caregivers: Caregiver[];
  addCaregiver: (cg: Omit<Caregiver, 'id' | 'online'>) => void;
  updateCaregiver: (id: string, patch: Partial<Caregiver>) => void;
  removeCaregiver: (id: string) => void;
  updateFamilyMemberRole: (memberUid: string, roleLabel: string, email?: string) => Promise<void>;
  removeFamilyMember: (memberUid: string) => Promise<void>;
  accountOwnerRecorder: string;
  recorderOptions: RecorderOption[];

  vaccineBook: VaccineBookRecord[];
  toggleVaccineRecord: (id: string) => void;
  addVaccineRecord: (rec: Omit<VaccineBookRecord, 'id'>) => void;

  milestones: MilestoneRecord[];
  toggleMilestone: (id: string) => void;
  addMilestone: (ms: Omit<MilestoneRecord, 'id'>) => void;

  preferences: Preferences;
  updatePreferences: (patch: Partial<Preferences>) => void;

  quickLogModal: QuickLogKind;
  setQuickLogModal: (kind: QuickLogKind) => void;

  fussyModalOpen: boolean;
  setFussyModalOpen: (open: boolean) => void;

  feedingSchedule: NextFeedingSchedule;

  feedingTimer: FeedingTimerState;
  toggleFeedingTimer: () => void;
  resetFeedingTimer: () => void;
  saveFeedingLog: (params: {
    dateIso: string;
    time: string;
    feedingKind: FeedingKind;
    milkOz: number;
    foodDescription: string;
    foodAmount: string;
    caregiver: string;
    note: string;
    useTimerDuration: boolean;
  }) => void;

  sleepTimer: SleepTimerState;
  toggleSleepTimer: () => void;
  resetSleepTimer: () => void;

  resetAllData: () => void;

  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
}

const BabyContext = createContext<BabyContextValue | null>(null);

const OLD_STORAGE_KEY = 'littlesteps_state_v1';
const STORAGE_KEY = 'littlesteps_state_v2';

interface PersistedState {
  childrenList: ChildProfile[];
  activeChildId: string;
  defaultChildSettings: ChildProfile;
  logs: ActivityLog[];
  checklist: RoutineChecklistItem[];
  appointments: Appointment[];
  reminders: SmartReminder[];
  caregivers: Caregiver[];
  vaccineBook: VaccineBookRecord[];
  milestones: MilestoneRecord[];
  preferences: Preferences;
}

function getFreshEmptyState(): PersistedState {
  return {
    childrenList: INITIAL_CHILDREN,
    activeChildId: DEFAULT_BLANK_CHILD.id,
    defaultChildSettings: DEFAULT_BLANK_CHILD,
    logs: INITIAL_LOGS,
    checklist: INITIAL_CHECKLIST,
    appointments: INITIAL_APPOINTMENTS,
    reminders: INITIAL_REMINDERS,
    caregivers: INITIAL_CAREGIVERS,
    vaccineBook: INITIAL_VACCINE_BOOK,
    milestones: INITIAL_MILESTONES,
    preferences: INITIAL_PREFERENCES,
  };
}

function loadInitialState(): PersistedState {
  try {
    localStorage.removeItem(OLD_STORAGE_KEY);
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        childrenList: parsed.childrenList ?? INITIAL_CHILDREN,
        activeChildId: parsed.activeChildId ?? DEFAULT_BLANK_CHILD.id,
        defaultChildSettings: parsed.defaultChildSettings ?? DEFAULT_BLANK_CHILD,
        logs: parsed.logs ?? INITIAL_LOGS,
        checklist: parsed.checklist ?? INITIAL_CHECKLIST,
        appointments: parsed.appointments ?? INITIAL_APPOINTMENTS,
        reminders: parsed.reminders ?? INITIAL_REMINDERS,
        caregivers: parsed.caregivers ?? INITIAL_CAREGIVERS,
        vaccineBook: parsed.vaccineBook ?? INITIAL_VACCINE_BOOK,
        milestones: parsed.milestones ?? INITIAL_MILESTONES,
        preferences: parsed.preferences ?? INITIAL_PREFERENCES,
      };
    }
  } catch {
    // Fallback to clean empty state
  }
  return getFreshEmptyState();
}

function makeInviteCode(uid: string): string {
  const clean = uid.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase() || 'BABY01';
  return `LS-${clean}`;
}

export function BabyProvider({ children }: { children: React.ReactNode }) {
  const initial = useMemo(() => loadInitialState(), []);

  // Auth & Family state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncReady, setSyncReady] = useState(false);
  const [familyId, setFamilyId] = useState<string | null>(null);
  const [familyName, setFamilyName] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [familyMembers, setFamilyMembers] = useState<FamilyMemberProfile[]>([]);

  // Navigation & Modal state
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [insightsSectionTab, setInsightsSectionTab] = useState<InsightsSubTab>('charts');
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [ageGuideModalOpen, setAgeGuideModalOpen] = useState(false);

  const [childrenList, setChildrenList] = useState<ChildProfile[]>(initial.childrenList);
  const [activeChildId, setActiveChildIdState] = useState<string>(initial.activeChildId);
  const [defaultChildSettings, setDefaultChildSettings] = useState<ChildProfile>(
    initial.defaultChildSettings
  );
  const [logs, setLogs] = useState<ActivityLog[]>(initial.logs);
  const [checklist, setChecklist] = useState<RoutineChecklistItem[]>(initial.checklist);
  const [appointments, setAppointments] = useState<Appointment[]>(initial.appointments);
  const [reminders, setReminders] = useState<SmartReminder[]>(initial.reminders);
  const [caregivers, setCaregivers] = useState<Caregiver[]>(initial.caregivers);
  const [vaccineBook, setVaccineBook] = useState<VaccineBookRecord[]>(initial.vaccineBook);
  const [milestones, setMilestones] = useState<MilestoneRecord[]>(initial.milestones);
  const [preferences, setPreferences] = useState<Preferences>(initial.preferences);

  const [quickLogModal, setQuickLogModalState] = useState<QuickLogKind>(null);
  const [editingLog, setEditingLog] = useState<ActivityLog | null>(null);
  const [fussyModalOpen, setFussyModalOpen] = useState(false);
  const [roleSetupModalOpen, setRoleSetupModalOpen] = useState(false);
  const [rolePromptDismissedUid, setRolePromptDismissedUid] = useState<string | null>(null);
  const [membersSnapLoaded, setMembersSnapLoaded] = useState(false);
  const [settingsSnapLoaded, setSettingsSnapLoaded] = useState(false);
  const justSignedInRef = useRef(false);
  const checkedRoleUidRef = useRef<string | null>(null);

  const [feedingTimer, setFeedingTimer] = useState<FeedingTimerState>({
    running: false,
    elapsedSec: 0,
  });
  const [sleepTimer, setSleepTimer] = useState<SleepTimerState>({
    running: false,
    elapsedSec: 0,
    startedTime: null,
  });

  const [toast, setToast] = useState<ToastMessage | null>(null);
  const pendingJoinHandledRef = useRef(false);
  const [todayIso, setTodayIso] = useState<string>(() => getLocalDateIso(0));

  // Keep todayIso updated in realtime across midnight / tab switches
  useEffect(() => {
    const syncDate = () => {
      const nextIso = getLocalDateIso(0);
      setTodayIso((prev) => (prev === nextIso ? prev : nextIso));
    };
    const timer = window.setInterval(syncDate, 60000);
    window.addEventListener('visibilitychange', syncDate);
    window.addEventListener('focus', syncDate);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('visibilitychange', syncDate);
      window.removeEventListener('focus', syncDate);
    };
  }, []);

  const showToast = (text: string, tone: ToastMessage['tone'] = 'primary') => {
    const id = Date.now().toString();
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3400);
  };

  // Persist local cache whenever state changes in guest mode
  useEffect(() => {
    if (user) return;
    try {
      const payload: PersistedState = {
        childrenList,
        activeChildId,
        defaultChildSettings,
        logs,
        checklist,
        appointments,
        reminders,
        caregivers,
        vaccineBook,
        milestones,
        preferences,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    user,
    childrenList,
    activeChildId,
    defaultChildSettings,
    logs,
    checklist,
    appointments,
    reminders,
    caregivers,
    vaccineBook,
    milestones,
    preferences,
  ]);

  // Helper to ensure user's own family workspace exists
  const ensureOwnFamily = async (firebaseUser: User): Promise<string> => {
    const ownFamId = firebaseUser.uid;
    const ownCode = makeInviteCode(firebaseUser.uid);
    const displayName = (firebaseUser.displayName || 'คุณแม่ / ผู้ดูแล').trim().slice(0, 100) || 'คุณแม่ / ผู้ดูแล';
    const famDisplayName = `ครอบครัว ${displayName}`.slice(0, 100);
    const safePhotoUrl =
      firebaseUser.photoURL && firebaseUser.photoURL.length <= 500
        ? firebaseUser.photoURL
        : undefined;
    const cleanEmail = (firebaseUser.email || '').trim().toLowerCase().slice(0, 150);

    let step = 'init';
    try {
      step = 'get_family';
      const famRef = doc(db, 'families', ownFamId);
      const famSnap = await getDoc(famRef);
      if (!famSnap.exists()) {
        step = 'create_family';
        await setDoc(
          famRef,
          sanitizeForFirestore({
            ownerUid: firebaseUser.uid,
            name: famDisplayName,
            inviteCode: ownCode,
            createdAt: serverTimestamp(),
          })
        );
      }

      step = 'get_member';
      const memberRef = doc(db, 'families', ownFamId, 'members', firebaseUser.uid);
      const memberSnap = await getDoc(memberRef);
      if (!memberSnap.exists()) {
        step = 'create_member';
        await setDoc(
          memberRef,
          sanitizeForFirestore({
            uid: firebaseUser.uid,
            displayName,
            email: cleanEmail || undefined,
            roleLabel: 'ผู้ดูแลหลัก',
            accessLevel: 'Owner',
            photoURL: safePhotoUrl,
            joinedAt: serverTimestamp(),
          })
        );
      } else if (cleanEmail && !memberSnap.data()?.email) {
        try {
          step = 'backfill_member_email';
          await setDoc(
            memberRef,
            sanitizeForFirestore({ email: cleanEmail }),
            { merge: true }
          );
        } catch (memberErr) {
          console.warn('Member email backfill warning:', memberErr);
        }
      }

      try {
        step = 'invite';
        const inviteRef = doc(db, 'invites', ownCode);
        const inviteSnap = await getDoc(inviteRef);
        if (!inviteSnap.exists()) {
          await setDoc(
            inviteRef,
            sanitizeForFirestore({
              inviteCode: ownCode,
              familyId: ownFamId,
              ownerUid: firebaseUser.uid,
              familyName: famDisplayName,
              createdAt: serverTimestamp(),
            })
          );
        }
      } catch (inviteErr) {
        console.warn('Invite setup warning:', inviteErr);
      }

      step = 'get_user';
      const userRef = doc(db, 'users', firebaseUser.uid);
      const existingUserSnap = await getDoc(userRef);
      if (!existingUserSnap.exists()) {
        step = 'create_user';
        await setDoc(
          userRef,
          sanitizeForFirestore({
            uid: firebaseUser.uid,
            activeFamilyId: ownFamId,
            displayName,
            photoURL: safePhotoUrl,
            updatedAt: serverTimestamp(),
          })
        );
      } else if (existingUserSnap.data()?.activeFamilyId !== ownFamId) {
        step = 'update_user';
        try {
          await setDoc(
            userRef,
            sanitizeForFirestore({
              uid: firebaseUser.uid,
              activeFamilyId: ownFamId,
              displayName,
              photoURL: safePhotoUrl,
              updatedAt: serverTimestamp(),
            }),
            { merge: true }
          );
        } catch {
          step = 'recreate_user';
          await deleteDoc(userRef);
          await setDoc(
            userRef,
            sanitizeForFirestore({
              uid: firebaseUser.uid,
              activeFamilyId: ownFamId,
              displayName,
              photoURL: safePhotoUrl,
              updatedAt: serverTimestamp(),
            })
          );
        }
      }

      return ownFamId;
    } catch (err) {
      console.error('ensureOwnFamily failed:', {
        step,
        uid: firebaseUser.uid,
        emailVerified: firebaseUser.emailVerified,
        err,
      });
      throw err;
    }
  };

  // Auth listener & workspace bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setFamilyId(null);
        setFamilyName('');
        setInviteCode('');
        setFamilyMembers([]);
        setSyncReady(false);
        setAuthLoading(false);
        return;
      }

      try {
        const userRef = doc(db, 'users', firebaseUser.uid);
        let activeFamId: string | null = null;

        try {
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            const data = userSnap.data();
            if (typeof data.activeFamilyId === 'string' && data.activeFamilyId) {
              // Verify still a member of activeFamilyId
              const memberRef = doc(db, 'families', data.activeFamilyId, 'members', firebaseUser.uid);
              const memberSnap = await getDoc(memberRef);
              if (memberSnap.exists()) {
                activeFamId = data.activeFamilyId;
                const cleanEmail = (firebaseUser.email || '').trim().toLowerCase().slice(0, 150);
                if (cleanEmail && !memberSnap.data()?.email) {
                  await setDoc(
                    memberRef,
                    sanitizeForFirestore({ email: cleanEmail }),
                    { merge: true }
                  );
                }
              }
            }
          }
        } catch {
          // Will recover via ensureOwnFamily
        }

        if (!activeFamId) {
          activeFamId = await ensureOwnFamily(firebaseUser);
        }

        // Load family metadata
        try {
          const famSnap = await getDoc(doc(db, 'families', activeFamId));
          if (famSnap.exists()) {
            const fdata = famSnap.data();
            setFamilyName(String(fdata.name || 'พื้นที่ครอบครัว'));
            setInviteCode(String(fdata.inviteCode || makeInviteCode(activeFamId)));
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `families/${activeFamId}`);
        }

        setFamilyId(activeFamId);
        setSyncReady(true);
      } catch (err) {
        console.error('Workspace bootstrap error:', err);
        showToast('เชื่อมต่อบัญชี Google แล้ว แต่โหลดพื้นที่ครอบครัวไม่สำเร็จ', 'secondary');
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsub();
  }, []);

  // Join automatically if ?join=CODE URL param exists
  useEffect(() => {
    if (!user || !syncReady || pendingJoinHandledRef.current) return;
    const params = new URLSearchParams(window.location.search);
    const joinParam = params.get('join');
    if (joinParam && joinParam.trim()) {
      pendingJoinHandledRef.current = true;
      void joinFamilyByCode(joinParam.trim()).finally(() => {
        const url = new URL(window.location.href);
        url.searchParams.delete('join');
        window.history.replaceState({}, '', url.toString());
      });
    }
  }, [user, syncReady]);

  // Real-time Firestore subscriptions (only when auth is ready and user + familyId active)
  useEffect(() => {
    setMembersSnapLoaded(false);
    setSettingsSnapLoaded(false);
    if (authLoading || !user || !familyId) return;

    const base = `families/${familyId}`;

    const unsubChildren = onSnapshot(
      collection(db, base, 'children'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ChildProfile);
        setChildrenList(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `${base}/children`)
    );

    const unsubLogs = onSnapshot(
      collection(db, base, 'logs'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ActivityLog);
        list.sort((a, b) => `${b.dateIso} ${b.time}`.localeCompare(`${a.dateIso} ${a.time}`));
        setLogs(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `${base}/logs`)
    );

    const unsubAppointments = onSnapshot(
      collection(db, base, 'appointments'),
      (snap) => {
        const list = snap.docs.map((d) => d.data() as Appointment);
        list.sort((a, b) => a.dateIso.localeCompare(b.dateIso));
        setAppointments(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `${base}/appointments`)
    );

    const unsubChecklist = onSnapshot(
      collection(db, base, 'checklist'),
      (snap) => {
        setChecklist(snap.docs.map((d) => d.data() as RoutineChecklistItem));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `${base}/checklist`)
    );

    const unsubVaccines = onSnapshot(
      collection(db, base, 'vaccines'),
      (snap) => {
        setVaccineBook(snap.docs.map((d) => d.data() as VaccineBookRecord));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `${base}/vaccines`)
    );

    const unsubMilestones = onSnapshot(
      collection(db, base, 'milestones'),
      (snap) => {
        setMilestones(snap.docs.map((d) => d.data() as MilestoneRecord));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `${base}/milestones`)
    );

    const unsubMembers = onSnapshot(
      collection(db, base, 'members'),
      (snap) => {
        setFamilyMembers(snap.docs.map((d) => d.data() as FamilyMemberProfile));
        setMembersSnapLoaded(true);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `${base}/members`)
    );

    const unsubSettings = onSnapshot(
      doc(db, base, 'settings', 'preferences'),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (typeof data.activeChildId === 'string') setActiveChildIdState(data.activeChildId);
          if (data.defaultChildSettings) setDefaultChildSettings(data.defaultChildSettings as ChildProfile);
          if (data.preferences) setPreferences(data.preferences as Preferences);
          if (Array.isArray(data.reminders)) setReminders(data.reminders as SmartReminder[]);
          if (Array.isArray(data.caregivers)) setCaregivers(data.caregivers as Caregiver[]);
        }
        setSettingsSnapLoaded(true);
      },
      (error) => handleFirestoreError(error, OperationType.GET, `${base}/settings/preferences`)
    );

    return () => {
      unsubChildren();
      unsubLogs();
      unsubAppointments();
      unsubChecklist();
      unsubVaccines();
      unsubMilestones();
      unsubMembers();
      unsubSettings();
    };
  }, [authLoading, user, familyId]);

  // Open role setup prompt on dashboard after login ONLY on first login or if user has no assigned role yet
  useEffect(() => {
    if (authLoading || !user || !syncReady || !membersSnapLoaded || !settingsSnapLoaded) return;
    if (rolePromptDismissedUid === user.uid) return;
    if (checkedRoleUidRef.current === user.uid && !justSignedInRef.current) return;

    checkedRoleUidRef.current = user.uid;

    if (justSignedInRef.current) {
      justSignedInRef.current = false;
      setActiveTab('dashboard');
    }

    const userEmail = (user.email || '').trim().toLowerCase();
    const matchedCaregiver = userEmail
      ? caregivers.find((c) => (c.email || '').trim().toLowerCase() === userEmail)
      : undefined;

    if (!matchedCaregiver) {
      setRoleSetupModalOpen(true);
    }
  }, [
    authLoading,
    user,
    syncReady,
    membersSnapLoaded,
    settingsSnapLoaded,
    caregivers,
    familyMembers,
    rolePromptDismissedUid,
  ]);

  // Firestore write helpers
  const persistDoc = async (
    subcol: string,
    docId: string,
    payload: Record<string, unknown>,
    op: OperationType = OperationType.WRITE
  ) => {
    if (!user || !familyId) return;
    const path = `families/${familyId}/${subcol}/${docId}`;
    try {
      await setDoc(
        doc(db, 'families', familyId, subcol, docId),
        sanitizeForFirestore({
          ...payload,
          updatedAt: serverTimestamp(),
        })
      );
    } catch (err) {
      handleFirestoreError(err, op, path);
    }
  };

  const removeDocFromCloud = async (subcol: string, docId: string) => {
    if (!user || !familyId) return;
    const path = `families/${familyId}/${subcol}/${docId}`;
    try {
      await deleteDoc(doc(db, 'families', familyId, subcol, docId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const persistSettings = async (patch: {
    activeChildId?: string;
    defaultChildSettings?: ChildProfile;
    preferences?: Preferences;
    reminders?: SmartReminder[];
    caregivers?: Caregiver[];
  }) => {
    if (!user || !familyId) return;
    const path = `families/${familyId}/settings/preferences`;
    try {
      await setDoc(
        doc(db, 'families', familyId, 'settings', 'preferences'),
        sanitizeForFirestore({
          activeChildId: patch.activeChildId ?? activeChildId,
          defaultChildSettings: patch.defaultChildSettings ?? defaultChildSettings,
          preferences: patch.preferences ?? preferences,
          reminders: patch.reminders ?? reminders,
          caregivers: patch.caregivers ?? caregivers,
          updatedAt: serverTimestamp(),
        })
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  };

  // Auth actions
  const signInWithGoogle = async () => {
    try {
      justSignedInRef.current = true;
      checkedRoleUidRef.current = null;
      setRolePromptDismissedUid(null);
      const result = await signInWithPopup(auth, googleProvider);
      setActiveTab('dashboard');
      showToast(`เข้าสู่ระบบสำเร็จ: ${result.user.displayName || result.user.email}`);
    } catch (error: unknown) {
      justSignedInRef.current = false;
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      console.error('Google Sign-In error:', error);
      showToast('ไม่สามารถเข้าสู่ระบบด้วย Google ได้ กรุณาลองใหม่อีกครั้ง', 'secondary');
    }
  };

  const signOutGoogle = async () => {
    try {
      justSignedInRef.current = false;
      checkedRoleUidRef.current = null;
      setRoleSetupModalOpen(false);
      setRolePromptDismissedUid(null);
      await signOut(auth);
      const local = loadInitialState();
      setChildrenList(local.childrenList);
      setActiveChildIdState(local.activeChildId);
      setDefaultChildSettings(local.defaultChildSettings);
      setLogs(local.logs);
      setChecklist(local.checklist);
      setAppointments(local.appointments);
      setReminders(local.reminders);
      setCaregivers(local.caregivers);
      setVaccineBook(local.vaccineBook);
      setMilestones(local.milestones);
      setPreferences(local.preferences);
      showToast('ออกจากระบบเรียบร้อยแล้ว', 'secondary');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const joinFamilyByCode = async (rawCode: string, roleLabel = 'ผู้ช่วยดูแล'): Promise<boolean> => {
    if (!user) {
      showToast('กรุณาเข้าสู่ระบบด้วย Google ก่อนเข้าร่วมครอบครัว', 'secondary');
      return false;
    }
    const cleanCode = rawCode.trim().toUpperCase();
    if (!/^[a-zA-Z0-9_-]{3,32}$/.test(cleanCode)) {
      showToast('รูปแบบรหัสเชิญไม่ถูกต้อง', 'secondary');
      return false;
    }

    try {
      const inviteSnap = await getDoc(doc(db, 'invites', cleanCode));
      if (!inviteSnap.exists()) {
        showToast('ไม่พบรหัสเชิญนี้ กรุณาตรวจสอบรหัสจากผู้ดูแลหลัก', 'secondary');
        return false;
      }
      const inviteData = inviteSnap.data();
      const targetFamilyId = String(inviteData.familyId);
      const targetFamilyName = String(inviteData.familyName || 'ครอบครัวลูกน้อย');

      if (targetFamilyId === familyId) {
        showToast('คุณอยู่ในพื้นที่ครอบครัวนี้แล้ว');
        return true;
      }

      const displayName = (user.displayName || 'ผู้ช่วยดูแล').trim().slice(0, 100) || 'ผู้ช่วยดูแล';
      const cleanEmail = (user.email || '').trim().toLowerCase().slice(0, 150);
      const safePhotoUrl =
        user.photoURL && user.photoURL.length <= 500 ? user.photoURL : undefined;
      await setDoc(
        doc(db, 'families', targetFamilyId, 'members', user.uid),
        sanitizeForFirestore({
          uid: user.uid,
          displayName,
          email: cleanEmail || undefined,
          roleLabel: roleLabel.slice(0, 60),
          accessLevel: 'Full Access',
          photoURL: safePhotoUrl,
          inviteCode: cleanCode,
          joinedAt: serverTimestamp(),
        })
      );

      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);
      if (!userSnap.exists()) {
        await setDoc(
          userRef,
          sanitizeForFirestore({
            uid: user.uid,
            activeFamilyId: targetFamilyId,
            displayName,
            photoURL: safePhotoUrl,
            updatedAt: serverTimestamp(),
          })
        );
      } else {
        await setDoc(
          userRef,
          sanitizeForFirestore({
            activeFamilyId: targetFamilyId,
            displayName,
            photoURL: safePhotoUrl,
            updatedAt: serverTimestamp(),
          }),
          { merge: true }
        );
      }

      setFamilyId(targetFamilyId);
      setFamilyName(targetFamilyName);
      setInviteCode(cleanCode);
      showToast(`เข้าร่วม "${targetFamilyName}" เรียบร้อยแล้ว ข้อมูลซิงค์ร่วมกันทันที`);
      return true;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `invites/${cleanCode}`);
      return false;
    }
  };

  const leaveFamilyToOwn = async () => {
    if (!user) return;
    if (familyId === user.uid) {
      showToast('คุณกำลังใช้งานพื้นที่ครอบครัวของตัวเองอยู่แล้ว');
      return;
    }
    try {
      if (familyId) {
        await deleteDoc(doc(db, 'families', familyId, 'members', user.uid));
      }
      const ownFamId = await ensureOwnFamily(user);
      const famSnap = await getDoc(doc(db, 'families', ownFamId));
      if (famSnap.exists()) {
        const fdata = famSnap.data();
        setFamilyName(String(fdata.name || 'ครอบครัวของฉัน'));
        setInviteCode(String(fdata.inviteCode || makeInviteCode(ownFamId)));
      }
      setFamilyId(ownFamId);
      showToast('กลับมาใช้งานพื้นที่ครอบครัวของตัวเองแล้ว', 'secondary');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
    }
  };

  // Live tick for timers
  useEffect(() => {
    if (!feedingTimer.running && !sleepTimer.running) return;
    const interval = window.setInterval(() => {
      if (feedingTimer.running) {
        setFeedingTimer((prev) => ({ ...prev, elapsedSec: prev.elapsedSec + 1 }));
      }
      if (sleepTimer.running) {
        setSleepTimer((prev) => ({ ...prev, elapsedSec: prev.elapsedSec + 1 }));
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [feedingTimer.running, sleepTimer.running]);

  const hydratedChildrenList = useMemo(
    () => childrenList.map((c) => hydrateChildRealtimeAge(c, preferences.language, todayIso)),
    [childrenList, preferences.language, todayIso]
  );
  const hasProfile = hydratedChildrenList.length > 0;
  const activeChild = useMemo(
    () =>
      hydratedChildrenList.find((c) => c.id === activeChildId) ||
      hydratedChildrenList[0] ||
      hydrateChildRealtimeAge(defaultChildSettings, preferences.language, todayIso),
    [hydratedChildrenList, activeChildId, defaultChildSettings, preferences.language, todayIso]
  );

  const feedingSchedule = useMemo(
    () => computeNextFeedingSchedule(logs, activeChild),
    [logs, activeChild]
  );

  const setActiveChildId = (id: string) => {
    setActiveChildIdState(id);
    void persistSettings({ activeChildId: id });
  };

  const setQuickLogModal = (kind: QuickLogKind) => {
    if (kind === null) {
      setEditingLog(null);
    }
    setQuickLogModalState(kind);
  };

  const openEditLog = (log: ActivityLog) => {
    setEditingLog(log);
    const kind: QuickLogKind = log.type === 'wake' ? 'sleep' : log.type;
    setQuickLogModalState(kind);
  };

  const closeQuickLogModal = () => {
    setEditingLog(null);
    setQuickLogModalState(null);
  };

  const openAppointmentDetails = (appointmentId: string) => {
    setSelectedAppointmentId(appointmentId);
    setActiveTab('appointment-details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openInsightsTab = (tab: InsightsSubTab) => {
    setInsightsSectionTab(tab);
    setActiveTab('insights');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addChild = (child: Omit<ChildProfile, 'id'>) => {
    const id = `child-${Date.now()}`;
    const newChild: ChildProfile = hydrateChildRealtimeAge(
      {
        ...child,
        id,
        feedingIntervalHours: child.feedingIntervalHours || activeChild.feedingIntervalHours || 3,
        targetPerMealOz: child.targetPerMealOz || activeChild.targetPerMealOz || 4,
        avatarUrl: child.avatarUrl || IMAGES.babyProm,
      },
      preferences.language,
      todayIso
    );
    const wasEmpty = childrenList.length === 0;
    setChildrenList((prev) => [...prev, newChild]);
    setActiveChildIdState(id);

    void persistDoc('children', id, newChild as unknown as Record<string, unknown>, OperationType.CREATE);
    void persistSettings({ activeChildId: id });

    if (wasEmpty) {
      const updatedLogs = logs.map((l) => (l.childId === 'default' ? { ...l, childId: id } : l));
      setLogs(updatedLogs);
      updatedLogs
        .filter((l) => l.childId === id)
        .forEach((l) => {
          void persistDoc(
            'logs',
            l.id,
            {
              ...l,
              createdByUid: l.createdByUid || user?.uid || 'local',
            } as unknown as Record<string, unknown>,
            OperationType.UPDATE
          );
        });

      const updatedChk = checklist.map((c) => (c.childId === 'default' ? { ...c, childId: id } : c));
      setChecklist(updatedChk);
      updatedChk
        .filter((c) => c.childId === id)
        .forEach((c) => {
          void persistDoc('checklist', c.id, c as unknown as Record<string, unknown>, OperationType.UPDATE);
        });

      const updatedApts = appointments.map((a) => (a.childId === 'default' ? { ...a, childId: id } : a));
      setAppointments(updatedApts);
      updatedApts
        .filter((a) => a.childId === id)
        .forEach((a) => {
          void persistDoc('appointments', a.id, a as unknown as Record<string, unknown>, OperationType.UPDATE);
        });
    }
    showToast(`เพิ่มโปรไฟล์ ${newChild.nickname} เรียบร้อยแล้ว`);
  };

  const updateChild = (id: string, patch: Partial<ChildProfile>) => {
    if (!hasProfile || id === 'default') {
      const updated = hydrateChildRealtimeAge(
        { ...defaultChildSettings, ...patch },
        preferences.language,
        todayIso
      );
      setDefaultChildSettings(updated);
      void persistSettings({ defaultChildSettings: updated });
    } else {
      const existingChild = childrenList.find((c) => c.id === id);
      const updatedChild = existingChild
        ? hydrateChildRealtimeAge({ ...existingChild, ...patch }, preferences.language, todayIso)
        : null;
      setChildrenList((prev) =>
        prev.map((c) =>
          c.id === id
            ? hydrateChildRealtimeAge({ ...c, ...patch }, preferences.language, todayIso)
            : c
        )
      );
      if (updatedChild) {
        void persistDoc('children', id, updatedChild as unknown as Record<string, unknown>, OperationType.UPDATE);
      }
    }
    showToast('บันทึกข้อมูลเรียบร้อยแล้ว');
  };

  const updateFeedingTarget = (intervalHours: number, targetPerMealOz: number) => {
    const cleanInterval = Math.max(0.5, Math.min(12, intervalHours));
    const cleanOz = Math.max(0.5, Math.min(16, targetPerMealOz));
    const dailyMilkTargetMl = Math.round(ozToMl(cleanOz) * (24 / cleanInterval));
    updateChild(activeChild.id, {
      feedingIntervalHours: cleanInterval,
      targetPerMealOz: cleanOz,
      dailyMilkTargetMl,
    });
  };

  const setChildMood = (mood: BabyMood) => {
    if (!hasProfile) {
      const updated = { ...defaultChildSettings, mood };
      setDefaultChildSettings(updated);
      void persistSettings({ defaultChildSettings: updated });
    } else {
      const existingChild = childrenList.find((c) => c.id === activeChild.id);
      setChildrenList((prev) => prev.map((c) => (c.id === activeChild.id ? { ...c, mood } : c)));
      if (existingChild) {
        void persistDoc(
          'children',
          activeChild.id,
          { ...existingChild, mood } as unknown as Record<string, unknown>,
          OperationType.UPDATE
        );
      }
    }
    if (mood === 'fussy') {
      setFussyModalOpen(true);
    }
    showToast('อัปเดตอารมณ์น้องเรียบร้อยแล้ว');
  };

  const addLog = (log: Omit<ActivityLog, 'id'>) => {
    const id = `log-${Date.now()}-${Math.floor(Math.random() * 999)}`;
    const newLog: ActivityLog = {
      ...log,
      id,
      createdByUid: user?.uid || log.createdByUid || 'local',
    };
    setLogs((prev) => [newLog, ...prev]);
    void persistDoc('logs', id, newLog as unknown as Record<string, unknown>, OperationType.CREATE);
    showToast(`บันทึก "${log.title}" เรียบร้อยแล้ว`);
  };

  const updateLog = (id: string, patch: Partial<ActivityLog>) => {
    const target = logs.find((l) => l.id === id);
    const updated: ActivityLog | null = target
      ? {
          ...target,
          ...patch,
          createdByUid: target.createdByUid || user?.uid || 'local',
        }
      : null;
    setLogs((prev) => prev.map((l) => (l.id === id && updated ? updated : l)));
    if (updated) {
      void persistDoc('logs', id, updated as unknown as Record<string, unknown>, OperationType.UPDATE);
    }
    showToast('แก้ไขข้อมูลบันทึกเรียบร้อยแล้ว');
  };

  const deleteLog = (id: string) => {
    setLogs((prev) => prev.filter((l) => l.id !== id));
    void removeDocFromCloud('logs', id);
    showToast('ลบรายการบันทึกแล้ว', 'secondary');
  };

  const toggleChecklistItem = (id: string) => {
    const target = checklist.find((item) => item.id === id);
    if (!target) return;
    const updated: RoutineChecklistItem = {
      ...target,
      status: target.status === 'completed' ? 'pending' : 'completed',
    };
    setChecklist((prev) => prev.map((item) => (item.id === id ? updated : item)));
    void persistDoc('checklist', id, updated as unknown as Record<string, unknown>, OperationType.UPDATE);
  };

  const addChecklistItem = (title: string, subtitle: string) => {
    const id = `chk-${Date.now()}`;
    const item: RoutineChecklistItem = {
      id,
      childId: activeChild.id,
      title,
      subtitle: subtitle || 'เพิ่มรายการใหม่',
      status: 'pending',
    };
    setChecklist((prev) => [...prev, item]);
    void persistDoc('checklist', id, item as unknown as Record<string, unknown>, OperationType.CREATE);
    showToast('เพิ่มรายการประจำวันแล้ว');
  };

  const incrementTummyTime = (id: string) => {
    const targetItem = checklist.find((item) => item.id === id);
    if (!targetItem) return;
    const target = targetItem.targetMinutes || 20;
    const nextElapsed = Math.min(target, (targetItem.elapsedMinutes || 0) + 5);
    const done = nextElapsed >= target;
    const updated: RoutineChecklistItem = {
      ...targetItem,
      elapsedMinutes: nextElapsed,
      status: done ? 'completed' : 'in_progress',
      subtitle: done
        ? `ทำครบ ${target} นาทีเรียบร้อยแล้ว`
        : `ทำไปแล้ว ${nextElapsed} นาที (ขาดอีก ${target - nextElapsed} น.)`,
    };
    setChecklist((prev) => prev.map((item) => (item.id === id ? updated : item)));
    void persistDoc('checklist', id, updated as unknown as Record<string, unknown>, OperationType.UPDATE);
    showToast('บันทึกเวลา Tummy Time +5 นาที');
  };

  const addAppointment = (apt: Omit<Appointment, 'id' | 'code'>) => {
    const id = `apt-${Date.now()}`;
    const code = `#APT-${Math.floor(100000 + Math.random() * 899999)}`;
    const newApt: Appointment = { ...apt, id, code };
    setAppointments((prev) => [...prev, newApt]);
    void persistDoc('appointments', id, newApt as unknown as Record<string, unknown>, OperationType.CREATE);
    showToast(`เพิ่มนัดหมาย "${apt.title}" เรียบร้อยแล้ว`);
  };

  const updateAppointment = (id: string, patch: Partial<Appointment>) => {
    const existingApt = appointments.find((a) => a.id === id);
    if (!existingApt) return;
    const updated = { ...existingApt, ...patch };
    setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)));
    void persistDoc('appointments', id, updated as unknown as Record<string, unknown>, OperationType.UPDATE);
    showToast('อัปเดตข้อมูลนัดหมายแล้ว');
  };

  const toggleAppointmentReminder = (id: string) => {
    const existingApt = appointments.find((a) => a.id === id);
    if (!existingApt) return;
    const updated = { ...existingApt, reminderSet: !existingApt.reminderSet };
    setAppointments((prev) => prev.map((a) => (a.id === id ? updated : a)));
    void persistDoc('appointments', id, updated as unknown as Record<string, unknown>, OperationType.UPDATE);
    showToast('อัปเดตการแจ้งเตือนนัดหมายแล้ว');
  };

  const togglePreVisitItem = (appointmentId: string, itemId: string) => {
    const existingApt = appointments.find((a) => a.id === appointmentId);
    if (!existingApt) return;
    const updated: Appointment = {
      ...existingApt,
      checklist: existingApt.checklist.map((item) =>
        item.id === itemId ? { ...item, checked: !item.checked } : item
      ),
    };
    setAppointments((prev) => prev.map((a) => (a.id === appointmentId ? updated : a)));
    void persistDoc(
      'appointments',
      appointmentId,
      updated as unknown as Record<string, unknown>,
      OperationType.UPDATE
    );
  };

  const addPreVisitItem = (appointmentId: string, title: string, subtitle: string) => {
    const existingApt = appointments.find((a) => a.id === appointmentId);
    if (!existingApt) return;
    const updated: Appointment = {
      ...existingApt,
      checklist: [
        ...existingApt.checklist,
        {
          id: `pre-${Date.now()}`,
          title,
          subtitle: subtitle || 'เตรียมใส่กระเป๋าแม่ลูก',
          checked: false,
          icon: 'inventory_2',
        },
      ],
    };
    setAppointments((prev) => prev.map((a) => (a.id === appointmentId ? updated : a)));
    void persistDoc(
      'appointments',
      appointmentId,
      updated as unknown as Record<string, unknown>,
      OperationType.UPDATE
    );
    showToast('เพิ่มรายการเตรียมของแล้ว');
  };

  const addDoctorQuestion = (appointmentId: string, text: string, category = 'คำถามเพิ่มเติม') => {
    const existingApt = appointments.find((a) => a.id === appointmentId);
    if (!existingApt) return;
    const updated: Appointment = {
      ...existingApt,
      questions: [
        ...existingApt.questions,
        {
          id: `q-${Date.now()}`,
          text,
          category,
          answered: false,
          note: 'บันทึกเพิ่มเติม',
        },
      ],
    };
    setAppointments((prev) => prev.map((a) => (a.id === appointmentId ? updated : a)));
    void persistDoc(
      'appointments',
      appointmentId,
      updated as unknown as Record<string, unknown>,
      OperationType.UPDATE
    );
    showToast('เพิ่มคำถามถึงคุณหมอแล้ว');
  };

  const toggleDoctorQuestionAnswered = (appointmentId: string, questionId: string) => {
    const existingApt = appointments.find((a) => a.id === appointmentId);
    if (!existingApt) return;
    const updated: Appointment = {
      ...existingApt,
      questions: existingApt.questions.map((q) =>
        q.id === questionId ? { ...q, answered: !q.answered } : q
      ),
    };
    setAppointments((prev) => prev.map((a) => (a.id === appointmentId ? updated : a)));
    void persistDoc(
      'appointments',
      appointmentId,
      updated as unknown as Record<string, unknown>,
      OperationType.UPDATE
    );
  };

  const deleteDoctorQuestion = (appointmentId: string, questionId: string) => {
    const existingApt = appointments.find((a) => a.id === appointmentId);
    if (!existingApt) return;
    const updated: Appointment = {
      ...existingApt,
      questions: existingApt.questions.filter((q) => q.id !== questionId),
    };
    setAppointments((prev) => prev.map((a) => (a.id === appointmentId ? updated : a)));
    void persistDoc(
      'appointments',
      appointmentId,
      updated as unknown as Record<string, unknown>,
      OperationType.UPDATE
    );
  };

  const toggleReminder = (id: string) => {
    const next = reminders.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
    setReminders(next);
    void persistSettings({ reminders: next });
  };

  const syncMemberRoleForEmail = (emailValue: string | undefined, roleName: string) => {
    const cleanEmail = (emailValue || '').trim().toLowerCase();
    if (!cleanEmail || !user || !familyId) return;
    const targetMember = familyMembers.find(
      (m) => (m.email || '').trim().toLowerCase() === cleanEmail
    );
    if (!targetMember) return;
    const isOwner = familyId === user.uid || familyMembers.some((m) => m.uid === user.uid && m.accessLevel === 'Owner');
    if (targetMember.uid !== user.uid && !isOwner) return;
    void setDoc(
      doc(db, 'families', familyId, 'members', targetMember.uid),
      sanitizeForFirestore({
        roleLabel: roleName.slice(0, 60),
        email: cleanEmail.slice(0, 150),
      }),
      { merge: true }
    ).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `families/${familyId}/members/${targetMember.uid}`));
  };

  const addCaregiver = (cg: Omit<Caregiver, 'id' | 'online'>) => {
    const cleanEmail = cg.email?.trim().toLowerCase().slice(0, 150) || undefined;
    const next: Caregiver[] = [
      ...caregivers,
      {
        ...cg,
        email: cleanEmail,
        id: `cg-${Date.now()}`,
        online: true,
      },
    ];
    setCaregivers(next);
    void persistSettings({ caregivers: next });
    if (cleanEmail) {
      syncMemberRoleForEmail(cleanEmail, cg.name);
    }
    showToast(`เพิ่มผู้ดูแล ${cg.name} เรียบร้อยแล้ว`);
  };

  const updateCaregiver = (id: string, patch: Partial<Caregiver>) => {
    const cleanEmail =
      patch.email !== undefined
        ? patch.email.trim().toLowerCase().slice(0, 150) || undefined
        : undefined;
    let updatedItem: Caregiver | null = null;
    const next = caregivers.map((c) => {
      if (c.id !== id) return c;
      updatedItem = {
        ...c,
        ...patch,
        email: patch.email !== undefined ? cleanEmail : c.email,
      };
      return updatedItem;
    });
    setCaregivers(next);
    void persistSettings({ caregivers: next });
    if (updatedItem && (updatedItem as Caregiver).email) {
      syncMemberRoleForEmail((updatedItem as Caregiver).email, (updatedItem as Caregiver).name);
    }
    showToast('อัปเดตข้อมูลผู้ดูแลเรียบร้อยแล้ว');
  };

  const removeCaregiver = (id: string) => {
    const next = caregivers.filter((c) => c.id !== id);
    setCaregivers(next);
    void persistSettings({ caregivers: next });
    showToast('นำผู้ดูแลออกจากรายชื่อแล้ว', 'secondary');
  };

  const updateFamilyMemberRole = async (memberUid: string, roleLabel: string, email?: string) => {
    if (!user || !familyId) return;
    const cleanRole = roleLabel.trim().slice(0, 60);
    if (!cleanRole) return;
    const cleanEmail = email !== undefined ? email.trim().toLowerCase().slice(0, 150) : undefined;
    try {
      await setDoc(
        doc(db, 'families', familyId, 'members', memberUid),
        sanitizeForFirestore({
          roleLabel: cleanRole,
          ...(cleanEmail ? { email: cleanEmail } : {}),
        }),
        { merge: true }
      );
      showToast('อัปเดตบทบาทผู้ร่วมดูแลแล้ว');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `families/${familyId}/members/${memberUid}`);
    }
  };

  const removeFamilyMember = async (memberUid: string) => {
    if (!user || !familyId) return;
    if (memberUid === user.uid) {
      if (familyId === user.uid) {
        showToast('ไม่สามารถลบเจ้าของพื้นที่ครอบครัวออกได้', 'secondary');
        return;
      }
      await leaveFamilyToOwn();
      return;
    }

    const isOwner =
      familyId === user.uid ||
      familyMembers.some((m) => m.uid === user.uid && m.accessLevel === 'Owner');
    if (!isOwner) {
      showToast('เฉพาะเจ้าของพื้นที่ครอบครัวเท่านั้นที่ลบผู้ร่วมดูแลอื่นได้', 'secondary');
      return;
    }

    const target = familyMembers.find((m) => m.uid === memberUid);
    if (target?.accessLevel === 'Owner') {
      showToast('ไม่สามารถลบเจ้าของพื้นที่ครอบครัวออกได้', 'secondary');
      return;
    }

    const path = `families/${familyId}/members/${memberUid}`;
    try {
      await deleteDoc(doc(db, 'families', familyId, 'members', memberUid));
      const targetEmail = (target?.email || '').trim().toLowerCase();
      if (targetEmail) {
        const hasLinkedCaregiver = caregivers.some(
          (c) => (c.email || '').trim().toLowerCase() === targetEmail
        );
        if (hasLinkedCaregiver) {
          const nextCaregivers = caregivers.map((c) =>
            (c.email || '').trim().toLowerCase() === targetEmail ? { ...c, email: undefined } : c
          );
          setCaregivers(nextCaregivers);
          await persistSettings({ caregivers: nextCaregivers });
        }
      }
      showToast(
        `นำ ${target?.displayName || 'ผู้ร่วมดูแล'} ออกจากพื้นที่ครอบครัวแล้ว`,
        'secondary'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const dismissRoleSetupModal = () => {
    if (user) {
      setRolePromptDismissedUid(user.uid);
    }
    setRoleSetupModalOpen(false);
  };

  const completeRoleSetup = async (roleName: string) => {
    if (!user) return;
    const cleanRole = roleName.trim().slice(0, 60);
    if (!cleanRole) return;
    const userEmail = (user.email || '').trim().toLowerCase().slice(0, 150);

    const existingByName = caregivers.find(
      (c) => c.name.trim().toLowerCase() === cleanRole.toLowerCase()
    );
    const existingByEmail = userEmail
      ? caregivers.find((c) => (c.email || '').trim().toLowerCase() === userEmail)
      : undefined;

    let nextCaregivers: Caregiver[];
    if (existingByName) {
      nextCaregivers = caregivers.map((c) => {
        if (c.id === existingByName.id) {
          return {
            ...c,
            name: cleanRole,
            roleLabel: cleanRole,
            email: userEmail || c.email,
          };
        }
        if (userEmail && (c.email || '').trim().toLowerCase() === userEmail) {
          return { ...c, email: undefined };
        }
        return c;
      });
    } else if (existingByEmail) {
      nextCaregivers = caregivers.map((c) =>
        c.id === existingByEmail.id
          ? {
              ...c,
              name: cleanRole,
              roleLabel: cleanRole,
              email: userEmail || c.email,
            }
          : c
      );
    } else {
      nextCaregivers = [
        ...caregivers,
        {
          id: `cg-${Date.now()}`,
          name: cleanRole,
          roleLabel: cleanRole,
          email: userEmail || undefined,
          contactOrNote: 'ผู้ช่วยบันทึกกิจกรรม',
          accessLevel: familyId === user.uid ? 'Full Access' : 'Helper',
          online: true,
        },
      ];
    }

    setCaregivers(nextCaregivers);
    await persistSettings({ caregivers: nextCaregivers });

    if (familyId) {
      try {
        await setDoc(
          doc(db, 'families', familyId, 'members', user.uid),
          sanitizeForFirestore({
            roleLabel: cleanRole,
            ...(userEmail ? { email: userEmail } : {}),
          }),
          { merge: true }
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `families/${familyId}/members/${user.uid}`);
      }
    }

    setRolePromptDismissedUid(user.uid);
    setRoleSetupModalOpen(false);
    showToast(`บันทึกบทบาท "${cleanRole}" เรียบร้อยแล้ว`);
  };

  const { accountOwnerRecorder, recorderOptions } = useMemo(() => {
    const userEmail = (user?.email || '').trim().toLowerCase();
    const currentMember = user ? familyMembers.find((m) => m.uid === user.uid) : undefined;
    const ownerMatchedCaregiver = userEmail
      ? caregivers.find((c) => (c.email || '').trim().toLowerCase() === userEmail)
      : undefined;

    const isGenericRole = (r?: string) =>
      !r || r === 'ผู้ดูแลหลัก' || r === 'ผู้ช่วยดูแล' || r === 'Full Access' || r === 'Helper';

    let ownerName = '';
    if (user) {
      if (ownerMatchedCaregiver) {
        ownerName = ownerMatchedCaregiver.name;
      } else if (currentMember && !isGenericRole(currentMember.roleLabel)) {
        ownerName = currentMember.roleLabel;
      } else {
        ownerName = user.displayName || user.email || 'เจ้าของบัญชี';
      }
    } else {
      ownerName = caregivers[0]?.name || '';
    }

    const options: RecorderOption[] = [];
    const seen = new Set<string>();

    // 1. Account Owner ALWAYS first
    if (user && ownerName) {
      const key = ownerName.trim().toLowerCase();
      seen.add(key);
      options.push({
        name: ownerName,
        isOwner: true,
        caregiverId: ownerMatchedCaregiver?.id,
        email: user.email || ownerMatchedCaregiver?.email,
        isMemberFallback: !ownerMatchedCaregiver,
      });
    }

    // 2. Added caregivers (never duplicate owner if owner resolved to one of these)
    for (const cg of caregivers) {
      const cleanName = cg.name.trim();
      const key = cleanName.toLowerCase();
      if (!cleanName || seen.has(key)) continue;
      seen.add(key);
      options.push({
        name: cleanName,
        isOwner: false,
        caregiverId: cg.id,
        email: cg.email,
      });
    }

    // 3. Other synced Google members who aren't matched by email to any caregiver yet
    for (const m of familyMembers) {
      if (user && m.uid === user.uid) continue;
      const mEmail = (m.email || '').trim().toLowerCase();
      if (
        mEmail &&
        caregivers.some((c) => (c.email || '').trim().toLowerCase() === mEmail)
      ) {
        continue;
      }
      const resolvedLabel = !isGenericRole(m.roleLabel) ? m.roleLabel : m.displayName;
      const cleanName = resolvedLabel.trim();
      const key = cleanName.toLowerCase();
      if (!cleanName || seen.has(key)) continue;
      seen.add(key);
      options.push({
        name: cleanName,
        isOwner: false,
        email: m.email,
        isMemberFallback: true,
      });
    }

    return { accountOwnerRecorder: ownerName, recorderOptions: options };
  }, [user, familyMembers, caregivers]);

  const toggleVaccineRecord = (id: string) => {
    const target = vaccineBook.find((v) => v.id === id);
    if (!target) return;
    const updated = { ...target, completed: !target.completed };
    setVaccineBook((prev) => prev.map((v) => (v.id === id ? updated : v)));
    void persistDoc('vaccines', id, updated as unknown as Record<string, unknown>, OperationType.UPDATE);
  };

  const addVaccineRecord = (rec: Omit<VaccineBookRecord, 'id'>) => {
    const id = `vac-${Date.now()}`;
    const nextRec = { ...rec, id };
    setVaccineBook((prev) => [...prev, nextRec]);
    void persistDoc('vaccines', id, nextRec as unknown as Record<string, unknown>, OperationType.CREATE);
    showToast('เพิ่มรายการวัคซีนเรียบร้อยแล้ว');
  };

  const toggleMilestone = (id: string) => {
    const target = milestones.find((m) => m.id === id);
    if (!target) return;
    const updated = { ...target, achieved: !target.achieved };
    setMilestones((prev) => prev.map((m) => (m.id === id ? updated : m)));
    void persistDoc('milestones', id, updated as unknown as Record<string, unknown>, OperationType.UPDATE);
  };

  const addMilestone = (ms: Omit<MilestoneRecord, 'id'>) => {
    const id = `ms-${Date.now()}`;
    const nextMs = { ...ms, id };
    setMilestones((prev) => [...prev, nextMs]);
    void persistDoc('milestones', id, nextMs as unknown as Record<string, unknown>, OperationType.CREATE);
    showToast('เพิ่มรายการพัฒนาการเรียบร้อยแล้ว');
  };

  const updatePreferences = (patch: Partial<Preferences>) => {
    const next = { ...preferences, ...patch };
    setPreferences(next);
    void persistSettings({ preferences: next });
  };

  const toggleFeedingTimer = () => {
    setFeedingTimer((prev) => ({ ...prev, running: !prev.running }));
  };

  const resetFeedingTimer = () => {
    setFeedingTimer({ running: false, elapsedSec: 0 });
  };

  const saveFeedingLog = ({
    dateIso,
    time,
    feedingKind,
    milkOz,
    foodDescription,
    foodAmount,
    caregiver,
    note,
    useTimerDuration,
  }: {
    dateIso: string;
    time: string;
    feedingKind: FeedingKind;
    milkOz: number;
    foodDescription: string;
    foodAmount: string;
    caregiver: string;
    note: string;
    useTimerDuration: boolean;
  }) => {
    const mins =
      useTimerDuration && feedingTimer.elapsedSec > 0
        ? Math.max(1, Math.round(feedingTimer.elapsedSec / 60))
        : undefined;

    const cleanOz = feedingKind === 'solid' ? 0 : Number(milkOz.toFixed(1));
    const cleanMl = cleanOz > 0 ? ozToMl(cleanOz) : 0;

    const title =
      feedingKind === 'milk'
        ? 'ให้นม'
        : feedingKind === 'solid'
          ? 'ให้อาหารเสริม / อาหารตามวัย'
          : 'ให้นม & อาหารเสริม';

    const parts: string[] = [];
    if (cleanOz > 0) {
      parts.push(`นม ${cleanOz} ออนซ์ (${cleanMl} มล.)`);
    }
    if (feedingKind !== 'milk' && foodDescription.trim()) {
      parts.push(
        `อาหาร: ${foodDescription.trim()}${foodAmount.trim() ? ` (${foodAmount.trim()})` : ''}`
      );
    }
    if (mins) {
      parts.push(`ใช้เวลา ${mins} นาที`);
    }
    const autoDesc = parts.join(' · ') || title;

    const hour = Number(time.split(':')[0] || 12);
    const payload: Omit<ActivityLog, 'id'> = {
      childId: activeChild.id,
      dateIso: dateIso || getLocalDateIso(0),
      time: time || getCurrentTimeHHMM(),
      type: 'feeding',
      title,
      description: note.trim() || autoDesc,
      caregiver,
      caregiverRole: caregiver.includes('พ่อ') ? 'dad' : caregiver.includes('ยาย') ? 'grandma' : 'mom',
      createdByUid: user?.uid || editingLog?.createdByUid || 'local',
      feedingKind,
      milkOz: cleanOz > 0 ? cleanOz : undefined,
      milkMl: cleanMl > 0 ? cleanMl : undefined,
      foodDescription: feedingKind !== 'milk' ? foodDescription.trim() : undefined,
      foodAmount: feedingKind !== 'milk' ? foodAmount.trim() : undefined,
      durationMinutes: mins,
      periodTag: hour < 12 ? 'morning' : 'afternoon',
    };

    if (editingLog) {
      updateLog(editingLog.id, payload);
    } else {
      addLog(payload);
    }

    if (useTimerDuration) {
      resetFeedingTimer();
    }
    closeQuickLogModal();
  };

  const toggleSleepTimer = () => {
    setSleepTimer((prev) => {
      if (!prev.running) {
        return {
          ...prev,
          running: true,
          startedTime: prev.startedTime || getCurrentTimeHHMM(),
        };
      }
      return { ...prev, running: false };
    });
  };

  const resetSleepTimer = () => {
    setSleepTimer({ running: false, elapsedSec: 0, startedTime: null });
  };

  const resetAllData = () => {
    const fresh = getFreshEmptyState();
    localStorage.removeItem(OLD_STORAGE_KEY);
    localStorage.removeItem(STORAGE_KEY);
    setChildrenList(fresh.childrenList);
    setActiveChildIdState(fresh.activeChildId);
    setDefaultChildSettings(fresh.defaultChildSettings);
    setLogs(fresh.logs);
    setChecklist(fresh.checklist);
    setAppointments(fresh.appointments);
    setReminders(fresh.reminders);
    setCaregivers(fresh.caregivers);
    setVaccineBook(fresh.vaccineBook);
    setMilestones(fresh.milestones);
    setFeedingTimer({ running: false, elapsedSec: 0 });
    setSleepTimer({ running: false, elapsedSec: 0, startedTime: null });
    setEditingLog(null);
    setQuickLogModalState(null);

    if (user && familyId) {
      const clearCloud = async () => {
        const subcols = ['children', 'logs', 'appointments', 'checklist', 'vaccines', 'milestones'];
        try {
          const batch = writeBatch(db);
          for (const sub of subcols) {
            const snap = await getDocs(collection(db, 'families', familyId, sub));
            snap.docs.forEach((d) => batch.delete(d.ref));
          }
          await batch.commit();
          await persistSettings({
            activeChildId: fresh.activeChildId,
            defaultChildSettings: fresh.defaultChildSettings,
            preferences: fresh.preferences,
            reminders: fresh.reminders,
            caregivers: fresh.caregivers,
          });
          await setDoc(
            doc(db, 'families', familyId, 'members', user.uid),
            sanitizeForFirestore({
              roleLabel: 'ผู้ดูแลหลัก',
            }),
            { merge: true }
          );
          checkedRoleUidRef.current = null;
          setRolePromptDismissedUid(null);
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `families/${familyId}`);
        }
      };
      void clearCloud();
    }

    showToast('ล้างข้อมูลทั้งหมดเรียบร้อยแล้ว ข้อมูลเริ่มต้นใหม่ว่างเปล่า', 'secondary');
  };

  void mlToOz;

  const value: BabyContextValue = {
    user,
    authLoading,
    syncReady,
    familyId,
    familyName,
    inviteCode,
    familyMembers,
    signInWithGoogle,
    signOutGoogle,
    joinFamilyByCode,
    leaveFamilyToOwn,
    roleSetupModalOpen,
    setRoleSetupModalOpen,
    dismissRoleSetupModal,
    completeRoleSetup,
    activeTab,
    setActiveTab,
    insightsSectionTab,
    setInsightsSectionTab,
    openInsightsTab,
    selectedAppointmentId,
    openAppointmentDetails,
    searchQuery,
    setSearchQuery,
    ageGuideModalOpen,
    setAgeGuideModalOpen,
    childrenList: hydratedChildrenList,
    hasProfile,
    activeChildId,
    activeChild,
    setActiveChildId,
    addChild,
    updateChild,
    updateFeedingTarget,
    setChildMood,
    logs,
    addLog,
    updateLog,
    deleteLog,
    editingLog,
    openEditLog,
    closeQuickLogModal,
    checklist,
    toggleChecklistItem,
    addChecklistItem,
    incrementTummyTime,
    appointments,
    addAppointment,
    updateAppointment,
    toggleAppointmentReminder,
    togglePreVisitItem,
    addPreVisitItem,
    addDoctorQuestion,
    toggleDoctorQuestionAnswered,
    deleteDoctorQuestion,
    reminders,
    toggleReminder,
    caregivers,
    addCaregiver,
    updateCaregiver,
    removeCaregiver,
    updateFamilyMemberRole,
    removeFamilyMember,
    accountOwnerRecorder,
    recorderOptions,
    vaccineBook,
    toggleVaccineRecord,
    addVaccineRecord,
    milestones,
    toggleMilestone,
    addMilestone,
    preferences,
    updatePreferences,
    quickLogModal,
    setQuickLogModal,
    fussyModalOpen,
    setFussyModalOpen,
    feedingSchedule,
    feedingTimer,
    toggleFeedingTimer,
    resetFeedingTimer,
    saveFeedingLog,
    sleepTimer,
    toggleSleepTimer,
    resetSleepTimer,
    resetAllData,
    toast,
    showToast,
  };

  return <BabyContext.Provider value={value}>{children}</BabyContext.Provider>;
}

export function useBaby() {
  const ctx = useContext(BabyContext);
  if (!ctx) throw new Error('useBaby must be used inside BabyProvider');
  return ctx;
}
