import { useState, useEffect, useCallback } from 'react';
import {
  Announcement,
  Assignment,
  AssignmentSubmission,
  AttendanceRecord,
  AttendanceStatus,
  AuditLogEntry,
  ClassLevel,
  ExamAttempt,
  Examination,
  GradingBand,
  LearnovaqDatabase,
  LearningMaterial,
  ParentTeacherMessage,
  ReadingScheduleItem,
  School,
  ScoreEntry,
  Subject,
  SubscriptionTier,
  SupportTicket,
  SyncQueueItem,
  TermReportCard,
  TimetableSlot,
  User,
  UserRole,
} from '../types/learnovaq';
import { createSeedDatabase } from '../data/seedData';
import { computeGrade, DEFAULT_WAEC_GRADING, hashPasswordSync, uid } from '../utils/helpers';

const DB_KEY = 'learnovaq_db_v1';
const SESSION_KEY = 'learnovaq_session_user_id';
const OFFLINE_CACHE_KEY = 'learnovaq_offline_materials_v1';
const SYNC_QUEUE_KEY = 'learnovaq_sync_queue_v1';

function loadDatabase(): LearnovaqDatabase {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      return JSON.parse(raw) as LearnovaqDatabase;
    }
  } catch {
    // Fallback cleanly to fresh seed
  }
  const seed = createSeedDatabase();
  localStorage.setItem(DB_KEY, JSON.stringify(seed));
  return seed;
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function useLearnovaqStore() {
  const [db, setDb] = useState<LearnovaqDatabase>(() => loadDatabase());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => localStorage.getItem(SESSION_KEY));
  const [offlineCache, setOfflineCache] = useState<Record<string, LearningMaterial>>(() =>
    loadJson<Record<string, LearningMaterial>>(OFFLINE_CACHE_KEY, {})
  );
  const [syncQueue, setSyncQueue] = useState<SyncQueueItem[]>(() => loadJson<SyncQueueItem[]>(SYNC_QUEUE_KEY, []));
  const [browserOnline, setBrowserOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [simulatedOffline, setSimulatedOffline] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() => new Date().toISOString());

  const isOnline = browserOnline && !simulatedOffline;

  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      // Storage quota safeguard
    }
  }, [db]);

  useEffect(() => {
    try {
      localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(offlineCache));
    } catch {
      // ignore
    }
  }, [offlineCache]);

  useEffect(() => {
    try {
      localStorage.setItem(SYNC_QUEUE_KEY, JSON.stringify(syncQueue));
    } catch {
      // ignore
    }
  }, [syncQueue]);

  const currentUser: User | null = db.users.find((u) => u.id === currentUserId) ?? null;
  const currentSchool: School | null =
    currentUser?.schoolId ? db.schools.find((s) => s.id === currentUser.schoolId) ?? null : null;

  const logAudit = useCallback(
    (draft: LearnovaqDatabase, actor: User | null, action: string, details: string, schoolId?: string | null): AuditLogEntry[] => {
      const entry: AuditLogEntry = {
        id: uid('aud'),
        schoolId: schoolId !== undefined ? schoolId : actor?.schoolId ?? null,
        actorId: actor?.id ?? 'system',
        actorName: actor?.fullName ?? 'System',
        actorRole: actor?.role ?? 'super_admin',
        action,
        details,
        createdAt: new Date().toISOString(),
      };
      return [entry, ...draft.auditLogs].slice(0, 120);
    },
    []
  );

  // AUTHENTICATION
  const login = useCallback(
    (email: string, password: string): { ok: boolean; error?: string; user?: User } => {
      const normalized = email.trim().toLowerCase();
      const user = db.users.find((u) => u.email.toLowerCase() === normalized);
      if (!user) return { ok: false, error: 'No account found with that email address.' };
      if (user.passwordHash !== hashPasswordSync(password)) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
      }
      if (user.status !== 'active') {
        return { ok: false, error: `This account is currently ${user.status}. Contact your school administrator.` };
      }
      if (user.schoolId) {
        const sch = db.schools.find((s) => s.id === user.schoolId);
        if (sch?.status === 'suspended') {
          return { ok: false, error: 'Your school workspace is currently suspended. Contact LEARNOVAQ support.' };
        }
      }
      setCurrentUserId(user.id);
      localStorage.setItem(SESSION_KEY, user.id);
      return { ok: true, user };
    },
    [db.schools, db.users]
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
    localStorage.removeItem(SESSION_KEY);
  }, []);

  const registerSchool = useCallback(
    (payload: {
      schoolName: string;
      motto: string;
      state: string;
      address: string;
      phone: string;
      adminName: string;
      adminEmail: string;
      password: string;
      tier: SubscriptionTier;
    }): { ok: boolean; error?: string } => {
      const email = payload.adminEmail.trim().toLowerCase();
      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        return { ok: false, error: 'An account with this email address already exists.' };
      }
      const schoolId = uid('sch');
      const sessionId = uid('ses');
      const termId = uid('trm');
      const adminId = uid('usr');
      const initials = payload.schoolName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join('');

      const newSchool: School = {
        id: schoolId,
        name: payload.schoolName.trim(),
        motto: payload.motto.trim() || 'Knowledge & Excellence',
        address: payload.address.trim(),
        state: payload.state.trim(),
        country: 'Nigeria',
        email,
        phone: payload.phone.trim(),
        status: 'active',
        tier: payload.tier,
        activeSessionId: sessionId,
        activeTermId: termId,
        caWeight: 40,
        examWeight: 60,
        gradingScale: DEFAULT_WAEC_GRADING,
        logoInitials: initials || 'LQ',
        primaryColor: '#0B1F3A',
        createdAt: new Date().toISOString(),
        isDemo: false,
      };
      const newAdmin: User = {
        id: adminId,
        schoolId,
        role: 'school_admin',
        fullName: payload.adminName.trim(),
        email,
        phone: payload.phone.trim(),
        passwordHash: hashPasswordSync(payload.password),
        staffId: 'ADM/001',
        status: 'active',
        createdAt: new Date().toISOString(),
        isDemo: false,
      };
      setDb((prev) => ({
        ...prev,
        schools: [newSchool, ...prev.schools],
        users: [newAdmin, ...prev.users],
        sessions: [{ id: sessionId, schoolId, name: '2025/2026', isActive: true }, ...prev.sessions],
        terms: [
          {
            id: termId,
            schoolId,
            sessionId,
            name: 'Second Term',
            startDate: '2026-01-12',
            endDate: '2026-04-03',
            isActive: true,
          },
          ...prev.terms,
        ],
        subjects: [
          { id: uid('sub'), schoolId, code: 'MTH', name: 'Mathematics', department: 'Core' },
          { id: uid('sub'), schoolId, code: 'ENG', name: 'English Language', department: 'Core' },
          ...prev.subjects,
        ],
        auditLogs: logAudit(prev, newAdmin, 'SCHOOL_REGISTERED', `Registered new isolated school workspace: ${newSchool.name}`, schoolId),
      }));
      setCurrentUserId(adminId);
      localStorage.setItem(SESSION_KEY, adminId);
      return { ok: true };
    },
    [db.users, logAudit]
  );

  // SYNC ENGINE
  const syncNow = useCallback(() => {
    if (!isOnline) return { ok: false, synced: 0 };
    const pending = syncQueue.filter((q) => q.status === 'pending' || q.status === 'failed');
    if (pending.length === 0) {
      setLastSyncedAt(new Date().toISOString());
      return { ok: true, synced: 0 };
    }
    setDb((prev) => {
      let completions = [...prev.lessonCompletions];
      let reading = [...prev.readingSchedule];
      for (const item of pending) {
        if (item.type === 'lesson_complete') {
          const matId = String(item.payload.materialId);
          const stuId = String(item.payload.studentId);
          const schId = String(item.payload.schoolId);
          if (!completions.some((c) => c.materialId === matId && c.studentId === stuId)) {
            completions.push({
              id: uid('lc'),
              schoolId: schId,
              studentId: stuId,
              materialId: matId,
              completedAt: item.createdAt,
              synced: true,
            });
          } else {
            completions = completions.map((c) =>
              c.materialId === matId && c.studentId === stuId ? { ...c, synced: true } : c
            );
          }
        } else if (item.type === 'reading_item') {
          const r = item.payload as unknown as ReadingScheduleItem;
          if (!reading.some((x) => x.id === r.id)) {
            reading = [r, ...reading];
          }
        }
      }
      return { ...prev, lessonCompletions: completions, readingSchedule: reading };
    });
    setSyncQueue((prev) =>
      prev.map((q) => (q.status === 'pending' || q.status === 'failed' ? { ...q, status: 'synced', errorMessage: undefined } : q))
    );
    setLastSyncedAt(new Date().toISOString());
    return { ok: true, synced: pending.length };
  }, [isOnline, syncQueue]);

  useEffect(() => {
    if (isOnline && syncQueue.some((q) => q.status === 'pending')) {
      const t = window.setTimeout(() => {
        syncNow();
      }, 600);
      return () => window.clearTimeout(t);
    }
  }, [isOnline, syncQueue, syncNow]);

  // OFFLINE DOWNLOAD CACHE
  const toggleOfflineMaterial = useCallback((material: LearningMaterial) => {
    setOfflineCache((prev) => {
      const next = { ...prev };
      if (next[material.id]) {
        delete next[material.id];
      } else {
        next[material.id] = material;
      }
      return next;
    });
  }, []);

  // SUPER ADMIN ACTIONS
  const updateSchoolStatus = useCallback(
    (schoolId: string, status: School['status']) => {
      setDb((prev) => ({
        ...prev,
        schools: prev.schools.map((s) => (s.id === schoolId ? { ...s, status } : s)),
        auditLogs: logAudit(prev, currentUser, 'SCHOOL_STATUS_UPDATED', `Updated school ${schoolId} status to ${status}`, schoolId),
      }));
    },
    [currentUser, logAudit]
  );

  const updateSchoolTier = useCallback(
    (schoolId: string, tier: SubscriptionTier) => {
      setDb((prev) => ({
        ...prev,
        schools: prev.schools.map((s) => (s.id === schoolId ? { ...s, tier } : s)),
        auditLogs: logAudit(prev, currentUser, 'SUBSCRIPTION_UPDATED', `Changed plan tier to ${tier}`, schoolId),
      }));
    },
    [currentUser, logAudit]
  );

  const submitSupportTicket = useCallback(
    (ticket: Omit<SupportTicket, 'id' | 'status' | 'createdAt'>) => {
      setDb((prev) => ({
        ...prev,
        supportTickets: [
          { ...ticket, id: uid('tkt'), status: 'open', createdAt: new Date().toISOString() },
          ...prev.supportTickets,
        ],
      }));
    },
    []
  );

  const resolveSupportTicket = useCallback(
    (ticketId: string) => {
      setDb((prev) => ({
        ...prev,
        supportTickets: prev.supportTickets.map((t) => (t.id === ticketId ? { ...t, status: 'resolved' } : t)),
      }));
    },
    []
  );

  // SCHOOL ADMIN ACTIONS
  const addUserToSchool = useCallback(
    (payload: {
      role: UserRole;
      fullName: string;
      email: string;
      phone?: string;
      classId?: string;
      admissionNumber?: string;
      dateOfBirth?: string;
      guardianName?: string;
      guardianPhone?: string;
      staffId?: string;
      linkedStudentIds?: string[];
      assignedClassIds?: string[];
      assignedSubjectIds?: string[];
      password?: string;
    }): { ok: boolean; error?: string; user?: User } => {
      if (!currentUser?.schoolId) return { ok: false, error: 'No active school workspace.' };
      const normalized = payload.email.trim().toLowerCase();
      if (db.users.some((u) => u.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'Email address already exists.' };
      }
      const newUser: User = {
        id: uid('usr'),
        schoolId: currentUser.schoolId,
        role: payload.role,
        fullName: payload.fullName.trim(),
        email: normalized,
        phone: payload.phone?.trim(),
        passwordHash: hashPasswordSync(payload.password || 'demo1234'),
        classId: payload.classId,
        admissionNumber: payload.admissionNumber?.trim(),
        dateOfBirth: payload.dateOfBirth,
        guardianName: payload.guardianName?.trim(),
        guardianPhone: payload.guardianPhone?.trim(),
        staffId: payload.staffId?.trim(),
        linkedStudentIds: payload.linkedStudentIds,
        assignedClassIds: payload.assignedClassIds,
        assignedSubjectIds: payload.assignedSubjectIds,
        status: 'active',
        createdAt: new Date().toISOString(),
        isDemo: false,
      };
      setDb((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
        auditLogs: logAudit(prev, currentUser, 'USER_CREATED', `Added ${payload.role}: ${newUser.fullName}`),
      }));
      return { ok: true, user: newUser };
    },
    [currentUser, db.users, logAudit]
  );

  const updateStudentRecord = useCallback(
    (studentId: string, patch: Partial<Pick<User, 'fullName' | 'classId' | 'status' | 'guardianName' | 'guardianPhone' | 'dateOfBirth'>>) => {
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === studentId && u.schoolId === currentUser?.schoolId ? { ...u, ...patch } : u)),
        auditLogs: logAudit(prev, currentUser, 'STUDENT_UPDATED', `Updated student record ${studentId}`),
      }));
    },
    [currentUser, logAudit]
  );

  const bulkImportStudents = useCallback(
    (rows: Array<{ fullName: string; email: string; admissionNumber: string; classId: string; guardianName: string; guardianPhone: string }>) => {
      if (!currentUser?.schoolId) return 0;
      const existingEmails = new Set(db.users.map((u) => u.email.toLowerCase()));
      const additions: User[] = [];
      for (const r of rows) {
        const em = r.email.trim().toLowerCase();
        if (!em || !r.fullName.trim() || existingEmails.has(em)) continue;
        existingEmails.add(em);
        additions.push({
          id: uid('usr'),
          schoolId: currentUser.schoolId,
          role: 'student',
          fullName: r.fullName.trim(),
          email: em,
          admissionNumber: r.admissionNumber.trim() || `ADM/${Math.floor(1000 + Math.random() * 8999)}`,
          classId: r.classId,
          guardianName: r.guardianName.trim(),
          guardianPhone: r.guardianPhone.trim(),
          passwordHash: hashPasswordSync('demo1234'),
          status: 'active',
          createdAt: new Date().toISOString(),
          isDemo: false,
        });
      }
      if (additions.length > 0) {
        setDb((prev) => ({
          ...prev,
          users: [...additions, ...prev.users],
          auditLogs: logAudit(prev, currentUser, 'BULK_STUDENT_IMPORT', `Imported ${additions.length} students via CSV.`),
        }));
      }
      return additions.length;
    },
    [currentUser, db.users, logAudit]
  );

  const createClass = useCallback(
    (payload: { name: string; arm: string; level: ClassLevel['level']; classTeacherId?: string }) => {
      if (!currentUser?.schoolId) return;
      const cls: ClassLevel = {
        id: uid('cls'),
        schoolId: currentUser.schoolId,
        name: payload.name.trim(),
        arm: payload.arm.trim().toUpperCase(),
        level: payload.level,
        classTeacherId: payload.classTeacherId || undefined,
        subjectIds: [],
      };
      setDb((prev) => ({
        ...prev,
        classes: [...prev.classes, cls],
        auditLogs: logAudit(prev, currentUser, 'CLASS_CREATED', `Created class ${cls.name} ${cls.arm}`),
      }));
    },
    [currentUser, logAudit]
  );

  const createSubject = useCallback(
    (payload: { code: string; name: string; department: Subject['department'] }) => {
      if (!currentUser?.schoolId) return;
      const sub: Subject = {
        id: uid('sub'),
        schoolId: currentUser.schoolId,
        code: payload.code.trim().toUpperCase(),
        name: payload.name.trim(),
        department: payload.department,
      };
      setDb((prev) => ({
        ...prev,
        subjects: [...prev.subjects, sub],
        auditLogs: logAudit(prev, currentUser, 'SUBJECT_CREATED', `Created subject ${sub.name} (${sub.code})`),
      }));
    },
    [currentUser, logAudit]
  );

  const toggleClassSubject = useCallback(
    (classId: string, subjectId: string) => {
      setDb((prev) => ({
        ...prev,
        classes: prev.classes.map((c) => {
          if (c.id !== classId || c.schoolId !== currentUser?.schoolId) return c;
          const exists = c.subjectIds.includes(subjectId);
          return {
            ...c,
            subjectIds: exists ? c.subjectIds.filter((s) => s !== subjectId) : [...c.subjectIds, subjectId],
          };
        }),
      }));
    },
    [currentUser]
  );

  const assignTeacherToSubject = useCallback(
    (classId: string, subjectId: string, teacherId: string) => {
      if (!currentUser?.schoolId) return;
      const sid = currentUser.schoolId;
      setDb((prev) => {
        const filtered = prev.teacherAssignments.filter(
          (ta) => !(ta.schoolId === sid && ta.classId === classId && ta.subjectId === subjectId)
        );
        const nextUsers = prev.users.map((u) => {
          if (u.id !== teacherId) return u;
          const nextClasses = Array.from(new Set([...(u.assignedClassIds || []), classId]));
          const nextSubs = Array.from(new Set([...(u.assignedSubjectIds || []), subjectId]));
          return { ...u, assignedClassIds: nextClasses, assignedSubjectIds: nextSubs };
        });
        return {
          ...prev,
          teacherAssignments: [...filtered, { id: uid('ta'), schoolId: sid, classId, subjectId, teacherId }],
          users: nextUsers,
        };
      });
    },
    [currentUser]
  );

  const createSessionOrTerm = useCallback(
    (kind: 'session' | 'term', name: string, startDate?: string, endDate?: string) => {
      if (!currentUser?.schoolId || !currentSchool) return;
      const sid = currentUser.schoolId;
      if (kind === 'session') {
        const newId = uid('ses');
        setDb((prev) => ({
          ...prev,
          sessions: prev.sessions
            .map((s) => (s.schoolId === sid ? { ...s, isActive: false } : s))
            .concat({ id: newId, schoolId: sid, name: name.trim(), isActive: true }),
          schools: prev.schools.map((sc) => (sc.id === sid ? { ...sc, activeSessionId: newId } : sc)),
          auditLogs: logAudit(prev, currentUser, 'SESSION_CREATED', `Activated academic session ${name}`),
        }));
      } else {
        const newId = uid('trm');
        setDb((prev) => ({
          ...prev,
          terms: prev.terms
            .map((t) => (t.schoolId === sid ? { ...t, isActive: false } : t))
            .concat({
              id: newId,
              schoolId: sid,
              sessionId: currentSchool.activeSessionId,
              name: name.trim(),
              startDate: startDate || '2026-01-12',
              endDate: endDate || '2026-04-03',
              isActive: true,
            }),
          schools: prev.schools.map((sc) => (sc.id === sid ? { ...sc, activeTermId: newId } : sc)),
          auditLogs: logAudit(prev, currentUser, 'TERM_CREATED', `Activated academic term ${name}`),
        }));
      }
    },
    [currentSchool, currentUser, logAudit]
  );

  const addTimetableSlot = useCallback(
    (slot: Omit<TimetableSlot, 'id' | 'schoolId'>) => {
      if (!currentUser?.schoolId) return;
      setDb((prev) => ({
        ...prev,
        timetable: [...prev.timetable, { ...slot, id: uid('tt'), schoolId: currentUser.schoolId! }],
      }));
    },
    [currentUser]
  );

  const updateSchoolSettings = useCallback(
    (patch: Partial<Pick<School, 'name' | 'motto' | 'address' | 'phone' | 'caWeight' | 'examWeight' | 'gradingScale'>>) => {
      if (!currentUser?.schoolId) return;
      setDb((prev) => ({
        ...prev,
        schools: prev.schools.map((s) => (s.id === currentUser.schoolId ? { ...s, ...patch } : s)),
        auditLogs: logAudit(prev, currentUser, 'SCHOOL_SETTINGS_UPDATED', 'Updated school profile or grading scale configuration.'),
      }));
    },
    [currentUser, logAudit]
  );

  // ATTENDANCE
  const saveAttendanceBatch = useCallback(
    (classId: string, date: string, entries: Array<{ studentId: string; status: AttendanceStatus; note?: string }>) => {
      if (!currentUser?.schoolId) return;
      const sid = currentUser.schoolId;
      setDb((prev) => {
        const remaining = prev.attendance.filter((a) => !(a.schoolId === sid && a.classId === classId && a.date === date));
        const newRecords: AttendanceRecord[] = entries.map((e) => ({
          id: uid('att'),
          schoolId: sid,
          classId,
          studentId: e.studentId,
          date,
          status: e.status,
          recordedBy: currentUser.id,
          note: e.note,
        }));
        const absentOrLate = entries.filter((e) => e.status === 'absent' || e.status === 'late');
        const notifications = [...prev.notifications];
        for (const alert of absentOrLate) {
          const parents = prev.users.filter(
            (u) => u.schoolId === sid && u.role === 'parent' && u.linkedStudentIds?.includes(alert.studentId)
          );
          const stu = prev.users.find((u) => u.id === alert.studentId);
          for (const p of parents) {
            notifications.unshift({
              id: uid('not'),
              schoolId: sid,
              userId: p.id,
              title: `Attendance Update: ${alert.status === 'absent' ? 'Absent' : 'Late'}`,
              body: `${stu?.fullName ?? 'Your child'} was marked ${alert.status} on ${date}.`,
              category: 'attendance',
              read: false,
              createdAt: new Date().toISOString(),
            });
          }
        }
        return { ...prev, attendance: [...remaining, ...newRecords], notifications };
      });
    },
    [currentUser]
  );

  // DIGITAL CLASSROOM
  const addLearningMaterial = useCallback(
    (payload: Omit<LearningMaterial, 'id' | 'schoolId' | 'sessionId' | 'termId' | 'teacherId' | 'createdAt'>) => {
      if (!currentUser?.schoolId || !currentSchool) return;
      const mat: LearningMaterial = {
        ...payload,
        id: uid('mat'),
        schoolId: currentUser.schoolId,
        sessionId: currentSchool.activeSessionId,
        termId: currentSchool.activeTermId,
        teacherId: currentUser.id,
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        materials: [mat, ...prev.materials],
        auditLogs: logAudit(prev, currentUser, 'MATERIAL_UPLOADED', `Uploaded "${mat.title}" (${mat.type.toUpperCase()})`),
      }));
    },
    [currentSchool, currentUser, logAudit]
  );

  const toggleLessonComplete = useCallback(
    (materialId: string) => {
      if (!currentUser?.schoolId) return;
      if (!isOnline) {
        setSyncQueue((prev) => [
          {
            id: uid('sq'),
            type: 'lesson_complete',
            label: `Mark lesson ${materialId} completed`,
            payload: { schoolId: currentUser.schoolId, studentId: currentUser.id, materialId },
            createdAt: new Date().toISOString(),
            status: 'pending',
          },
          ...prev,
        ]);
        setDb((prev) => {
          const exists = prev.lessonCompletions.some(
            (c) => c.studentId === currentUser.id && c.materialId === materialId
          );
          if (exists) return prev;
          return {
            ...prev,
            lessonCompletions: [
              ...prev.lessonCompletions,
              {
                id: uid('lc'),
                schoolId: currentUser.schoolId!,
                studentId: currentUser.id,
                materialId,
                completedAt: new Date().toISOString(),
                synced: false,
              },
            ],
          };
        });
        return;
      }
      setDb((prev) => {
        const exists = prev.lessonCompletions.some(
          (c) => c.studentId === currentUser.id && c.materialId === materialId
        );
        return {
          ...prev,
          lessonCompletions: exists
            ? prev.lessonCompletions.filter((c) => !(c.studentId === currentUser.id && c.materialId === materialId))
            : [
                ...prev.lessonCompletions,
                {
                  id: uid('lc'),
                  schoolId: currentUser.schoolId!,
                  studentId: currentUser.id,
                  materialId,
                  completedAt: new Date().toISOString(),
                  synced: true,
                },
              ],
        };
      });
    },
    [currentUser, isOnline]
  );

  // ASSIGNMENTS
  const createAssignment = useCallback(
    (payload: Omit<Assignment, 'id' | 'schoolId' | 'teacherId' | 'createdAt'>) => {
      if (!currentUser?.schoolId) return;
      const asg: Assignment = {
        ...payload,
        id: uid('asg'),
        schoolId: currentUser.schoolId,
        teacherId: currentUser.id,
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        assignments: [asg, ...prev.assignments],
      }));
    },
    [currentUser]
  );

  const submitAssignment = useCallback(
    (assignmentId: string, responseText: string, fileName?: string) => {
      if (!currentUser?.schoolId) return;
      const sub: AssignmentSubmission = {
        id: uid('subm'),
        schoolId: currentUser.schoolId,
        assignmentId,
        studentId: currentUser.id,
        responseText,
        fileName,
        submittedAt: new Date().toISOString(),
        status: 'submitted',
      };
      setDb((prev) => ({
        ...prev,
        submissions: [
          sub,
          ...prev.submissions.filter((x) => !(x.assignmentId === assignmentId && x.studentId === currentUser.id)),
        ],
      }));
    },
    [currentUser]
  );

  const gradeSubmission = useCallback(
    (submissionId: string, score: number, feedback: string) => {
      setDb((prev) => ({
        ...prev,
        submissions: prev.submissions.map((s) =>
          s.id === submissionId ? { ...s, score, feedback, status: 'graded' } : s
        ),
      }));
    },
    []
  );

  // EXAMINATIONS (CBT)
  const createExamination = useCallback(
    (payload: Omit<Examination, 'id' | 'schoolId' | 'sessionId' | 'termId' | 'teacherId' | 'createdAt'>) => {
      if (!currentUser?.schoolId || !currentSchool) return;
      const exm: Examination = {
        ...payload,
        id: uid('exm'),
        schoolId: currentUser.schoolId,
        sessionId: currentSchool.activeSessionId,
        termId: currentSchool.activeTermId,
        teacherId: currentUser.id,
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        examinations: [exm, ...prev.examinations],
        auditLogs: logAudit(prev, currentUser, 'EXAM_CREATED', `Created examination "${exm.title}" (${exm.status})`),
      }));
    },
    [currentSchool, currentUser, logAudit]
  );

  const updateExamStatus = useCallback((examId: string, status: Examination['status']) => {
    setDb((prev) => ({
      ...prev,
      examinations: prev.examinations.map((e) => (e.id === examId ? { ...e, status } : e)),
    }));
  }, []);

  const submitExamAttempt = useCallback(
    (exam: Examination, answers: Record<string, string | number>, tabSwitchWarnings: number) => {
      if (!currentUser?.schoolId) return null;
      let objectiveScore = 0;
      let objectiveMax = 0;
      let theoryMax = 0;
      for (const q of exam.questions) {
        if (q.type === 'objective') {
          objectiveMax += q.marks;
          if (answers[q.id] === q.correctOptionIndex) {
            objectiveScore += q.marks;
          }
        } else {
          theoryMax += q.marks;
        }
      }
      const attempt: ExamAttempt = {
        id: uid('att_exm'),
        schoolId: currentUser.schoolId,
        examId: exam.id,
        studentId: currentUser.id,
        answers,
        objectiveScore,
        objectiveMax,
        theoryScores: {},
        theoryMax,
        theoryGraded: theoryMax === 0,
        totalScore: objectiveScore,
        totalMax: objectiveMax + theoryMax,
        tabSwitchWarnings,
        startedAt: new Date().toISOString(),
        submittedAt: new Date().toISOString(),
        status: theoryMax === 0 ? 'graded' : 'submitted',
      };
      setDb((prev) => ({
        ...prev,
        examAttempts: [
          attempt,
          ...prev.examAttempts.filter((a) => !(a.examId === exam.id && a.studentId === currentUser.id)),
        ],
      }));
      return attempt;
    },
    [currentUser]
  );

  const gradeTheoryAttempt = useCallback((attemptId: string, theoryScores: Record<string, number>) => {
    setDb((prev) => ({
      ...prev,
      examAttempts: prev.examAttempts.map((a) => {
        if (a.id !== attemptId) return a;
        const theoryTotal = Object.values(theoryScores).reduce((sum, v) => sum + Number(v || 0), 0);
        return {
          ...a,
          theoryScores,
          theoryGraded: true,
          totalScore: a.objectiveScore + theoryTotal,
          status: 'graded',
        };
      }),
    }));
  }, []);

  // SCORES & REPORT CARDS
  const upsertScoreEntry = useCallback(
    (payload: { classId: string; subjectId: string; studentId: string; ca1: number; ca2: number; exam: number; submitForApproval?: boolean }) => {
      if (!currentUser?.schoolId || !currentSchool) return;
      const ca1 = Math.max(0, Math.min(20, Number(payload.ca1) || 0));
      const ca2 = Math.max(0, Math.min(20, Number(payload.ca2) || 0));
      const exam = Math.max(0, Math.min(60, Number(payload.exam) || 0));
      const total = ca1 + ca2 + exam;
      const { grade, remark } = computeGrade(total, currentSchool.gradingScale);
      const status = payload.submitForApproval ? 'pending_approval' : 'draft';

      setDb((prev) => {
        const existingIdx = prev.scores.findIndex(
          (s) =>
            s.schoolId === currentUser.schoolId &&
            s.termId === currentSchool.activeTermId &&
            s.subjectId === payload.subjectId &&
            s.studentId === payload.studentId
        );
        const entry: ScoreEntry = {
          id: existingIdx >= 0 ? prev.scores[existingIdx].id : uid('sc'),
          schoolId: currentUser.schoolId!,
          sessionId: currentSchool.activeSessionId,
          termId: currentSchool.activeTermId,
          classId: payload.classId,
          subjectId: payload.subjectId,
          studentId: payload.studentId,
          ca1,
          ca2,
          exam,
          total,
          grade,
          remark,
          status: existingIdx >= 0 && prev.scores[existingIdx].status === 'published' ? 'published' : status,
          updatedBy: currentUser.id,
          updatedAt: new Date().toISOString(),
        };
        const nextScores =
          existingIdx >= 0
            ? prev.scores.map((s, i) => (i === existingIdx ? entry : s))
            : [entry, ...prev.scores];
        return { ...prev, scores: nextScores };
      });
    },
    [currentSchool, currentUser]
  );

  const approveAndPublishStudentResult = useCallback(
    (studentId: string, classId: string, classTeacherRemark: string, principalRemark: string) => {
      if (!currentUser?.schoolId || !currentSchool) return;
      const sid = currentUser.schoolId;
      const now = new Date().toISOString();
      setDb((prev) => {
        const nextScores = prev.scores.map((s) =>
          s.schoolId === sid && s.termId === currentSchool.activeTermId && s.studentId === studentId
            ? { ...s, status: 'published' as const }
            : s
        );
        const existingRc = prev.reportCards.find(
          (r) => r.schoolId === sid && r.termId === currentSchool.activeTermId && r.studentId === studentId
        );
        const nextRc: TermReportCard = {
          id: existingRc?.id || uid('rc'),
          schoolId: sid,
          sessionId: currentSchool.activeSessionId,
          termId: currentSchool.activeTermId,
          classId,
          studentId,
          status: 'published',
          classTeacherRemark,
          principalRemark,
          approvedBy: currentUser.id,
          approvedAt: now,
          publishedAt: now,
          sharedWithParentAt: now,
        };
        const nextReportCards = existingRc
          ? prev.reportCards.map((r) => (r.id === existingRc.id ? nextRc : r))
          : [nextRc, ...prev.reportCards];

        const stu = prev.users.find((u) => u.id === studentId);
        const parents = prev.users.filter(
          (u) => u.schoolId === sid && u.role === 'parent' && u.linkedStudentIds?.includes(studentId)
        );
        const notifications = [...prev.notifications];
        notifications.unshift({
          id: uid('not'),
          schoolId: sid,
          userId: studentId,
          title: 'Term Result Published',
          body: 'Your approved term report card is now available to view and download.',
          category: 'result',
          read: false,
          createdAt: now,
        });
        for (const p of parents) {
          notifications.unshift({
            id: uid('not'),
            schoolId: sid,
            userId: p.id,
            title: `Result Published for ${stu?.fullName ?? 'Child'}`,
            body: 'The school principal has approved and published the latest term report card.',
            category: 'result',
            read: false,
            createdAt: now,
          });
        }
        return {
          ...prev,
          scores: nextScores,
          reportCards: nextReportCards,
          notifications,
          auditLogs: logAudit(prev, currentUser, 'RESULT_PUBLISHED', `Approved & published result for ${stu?.fullName ?? studentId}`),
        };
      });
    },
    [currentSchool, currentUser, logAudit]
  );

  // READING PLANNER
  const addReadingScheduleItem = useCallback(
    (item: Omit<ReadingScheduleItem, 'id' | 'schoolId' | 'studentId' | 'completed'> & { studentId?: string }) => {
      if (!currentUser?.schoolId) return;
      const entry: ReadingScheduleItem = {
        id: uid('rs'),
        schoolId: currentUser.schoolId,
        studentId: item.studentId || currentUser.id,
        classId: item.classId,
        subjectId: item.subjectId,
        title: item.title,
        studyDate: item.studyDate,
        startTime: item.startTime,
        durationMinutes: item.durationMinutes,
        reminderEnabled: item.reminderEnabled,
        completed: false,
        recommendedBy: item.studentId === 'recommended' ? currentUser.fullName : undefined,
      };
      if (!isOnline) {
        setSyncQueue((prev) => [
          {
            id: uid('sq'),
            type: 'reading_item',
            label: `Add reading session: ${entry.title}`,
            payload: entry as unknown as Record<string, unknown>,
            createdAt: new Date().toISOString(),
            status: 'pending',
          },
          ...prev,
        ]);
      }
      setDb((prev) => ({ ...prev, readingSchedule: [entry, ...prev.readingSchedule] }));
    },
    [currentUser, isOnline]
  );

  const toggleReadingItem = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      readingSchedule: prev.readingSchedule.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r)),
    }));
  }, []);

  // COMMUNICATION
  const sendAnnouncement = useCallback(
    (payload: Omit<Announcement, 'id' | 'schoolId' | 'createdBy' | 'createdByName' | 'createdAt'>) => {
      if (!currentUser?.schoolId) return;
      const ann: Announcement = {
        ...payload,
        id: uid('ann'),
        schoolId: currentUser.schoolId,
        createdBy: currentUser.id,
        createdByName: currentUser.fullName,
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({
        ...prev,
        announcements: [ann, ...prev.announcements],
        auditLogs: logAudit(prev, currentUser, 'ANNOUNCEMENT_SENT', `Sent "${ann.title}" to ${ann.audience}`),
      }));
    },
    [currentUser, logAudit]
  );

  const sendMessage = useCallback(
    (studentId: string, recipientId: string, body: string) => {
      if (!currentUser?.schoolId || !body.trim()) return;
      const msg: ParentTeacherMessage = {
        id: uid('msg'),
        schoolId: currentUser.schoolId,
        studentId,
        senderId: currentUser.id,
        senderName: currentUser.fullName,
        senderRole: currentUser.role,
        recipientId,
        body: body.trim(),
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, messages: [...prev.messages, msg] }));
    },
    [currentUser]
  );

  const markNotificationRead = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const resetDemoWorkspace = useCallback(() => {
    const fresh = createSeedDatabase();
    setDb(fresh);
    localStorage.setItem(DB_KEY, JSON.stringify(fresh));
    setSyncQueue([]);
    setOfflineCache({});
  }, []);

  return {
    db,
    currentUser,
    currentSchool,
    isOnline,
    simulatedOffline,
    setSimulatedOffline,
    offlineCache,
    syncQueue,
    lastSyncedAt,
    syncNow,
    toggleOfflineMaterial,
    login,
    logout,
    registerSchool,
    updateSchoolStatus,
    updateSchoolTier,
    submitSupportTicket,
    resolveSupportTicket,
    addUserToSchool,
    updateStudentRecord,
    bulkImportStudents,
    createClass,
    createSubject,
    toggleClassSubject,
    assignTeacherToSubject,
    createSessionOrTerm,
    addTimetableSlot,
    updateSchoolSettings,
    saveAttendanceBatch,
    addLearningMaterial,
    toggleLessonComplete,
    createAssignment,
    submitAssignment,
    gradeSubmission,
    createExamination,
    updateExamStatus,
    submitExamAttempt,
    gradeTheoryAttempt,
    upsertScoreEntry,
    approveAndPublishStudentResult,
    addReadingScheduleItem,
    toggleReadingItem,
    sendAnnouncement,
    sendMessage,
    markNotificationRead,
    resetDemoWorkspace,
  };
}

export type LearnovaqStore = ReturnType<typeof useLearnovaqStore>;
