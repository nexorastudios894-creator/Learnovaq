import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  FileBarChart2,
  FileEdit,
  LayoutDashboard,
  Megaphone,
  RefreshCw,
  Trash2,
  TrendingUp,
  WifiOff,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardShell, NavItem } from '../common/DashboardShell';
import { Modal } from '../common/Modal';
import { ReportCardView } from '../common/ReportCardView';
import { LearnovaqStore } from '../../store/useLearnovaqStore';
import { Examination, LearningMaterial } from '../../types/learnovaq';
import { formatShortDate } from '../../utils/helpers';

export const StudentPortal: React.FC<{ store: LearnovaqStore }> = ({ store }) => {
  const [tab, setTab] = useState('dashboard');
  const { currentUser, currentSchool, db, offlineCache, syncQueue, isOnline } = store;

  const sid = currentSchool?.id || '';
  const myClass = useMemo(() => db.classes.find((c) => c.id === currentUser?.classId), [currentUser?.classId, db.classes]);
  // AUTO-ASSIGNED subjects from student's class — zero manual registration required!
  const mySubjects = useMemo(
    () => db.subjects.filter((s) => s.schoolId === sid && (myClass?.subjectIds || []).includes(s.id)),
    [db.subjects, myClass?.subjectIds, sid]
  );
  const myMaterials = useMemo(
    () => db.materials.filter((m) => m.schoolId === sid && m.classId === myClass?.id),
    [db.materials, myClass?.id, sid]
  );
  const myCompletions = useMemo(
    () => db.lessonCompletions.filter((c) => c.studentId === currentUser?.id).map((c) => c.materialId),
    [currentUser?.id, db.lessonCompletions]
  );
  const myAssignments = useMemo(
    () => db.assignments.filter((a) => a.schoolId === sid && a.classId === myClass?.id),
    [db.assignments, myClass?.id, sid]
  );
  const myExams = useMemo(
    () => db.examinations.filter((e) => e.schoolId === sid && e.classId === myClass?.id && e.status === 'published'),
    [db.examinations, myClass?.id, sid]
  );
  const myReportCard = useMemo(
    () => db.reportCards.find((r) => r.studentId === currentUser?.id && r.termId === currentSchool?.activeTermId),
    [currentSchool?.activeTermId, currentUser?.id, db.reportCards]
  );
  const myPublishedScores = useMemo(
    () => db.scores.filter((s) => s.studentId === currentUser?.id && s.status === 'published'),
    [currentUser?.id, db.scores]
  );
  const myReading = useMemo(
    () =>
      db.readingSchedule.filter(
        (r) =>
          r.schoolId === sid &&
          (r.studentId === currentUser?.id || (r.studentId === 'recommended' && r.classId === myClass?.id))
      ),
    [currentUser?.id, db.readingSchedule, myClass?.id, sid]
  );
  const myAnnouncements = useMemo(
    () =>
      db.announcements.filter(
        (a) => a.schoolId === sid && (a.audience === 'all' || a.audience === 'students' || (a.audience === 'class' && a.targetClassId === myClass?.id))
      ),
    [db.announcements, myClass?.id, sid]
  );

  // Digital classroom state
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('all');
  const [readingMaterial, setReadingMaterial] = useState<LearningMaterial | null>(null);

  // Assignment submission state
  const [submitModal, setSubmitModal] = useState<string | null>(null);
  const [subText, setSubText] = useState('');
  const [subFile, setSubFile] = useState('');

  // Reading planner form
  const [newStudy, setNewStudy] = useState({
    subjectId: mySubjects[0]?.id || '',
    title: '',
    studyDate: new Date().toISOString().slice(0, 10),
    startTime: '17:00',
    durationMinutes: 45,
    reminderEnabled: true,
  });

  // Active CBT Examination Engine State
  const [activeExam, setActiveExam] = useState<Examination | null>(null);
  const [examIndex, setExamIndex] = useState(0);
  const [examAnswers, setExamAnswers] = useState<Record<string, string | number>>({});
  const [timeLeftSec, setTimeLeftSec] = useState(0);
  const [tabWarnings, setTabWarnings] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  // Auto-save active exam draft to localStorage for interrupted connection recovery
  useEffect(() => {
    if (!activeExam || !currentUser) return;
    localStorage.setItem(
      `learnovaq_exam_draft_${currentUser.id}_${activeExam.id}`,
      JSON.stringify({ answers: examAnswers, timeLeftSec, tabWarnings })
    );
  }, [activeExam, currentUser, examAnswers, tabWarnings, timeLeftSec]);

  // Countdown timer
  useEffect(() => {
    if (!activeExam) return;
    const interval = window.setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          store.submitExamAttempt(activeExam, examAnswers, tabWarnings);
          localStorage.removeItem(`learnovaq_exam_draft_${currentUser?.id}_${activeExam.id}`);
          setActiveExam(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeExam, currentUser?.id, examAnswers, store, tabWarnings]);

  // Exam integrity: detect tab switches
  useEffect(() => {
    if (!activeExam) return;
    const onVis = () => {
      if (document.hidden) {
        setTabWarnings((w) => w + 1);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [activeExam]);

  const startExam = (exam: Examination) => {
    const draftRaw = localStorage.getItem(`learnovaq_exam_draft_${currentUser?.id}_${exam.id}`);
    if (draftRaw) {
      try {
        const draft = JSON.parse(draftRaw) as { answers: Record<string, string | number>; timeLeftSec: number; tabWarnings: number };
        setExamAnswers(draft.answers || {});
        setTimeLeftSec(draft.timeLeftSec || exam.durationMinutes * 60);
        setTabWarnings(draft.tabWarnings || 0);
      } catch {
        setExamAnswers({});
        setTimeLeftSec(exam.durationMinutes * 60);
        setTabWarnings(0);
      }
    } else {
      setExamAnswers({});
      setTimeLeftSec(exam.durationMinutes * 60);
      setTabWarnings(0);
    }
    setExamIndex(0);
    setActiveExam(exam);
  };

  const finishExam = () => {
    if (!activeExam) return;
    store.submitExamAttempt(activeExam, examAnswers, tabWarnings);
    localStorage.removeItem(`learnovaq_exam_draft_${currentUser?.id}_${activeExam.id}`);
    setActiveExam(null);
    setConfirmSubmit(false);
  };

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'My Dashboard', icon: LayoutDashboard },
    { id: 'subjects', label: 'My Subjects', icon: BookOpen },
    { id: 'classroom', label: 'Digital Classroom', icon: BookOpen },
    { id: 'assignments', label: 'Assignments', icon: FileEdit },
    { id: 'exams', label: 'Examinations', icon: ClipboardCheck },
    { id: 'results', label: 'My Results', icon: FileBarChart2 },
    { id: 'planner', label: 'Reading Timetable', icon: Calendar },
    { id: 'offline', label: 'Offline Library', icon: WifiOff, badge: Object.keys(offlineCache).length },
    { id: 'progress', label: 'Learning Progress', icon: TrendingUp },
    { id: 'announcements', label: 'Announcements', icon: Megaphone },
  ];

  const completionPct = myMaterials.length ? Math.round((myCompletions.filter((id) => myMaterials.some((m) => m.id === id)).length / myMaterials.length) * 100) : 0;
  const cachedList = Object.values(offlineCache).filter((m) => m.schoolId === sid);

  const progressChartData = myPublishedScores.map((sc) => ({
    name: mySubjects.find((s) => s.id === sc.subjectId)?.code || sc.subjectId,
    score: sc.total,
  }));

  if (!currentUser || !currentSchool) return null;

  // Full-Screen Clean CBT Exam Interface
  if (activeExam) {
    const q = activeExam.questions[examIndex];
    const mins = Math.floor(timeLeftSec / 60).toString().padStart(2, '0');
    const secs = (timeLeftSec % 60).toString().padStart(2, '0');
    const answeredCount = activeExam.questions.filter((item) => examAnswers[item.id] !== undefined && examAnswers[item.id] !== '').length;

    return (
      <div className="min-h-screen bg-[#F6F8FB] flex flex-col">
        <header className="bg-[#0B1F3A] text-white px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#D8B44B]">{mySubjects.find((s) => s.id === activeExam.subjectId)?.name}</p>
            <h1 className="font-display text-lg font-bold">{activeExam.title}</h1>
          </div>
          <div className="flex items-center gap-5">
            <span className="text-xs text-slate-300">
              Answered: <strong className="font-mono text-white">{answeredCount}/{activeExam.questions.length}</strong>
            </span>
            <span className={`inline-flex items-center gap-1.5 font-mono text-lg font-bold tabular-nums px-3 py-1 rounded ${timeLeftSec < 120 ? 'bg-red-600 text-white' : 'bg-[#1D3E6B] text-[#D8B44B]'}`}>
              <Clock className="w-4 h-4" />
              {mins}:{secs}
            </span>
          </div>
        </header>

        {tabWarnings > 0 && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-2 text-xs text-amber-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Integrity notice: {tabWarnings} tab switch event(s) recorded and attached to your attempt.
          </div>
        )}

        <main className="max-w-4xl w-full mx-auto p-4 sm:p-8 flex-1 space-y-6">
          <div className="flex flex-wrap gap-2">
            {activeExam.questions.map((item, idx) => {
              const done = examAnswers[item.id] !== undefined && examAnswers[item.id] !== '';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setExamIndex(idx)}
                  className={`w-9 h-9 rounded-md font-mono text-xs font-semibold border transition-colors ${
                    idx === examIndex
                      ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                      : done
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Question {examIndex + 1} of {activeExam.questions.length} · {q.type === 'objective' ? 'Objective (Auto-marked)' : 'Theory (Teacher-marked)'}</span>
              <span className="font-mono">{q.marks} marks</span>
            </div>
            <p className="text-base sm:text-lg font-medium text-[#0B1F3A] leading-relaxed">{q.prompt}</p>

            {q.type === 'objective' ? (
              <div className="space-y-2.5">
                {(q.options || []).map((opt, oIdx) => {
                  const selected = examAnswers[q.id] === oIdx;
                  return (
                    <button
                      key={oIdx}
                      type="button"
                      onClick={() => setExamAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                      className={`w-full text-left px-4 py-3 rounded-md border text-sm flex items-center gap-3 transition-colors ${
                        selected
                          ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                          : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <span className="font-mono font-bold text-xs">{String.fromCharCode(65 + oIdx)}.</span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <textarea
                rows={6}
                value={String(examAnswers[q.id] || '')}
                onChange={(e) => setExamAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                placeholder="Show your working and explanation clearly..."
                className="w-full px-4 py-3 text-sm border border-slate-300 rounded-md focus:ring-2 focus:ring-[#0B1F3A] focus:outline-none"
              />
            )}

            <p className="text-[11px] text-slate-500">Answers save automatically to local storage in case your connection drops.</p>
          </div>

          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={examIndex === 0}
              onClick={() => setExamIndex((i) => Math.max(0, i - 1))}
              className="px-4 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-md disabled:opacity-40"
            >
              Previous
            </button>
            <div className="flex items-center gap-2">
              {examIndex < activeExam.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setExamIndex((i) => Math.min(activeExam.questions.length - 1, i + 1))}
                  className="px-5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md"
                >
                  Next Question
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSubmit(true)}
                  className="px-5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-md hover:bg-emerald-800"
                >
                  Submit Examination
                </button>
              )}
            </div>
          </div>
        </main>

        <Modal open={confirmSubmit} onClose={() => setConfirmSubmit(false)} title="Submit Examination?">
          <p className="text-sm text-slate-600">
            You answered <strong>{answeredCount} of {activeExam.questions.length}</strong> questions. Objective items are graded instantly; theory responses go to your teacher.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" onClick={() => setConfirmSubmit(false)} className="px-4 py-2 text-xs font-medium border border-slate-300 rounded-md">Keep Reviewing</button>
            <button type="button" onClick={finishExam} className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-md">Confirm &amp; Submit</button>
          </div>
        </Modal>
      </div>
    );
  }

  return (
    <DashboardShell
      user={currentUser}
      school={currentSchool}
      roleLabel={`Student Portal · ${myClass ? `${myClass.name} ${myClass.arm}` : ''}`}
      navItems={navItems}
      activeTab={tab}
      onSelectTab={setTab}
      onLogout={store.logout}
      isOnline={isOnline}
      simulatedOffline={store.simulatedOffline}
      onToggleSimulatedOffline={() => store.setSimulatedOffline((v) => !v)}
      pendingSyncCount={syncQueue.filter((q) => q.status === 'pending').length}
      onSyncNow={store.syncNow}
    >
      {tab === 'dashboard' && (
        <div className="space-y-6">
          <div className="bg-[#0B1F3A] text-white rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#D8B44B]">{currentUser.admissionNumber} · {myClass ? `${myClass.name} ${myClass.arm}` : 'Student'}</p>
              <h2 className="font-display text-2xl font-bold mt-1">Welcome back, {currentUser.fullName.split(' ')[0]}</h2>
              <p className="text-sm text-slate-300 mt-1">You have completed {completionPct}% of your current term lessons. {cachedList.length} note(s) saved offline.</p>
            </div>
            <button
              type="button"
              onClick={() => setTab('classroom')}
              className="px-4 py-2.5 text-xs font-semibold bg-[#C59B27] text-[#0B1F3A] rounded-md hover:bg-[#D8B44B] whitespace-nowrap shrink-0"
            >
              Open Digital Classroom
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Assigned Subjects</p>
              <p className="font-mono text-2xl font-bold text-[#0B1F3A] mt-1 tabular-nums">{mySubjects.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Lesson Progress</p>
              <p className="font-mono text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{completionPct}%</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Published Exams</p>
              <p className="font-mono text-2xl font-bold text-[#0B1F3A] mt-1 tabular-nums">{myExams.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Saved Offline</p>
              <p className="font-mono text-2xl font-bold text-[#9A7819] mt-1 tabular-nums">{cachedList.length}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Upcoming Study Sessions</h3>
              {myReading.slice(0, 3).map((r) => (
                <div key={r.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-b-0 text-xs">
                  <div>
                    <p className={`font-medium ${r.completed ? 'line-through text-slate-400' : 'text-[#0B1F3A]'}`}>{r.title}</p>
                    <p className="text-slate-500">{r.studyDate} · {r.startTime} · {r.durationMinutes} min</p>
                  </div>
                  <button type="button" onClick={() => store.toggleReadingItem(r.id)} className="text-[#9A7819] font-semibold">
                    {r.completed ? 'Undo' : 'Done'}
                  </button>
                </div>
              ))}
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Pending Assignments</h3>
              {myAssignments.map((a) => {
                const sub = db.submissions.find((s) => s.assignmentId === a.id && s.studentId === currentUser.id);
                return (
                  <div key={a.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-b-0 text-xs">
                    <div>
                      <p className="font-medium text-[#0B1F3A]">{a.title}</p>
                      <p className="text-slate-500">Due {a.dueDate} · {sub ? (sub.status === 'graded' ? `Graded ${sub.score}/${a.maxScore}` : 'Submitted') : 'Pending'}</p>
                    </div>
                    <button type="button" onClick={() => setTab('assignments')} className="text-[#0B1F3A] font-semibold underline">Open</button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'subjects' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Subjects are automatically assigned by your school administrator for <strong>{myClass ? `${myClass.name} ${myClass.arm}` : 'your class'}</strong>.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {mySubjects.map((sub) => {
              const mats = myMaterials.filter((m) => m.subjectId === sub.id);
              const done = mats.filter((m) => myCompletions.includes(m.id)).length;
              const pct = mats.length ? Math.round((done / mats.length) * 100) : 0;
              return (
                <div key={sub.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#9A7819] font-semibold">{sub.code}</span>
                    <span className="text-xs text-slate-500">{sub.department}</span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0B1F3A]">{sub.name}</h3>
                  <div>
                    <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                      <span>{done}/{mats.length} lessons completed</span>
                      <span className="font-mono tabular-nums">{pct}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full bg-[#0B1F3A]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubjectFilter(sub.id);
                      setTab('classroom');
                    }}
                    className="text-xs font-semibold text-[#0B1F3A] hover:underline"
                  >
                    Open Lessons →
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'classroom' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedSubjectFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border ${selectedSubjectFilter === 'all' ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]' : 'bg-white text-slate-700 border-slate-300'}`}
            >
              All Subjects
            </button>
            {mySubjects.map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubjectFilter(sub.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border ${selectedSubjectFilter === sub.id ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]' : 'bg-white text-slate-700 border-slate-300'}`}
              >
                {sub.name}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {myMaterials
              .filter((m) => selectedSubjectFilter === 'all' || m.subjectId === selectedSubjectFilter)
              .map((mat) => {
                const isDone = myCompletions.includes(mat.id);
                const isSavedOffline = !!offlineCache[mat.id];
                const sub = mySubjects.find((s) => s.id === mat.subjectId);
                return (
                  <div key={mat.id} className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs text-slate-500">
                        {sub?.name} · {mat.topic} · Lesson {mat.lessonNumber} · {mat.type.toUpperCase()} · {mat.durationMinutes} min
                      </p>
                      <h3 className="font-display text-base font-bold text-[#0B1F3A]">{mat.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{mat.summary}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setReadingMaterial(mat)}
                        className="px-3 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md"
                      >
                        Study Lesson
                      </button>
                      {mat.offlineApproved && (
                        <button
                          type="button"
                          onClick={() => store.toggleOfflineMaterial(mat)}
                          className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border ${
                            isSavedOffline ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-slate-300 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Download className="w-3.5 h-3.5" />
                          {isSavedOffline ? 'Saved Offline' : 'Save Offline'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => store.toggleLessonComplete(mat.id)}
                        className={`inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-md border ${
                          isDone ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-slate-300 text-slate-700'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isDone ? 'Completed' : 'Mark Done'}
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {tab === 'assignments' && (
        <div className="space-y-4">
          {myAssignments.map((a) => {
            const sub = db.submissions.find((s) => s.assignmentId === a.id && s.studentId === currentUser.id);
            return (
              <div key={a.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0B1F3A]">{a.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{mySubjects.find((s) => s.id === a.subjectId)?.name} · Due {a.dueDate} · {a.maxScore} marks</p>
                  </div>
                  <span className={`text-xs font-semibold ${sub?.status === 'graded' ? 'text-emerald-700' : sub ? 'text-[#0B1F3A]' : 'text-amber-700'}`}>
                    {sub?.status === 'graded' ? `Graded: ${sub.score}/${a.maxScore}` : sub ? 'Submitted' : 'Pending'}
                  </span>
                </div>
                <p className="text-xs text-slate-700">{a.instructions}</p>
                {sub?.feedback && (
                  <p className="p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-900">
                    <strong>Teacher Feedback:</strong> {sub.feedback}
                  </p>
                )}
                {!sub && (
                  <button
                    type="button"
                    disabled={!isOnline}
                    onClick={() => setSubmitModal(a.id)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md disabled:opacity-50"
                  >
                    {isOnline ? 'Submit Work' : 'Online Only'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'exams' && (
        <div className="space-y-4">
          {!isOnline && (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900">
              Online examinations require an active connection to start and submit securely. Use the Offline Library to continue revising downloaded notes.
            </div>
          )}
          {myExams.map((ex) => {
            const attempt = db.examAttempts.find((a) => a.examId === ex.id && a.studentId === currentUser.id);
            return (
              <div key={ex.id} className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0B1F3A]">{ex.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {mySubjects.find((s) => s.id === ex.subjectId)?.name} · {ex.durationMinutes} min · {ex.questions.length} questions · Scheduled {ex.scheduledDate}
                  </p>
                  {attempt && (
                    <p className="text-xs font-medium text-emerald-700 mt-1.5">
                      Submitted · Objective: {attempt.objectiveScore}/{attempt.objectiveMax} · Total: {attempt.totalScore}/{attempt.totalMax} ({attempt.theoryGraded ? 'Final Score' : 'Theory awaiting teacher marking'})
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={!isOnline}
                  onClick={() => startExam(ex)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md disabled:opacity-50 shrink-0"
                >
                  {attempt ? 'Retake Exam' : 'Start CBT Exam'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'results' && (
        myReportCard?.status === 'published' ? (
          <ReportCardView
            school={currentSchool}
            session={db.sessions.find((s) => s.id === currentSchool.activeSessionId)}
            term={db.terms.find((t) => t.id === currentSchool.activeTermId)}
            classLevel={myClass}
            student={currentUser}
            scores={myPublishedScores}
            subjects={mySubjects}
            attendance={db.attendance.filter((a) => a.schoolId === sid)}
            reportCard={myReportCard}
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">Results Pending Principal Approval</h3>
            <p className="text-xs text-slate-600 mt-1">Your report card will appear here once formally approved and published.</p>
          </div>
        )
      )}

      {tab === 'planner' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newStudy.title) return;
              store.addReadingScheduleItem({ ...newStudy, subjectId: newStudy.subjectId || mySubjects[0]?.id || '' });
              setNewStudy((s) => ({ ...s, title: '' }));
            }}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-3 h-fit text-xs"
          >
            <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Add Reading Session</h3>
            <select value={newStudy.subjectId || mySubjects[0]?.id} onChange={(e) => setNewStudy((s) => ({ ...s, subjectId: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded bg-white">
              {mySubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <input required placeholder="Topic or study goal" value={newStudy.title} onChange={(e) => setNewStudy((s) => ({ ...s, title: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded" />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={newStudy.studyDate} onChange={(e) => setNewStudy((s) => ({ ...s, studyDate: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded" />
              <input type="time" value={newStudy.startTime} onChange={(e) => setNewStudy((s) => ({ ...s, startTime: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded" />
            </div>
            <label className="flex items-center gap-2 text-slate-600">
              <input type="checkbox" checked={newStudy.reminderEnabled} onChange={(e) => setNewStudy((s) => ({ ...s, reminderEnabled: e.target.checked }))} />
              Enable study reminder
            </label>
            <button type="submit" className="w-full py-2 font-semibold text-white bg-[#0B1F3A] rounded-md">Save to Timetable</button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {myReading.map((r) => (
              <div key={r.id} className="p-4 flex items-center justify-between gap-4 text-xs">
                <div>
                  <p className={`text-sm font-semibold ${r.completed ? 'line-through text-slate-400' : 'text-[#0B1F3A]'}`}>{r.title}</p>
                  <p className="text-slate-500 mt-0.5">
                    {mySubjects.find((s) => s.id === r.subjectId)?.name} · {r.studyDate} at {r.startTime} · {r.durationMinutes} min
                    {r.recommendedBy ? ` · Recommended by ${r.recommendedBy}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => store.toggleReadingItem(r.id)}
                  className={`px-3 py-1.5 rounded border font-medium ${r.completed ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-slate-300 text-slate-700'}`}
                >
                  {r.completed ? 'Completed' : 'Mark Done'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'offline' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-5 space-y-1.5">
              <p className="font-display text-sm font-bold text-emerald-900">Works Offline</p>
              <p className="text-emerald-800">• Reading downloaded lesson notes &amp; revision packs</p>
              <p className="text-emerald-800">• Viewing cached reading timetable</p>
              <p className="text-emerald-800">• Marking lessons completed (queued locally for sync)</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-1.5">
              <p className="font-display text-sm font-bold text-[#0B1F3A]">Online Only</p>
              <p className="text-slate-600">• Starting &amp; submitting live CBT examinations</p>
              <p className="text-slate-600">• Uploading new assignment files</p>
              <p className="text-slate-600">• Real-time parent-teacher messaging &amp; new announcements</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Synchronisation Queue</h3>
                <p className="text-xs text-slate-500">
                  Connection: <strong>{isOnline ? 'Online' : 'Offline Mode'}</strong> · Pending items: <strong className="font-mono">{syncQueue.filter((q) => q.status === 'pending').length}</strong>
                </p>
              </div>
              <button
                type="button"
                disabled={!isOnline}
                onClick={store.syncNow}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Sync Now
              </button>
            </div>
            {syncQueue.length === 0 ? (
              <p className="text-xs text-slate-500">All supported offline activities are synchronized. Use the top bar “Online” toggle to test offline queuing.</p>
            ) : (
              <div className="divide-y divide-slate-200">
                {syncQueue.slice(0, 8).map((item) => (
                  <div key={item.id} className="py-2 flex items-center justify-between text-xs">
                    <span>{item.label}</span>
                    <span className={`font-medium capitalize ${item.status === 'synced' ? 'text-emerald-700' : 'text-amber-700'}`}>{item.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            <div className="px-5 py-4">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Downloaded Study Materials ({cachedList.length})</h3>
            </div>
            {cachedList.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">No materials saved offline yet. Open the Digital Classroom and click “Save Offline”.</div>
            ) : (
              cachedList.map((m) => (
                <div key={m.id} className="p-4 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#0B1F3A]">{m.title}</p>
                    <p className="text-slate-500">{m.topic} · Cached locally for offline reading</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setReadingMaterial(m)} className="px-3 py-1.5 font-semibold text-white bg-[#0B1F3A] rounded">Read</button>
                    <button type="button" onClick={() => store.toggleOfflineMaterial(m)} className="p-1.5 text-slate-500 hover:text-red-700" aria-label="Remove offline copy">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'progress' && (
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Academic Performance Across Published Subjects</h3>
          <div className="h-72 mt-4">
            {progressChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">No published results yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={progressChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="score" name="Total Score" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}

      {tab === 'announcements' && (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {myAnnouncements.map((a) => (
            <div key={a.id} className="p-5">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">{a.title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{a.createdByName} · {formatShortDate(a.createdAt)}</p>
              <p className="text-sm text-slate-700 mt-2">{a.body}</p>
            </div>
          ))}
        </div>
      )}

      {/* Lesson Reader Modal */}
      <Modal
        open={!!readingMaterial}
        onClose={() => setReadingMaterial(null)}
        title={readingMaterial?.title || 'Lesson'}
        subtitle={readingMaterial ? `${readingMaterial.topic} · Lesson ${readingMaterial.lessonNumber} · ${readingMaterial.type.toUpperCase()}` : ''}
        maxWidth="max-w-2xl"
      >
        {readingMaterial && (
          <div className="space-y-4">
            <pre className="whitespace-pre-wrap font-sans text-sm text-slate-800 leading-relaxed bg-slate-50 border border-slate-200 rounded-md p-5">
              {readingMaterial.content}
            </pre>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {readingMaterial.offlineApproved && (
                <button
                  type="button"
                  onClick={() => store.toggleOfflineMaterial(readingMaterial)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-slate-300 rounded-md"
                >
                  <Download className="w-3.5 h-3.5" />
                  {offlineCache[readingMaterial.id] ? 'Remove Offline Copy' : 'Save for Offline Reading'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  store.toggleLessonComplete(readingMaterial.id);
                  setReadingMaterial(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md"
              >
                {myCompletions.includes(readingMaterial.id) ? 'Mark Incomplete' : 'Complete Lesson'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Assignment Submit Modal */}
      <Modal open={!!submitModal} onClose={() => setSubmitModal(null)} title="Submit Assignment">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!submitModal) return;
            store.submitAssignment(submitModal, subText, subFile || undefined);
            setSubmitModal(null);
            setSubText('');
            setSubFile('');
          }}
          className="space-y-3 text-xs"
        >
          <textarea required rows={4} placeholder="Write your solution summary or response..." value={subText} onChange={(e) => setSubText(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          <input placeholder="Attachment filename (optional, e.g. Solution.pdf)" value={subFile} onChange={(e) => setSubFile(e.target.value)} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          <button type="submit" className="w-full py-2.5 font-semibold text-white bg-[#0B1F3A] rounded-md">Submit Work</button>
        </form>
      </Modal>
    </DashboardShell>
  );
};
