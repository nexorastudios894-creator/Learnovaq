import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CheckSquare,
  ClipboardCheck,
  FileEdit,
  LayoutDashboard,
  MessageSquare,
  Plus,
  Send,
  Users,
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
import { LearnovaqStore } from '../../store/useLearnovaqStore';
import { AttendanceStatus, ExamQuestion, MaterialType } from '../../types/learnovaq';
import { computeGrade, formatShortDate, uid } from '../../utils/helpers';

export const TeacherPortal: React.FC<{ store: LearnovaqStore }> = ({ store }) => {
  const [tab, setTab] = useState('dashboard');
  const { currentUser, currentSchool, db } = store;

  const sid = currentSchool?.id || '';
  const assignedClassIds = currentUser?.assignedClassIds || [];
  const assignedSubjectIds = currentUser?.assignedSubjectIds || [];

  // RBAC-scoped to teacher's assigned classes & subjects
  const myClasses = useMemo(
    () => db.classes.filter((c) => c.schoolId === sid && assignedClassIds.includes(c.id)),
    [assignedClassIds, db.classes, sid]
  );
  const mySubjects = useMemo(
    () => db.subjects.filter((s) => s.schoolId === sid && assignedSubjectIds.includes(s.id)),
    [assignedSubjectIds, db.subjects, sid]
  );
  const myStudents = useMemo(
    () => db.users.filter((u) => u.schoolId === sid && u.role === 'student' && assignedClassIds.includes(u.classId || '')),
    [assignedClassIds, db.users, sid]
  );
  const myMaterials = useMemo(
    () => db.materials.filter((m) => m.schoolId === sid && (assignedSubjectIds.includes(m.subjectId) || m.teacherId === currentUser?.id)),
    [assignedSubjectIds, currentUser?.id, db.materials, sid]
  );
  const myAssignments = useMemo(
    () => db.assignments.filter((a) => a.schoolId === sid && assignedSubjectIds.includes(a.subjectId)),
    [assignedSubjectIds, db.assignments, sid]
  );
  const myExams = useMemo(
    () => db.examinations.filter((e) => e.schoolId === sid && assignedSubjectIds.includes(e.subjectId)),
    [assignedSubjectIds, db.examinations, sid]
  );
  const parents = useMemo(() => db.users.filter((u) => u.schoolId === sid && u.role === 'parent'), [db.users, sid]);

  // Forms state
  const [matModal, setMatModal] = useState(false);
  const [newMat, setNewMat] = useState({
    classId: myClasses[0]?.id || '',
    subjectId: mySubjects[0]?.id || '',
    topic: '',
    lessonNumber: 1,
    title: '',
    type: 'pdf' as MaterialType,
    durationMinutes: 30,
    summary: '',
    content: '',
    attachmentName: '',
    offlineApproved: true,
  });

  const [asgModal, setAsgModal] = useState(false);
  const [newAsg, setNewAsg] = useState({
    classId: myClasses[0]?.id || '',
    subjectId: mySubjects[0]?.id || '',
    title: '',
    instructions: '',
    dueDate: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
    maxScore: 20,
  });

  const [gradingSub, setGradingSub] = useState<{ id: string; max: number; score: number; feedback: string } | null>(null);

  // Attendance
  const [attClassId, setAttClassId] = useState(myClasses[0]?.id || '');
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attMap, setAttMap] = useState<Record<string, AttendanceStatus>>({});
  const [attSavedMsg, setAttSavedMsg] = useState(false);

  // Exam Creator
  const [examModal, setExamModal] = useState(false);
  const [newExam, setNewExam] = useState({
    classId: myClasses[0]?.id || '',
    subjectId: mySubjects[0]?.id || '',
    title: '',
    instructions: 'Answer all questions clearly. Answers save automatically.',
    durationMinutes: 20,
    scheduledDate: new Date().toISOString().slice(0, 10),
    status: 'published' as 'draft' | 'published',
  });
  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>([
    {
      id: uid('q'),
      type: 'objective',
      prompt: '',
      options: ['', '', '', ''],
      correctOptionIndex: 0,
      marks: 5,
    },
  ]);

  // Theory Marking
  const [theoryDrafts, setTheoryDrafts] = useState<Record<string, number>>({});

  // Score Entry
  const [scoreClassId, setScoreClassId] = useState(myClasses[0]?.id || '');
  const [scoreSubjectId, setScoreSubjectId] = useState(mySubjects[0]?.id || '');
  const [scoreSavedToast, setScoreSavedToast] = useState(false);

  // Messages
  const [msgStudentId, setMsgStudentId] = useState(myStudents[0]?.id || '');
  const [msgText, setMsgText] = useState('');

  const ungradedTheoryCount = db.examAttempts.filter(
    (a) => a.schoolId === sid && myExams.some((e) => e.id === a.examId) && !a.theoryGraded && a.theoryMax > 0
  ).length;

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'classes', label: 'My Classes & Subjects', icon: Users },
    { id: 'materials', label: 'Lessons & Materials', icon: BookOpen },
    { id: 'assignments', label: 'Assignments', icon: FileEdit },
    { id: 'attendance', label: 'Attendance', icon: CheckSquare },
    { id: 'exams', label: 'Examinations', icon: ClipboardCheck, badge: ungradedTheoryCount },
    { id: 'scores', label: 'Score Entry', icon: BarChart3 },
    { id: 'messages', label: 'Parent Messages', icon: MessageSquare },
  ];

  const classPerfData = useMemo(() => {
    return myStudents.map((stu) => {
      const stuScores = db.scores.filter((s) => s.studentId === stu.id && assignedSubjectIds.includes(s.subjectId));
      const avg = stuScores.length ? Math.round(stuScores.reduce((a, b) => a + b.total, 0) / stuScores.length) : 0;
      return { name: stu.fullName.split(' ')[0], avg };
    });
  }, [assignedSubjectIds, db.scores, myStudents]);

  if (!currentUser || !currentSchool) return null;

  const attStudents = myStudents.filter((s) => s.classId === (attClassId || myClasses[0]?.id));
  const scoreStudents = myStudents.filter((s) => s.classId === (scoreClassId || myClasses[0]?.id));

  return (
    <DashboardShell
      user={currentUser}
      school={currentSchool}
      roleLabel="Teacher Portal"
      navItems={navItems}
      activeTab={tab}
      onSelectTab={setTab}
      onLogout={store.logout}
      isOnline={store.isOnline}
      simulatedOffline={store.simulatedOffline}
      onToggleSimulatedOffline={() => store.setSimulatedOffline((v) => !v)}
      pendingSyncCount={store.syncQueue.filter((q) => q.status === 'pending').length}
      onSyncNow={store.syncNow}
    >
      {tab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Assigned Classes</p>
              <p className="font-mono text-2xl font-bold text-[#0B1F3A] mt-1 tabular-nums">{myClasses.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Assigned Subjects</p>
              <p className="font-mono text-2xl font-bold text-[#0B1F3A] mt-1 tabular-nums">{mySubjects.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Published Lessons</p>
              <p className="font-mono text-2xl font-bold text-[#0B1F3A] mt-1 tabular-nums">{myMaterials.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Theory Scripts to Grade</p>
              <p className="font-mono text-2xl font-bold text-[#9A7819] mt-1 tabular-nums">{ungradedTheoryCount}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5">
              <h2 className="font-display text-sm font-bold text-[#0B1F3A]">Student Performance (My Subjects)</h2>
              <div className="h-64 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={classPerfData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
                    <Tooltip />
                    <Bar dataKey="avg" name="Average" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <h2 className="font-display text-sm font-bold text-[#0B1F3A]">Quick Actions</h2>
              <button type="button" onClick={() => setMatModal(true)} className="w-full py-2.5 px-4 text-left text-xs font-semibold text-[#0B1F3A] border border-slate-300 rounded-md hover:bg-slate-50">
                Upload Lesson / Revision Material
              </button>
              <button type="button" onClick={() => setTab('attendance')} className="w-full py-2.5 px-4 text-left text-xs font-semibold text-[#0B1F3A] border border-slate-300 rounded-md hover:bg-slate-50">
                Record Today’s Attendance
              </button>
              <button type="button" onClick={() => setTab('scores')} className="w-full py-2.5 px-4 text-left text-xs font-semibold text-[#0B1F3A] border border-slate-300 rounded-md hover:bg-slate-50">
                Enter CA &amp; Examination Scores
              </button>
              <button type="button" onClick={() => setExamModal(true)} className="w-full py-2.5 px-4 text-left text-xs font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#122B4E]">
                Create CBT Examination
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'classes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {myClasses.map((cls) => (
            <div key={cls.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
              <h3 className="font-display text-base font-bold text-[#0B1F3A]">{cls.name} {cls.arm}</h3>
              <p className="text-xs text-slate-500">
                {myStudents.filter((s) => s.classId === cls.id).length} students · Level: {cls.level.toUpperCase()}
              </p>
              <p className="text-xs text-slate-700 pt-2">
                My Subjects: {mySubjects.filter((s) => cls.subjectIds.includes(s.id)).map((s) => s.name).join(', ') || 'None'}
              </p>
            </div>
          ))}
        </div>
      )}

      {tab === 'materials' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-xs text-slate-600">Approve study notes for offline caching so students can study without data.</p>
            <button type="button" onClick={() => setMatModal(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md">
              <Plus className="w-3.5 h-3.5" />
              Upload Material
            </button>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {myMaterials.map((m) => (
              <div key={m.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs">
                <div>
                  <p className="text-sm font-bold text-[#0B1F3A]">{m.title}</p>
                  <p className="text-slate-500 mt-0.5">
                    {mySubjects.find((s) => s.id === m.subjectId)?.name} · {m.topic} · Lesson {m.lessonNumber} · {m.type.toUpperCase()} · {m.durationMinutes} min
                  </p>
                  <p className="text-slate-600 mt-1.5">{m.summary}</p>
                </div>
                <span className="shrink-0 font-medium text-emerald-700">{m.offlineApproved ? 'Offline Ready' : 'Online Only'}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'assignments' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button type="button" onClick={() => setAsgModal(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md">
              <Plus className="w-3.5 h-3.5" />
              Create Assignment
            </button>
          </div>
          {myAssignments.map((asg) => {
            const subs = db.submissions.filter((s) => s.assignmentId === asg.id);
            return (
              <div key={asg.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0B1F3A]">{asg.title}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {mySubjects.find((s) => s.id === asg.subjectId)?.name} · Due {asg.dueDate} · Max {asg.maxScore} marks
                    </p>
                  </div>
                  <span className="text-xs font-mono text-slate-600">{subs.length} submission(s)</span>
                </div>
                <p className="text-xs text-slate-700">{asg.instructions}</p>
                {subs.length > 0 && (
                  <div className="pt-3 border-t border-slate-200 divide-y divide-slate-200">
                    {subs.map((sub) => {
                      const stu = myStudents.find((s) => s.id === sub.studentId);
                      return (
                        <div key={sub.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                          <div>
                            <p className="font-semibold text-[#0B1F3A]">{stu?.fullName || 'Student'}</p>
                            <p className="text-slate-600">{sub.responseText}</p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            {sub.status === 'graded' ? (
                              <span className="font-mono font-bold text-emerald-700 tabular-nums">{sub.score}/{asg.maxScore}</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setGradingSub({ id: sub.id, max: asg.maxScore, score: asg.maxScore - 2, feedback: '' })}
                                className="px-3 py-1 text-xs font-semibold text-white bg-[#0B1F3A] rounded"
                              >
                                Grade
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === 'attendance' && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <select value={attClassId || myClasses[0]?.id} onChange={(e) => setAttClassId(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-md bg-white">
              {myClasses.map((c) => <option key={c.id} value={c.id}>{c.name} {c.arm}</option>)}
            </select>
            <input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-md" />
            <button
              type="button"
              onClick={() => {
                const entries = attStudents.map((s) => ({
                  studentId: s.id,
                  status: attMap[s.id] || 'present',
                }));
                store.saveAttendanceBatch(attClassId || myClasses[0]?.id || '', attDate, entries);
                setAttSavedMsg(true);
                window.setTimeout(() => setAttSavedMsg(false), 3000);
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md"
            >
              Save Register
            </button>
            {attSavedMsg && <span className="text-xs font-medium text-emerald-700">Saved &amp; parent alerts dispatched for absences/lateness.</span>}
          </div>
          <div className="divide-y divide-slate-200">
            {attStudents.map((stu) => {
              const current = attMap[stu.id] || 'present';
              return (
                <div key={stu.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[#0B1F3A]">{stu.fullName}</p>
                    <p className="text-slate-500 font-mono">{stu.admissionNumber}</p>
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                    {(['present', 'late', 'absent', 'excused'] as AttendanceStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setAttMap((m) => ({ ...m, [stu.id]: st }))}
                        className={`px-3 py-1 rounded text-xs font-medium capitalize transition-colors ${
                          current === st ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'exams' && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button type="button" onClick={() => setExamModal(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md">
              <Plus className="w-3.5 h-3.5" />
              Create CBT Exam
            </button>
          </div>
          <div className="space-y-4">
            {myExams.map((ex) => {
              const attempts = db.examAttempts.filter((a) => a.examId === ex.id);
              const theoryQs = ex.questions.filter((q) => q.type === 'theory');
              return (
                <div key={ex.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#0B1F3A]">{ex.title}</h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {ex.durationMinutes} min · {ex.questions.length} questions · Status: <strong className="capitalize">{ex.status}</strong>
                      </p>
                    </div>
                  </div>
                  {attempts.length > 0 && (
                    <div className="pt-3 border-t border-slate-200 space-y-3">
                      <p className="text-xs font-semibold text-[#0B1F3A]">Submitted Attempts &amp; Theory Marking</p>
                      {attempts.map((att) => {
                        const stu = myStudents.find((s) => s.id === att.studentId);
                        return (
                          <div key={att.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-md space-y-2 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-semibold text-[#0B1F3A]">
                                {stu?.fullName || 'Student'} · Objective: <span className="font-mono">{att.objectiveScore}/{att.objectiveMax}</span> · Total: <span className="font-mono">{att.totalScore}/{att.totalMax}</span>
                              </p>
                              <span className={att.theoryGraded ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                                {att.theoryGraded ? 'Graded' : 'Theory Pending'}
                              </span>
                            </div>
                            {theoryQs.map((q) => (
                              <div key={q.id} className="pt-2 border-t border-slate-200 space-y-1.5">
                                <p className="font-medium text-slate-700">Q: {q.prompt} ({q.marks} marks)</p>
                                <p className="text-slate-600 bg-white p-2 border border-slate-200 rounded">{String(att.answers[q.id] || 'No response submitted.')}</p>
                                {!att.theoryGraded && (
                                  <div className="flex items-center gap-2">
                                    <label className="text-slate-600">Award marks (0–{q.marks}):</label>
                                    <input
                                      type="number"
                                      min={0}
                                      max={q.marks}
                                      value={theoryDrafts[`${att.id}_${q.id}`] ?? att.theoryScores[q.id] ?? 0}
                                      onChange={(e) => setTheoryDrafts((d) => ({ ...d, [`${att.id}_${q.id}`]: Number(e.target.value) }))}
                                      className="w-20 px-2 py-1 border border-slate-300 rounded font-mono"
                                    />
                                  </div>
                                )}
                              </div>
                            ))}
                            {!att.theoryGraded && theoryQs.length > 0 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const payload: Record<string, number> = {};
                                  theoryQs.forEach((q) => {
                                    payload[q.id] = Math.min(q.marks, Math.max(0, theoryDrafts[`${att.id}_${q.id}`] ?? 0));
                                  });
                                  store.gradeTheoryAttempt(att.id, payload);
                                }}
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-[#0B1F3A] rounded"
                              >
                                Finalize Theory Score
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'scores' && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select value={scoreClassId || myClasses[0]?.id} onChange={(e) => setScoreClassId(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-md bg-white">
                {myClasses.map((c) => <option key={c.id} value={c.id}>{c.name} {c.arm}</option>)}
              </select>
              <select value={scoreSubjectId || mySubjects[0]?.id} onChange={(e) => setScoreSubjectId(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-md bg-white">
                {mySubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            {scoreSavedToast && <span className="text-xs font-medium text-emerald-700">Score updated &amp; queued for Principal approval.</span>}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                  <th className="py-3 px-3 font-semibold">Student</th>
                  <th className="py-3 px-3 font-semibold text-right">CA1 (20)</th>
                  <th className="py-3 px-3 font-semibold text-right">CA2 (20)</th>
                  <th className="py-3 px-3 font-semibold text-right">Exam (60)</th>
                  <th className="py-3 px-3 font-semibold text-right">Total</th>
                  <th className="py-3 px-3 font-semibold text-center">Grade</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {scoreStudents.map((stu) => {
                  const subId = scoreSubjectId || mySubjects[0]?.id || '';
                  const clsId = scoreClassId || myClasses[0]?.id || '';
                  const existing = db.scores.find(
                    (s) => s.studentId === stu.id && s.subjectId === subId && s.termId === currentSchool.activeTermId
                  );
                  const ca1 = existing?.ca1 ?? 0;
                  const ca2 = existing?.ca2 ?? 0;
                  const exam = existing?.exam ?? 0;
                  const total = ca1 + ca2 + exam;
                  const { grade } = computeGrade(total, currentSchool.gradingScale);
                  const updateField = (patch: Partial<{ ca1: number; ca2: number; exam: number }>) => {
                    store.upsertScoreEntry({
                      classId: clsId,
                      subjectId: subId,
                      studentId: stu.id,
                      ca1: patch.ca1 ?? ca1,
                      ca2: patch.ca2 ?? ca2,
                      exam: patch.exam ?? exam,
                      submitForApproval: true,
                    });
                    setScoreSavedToast(true);
                    window.setTimeout(() => setScoreSavedToast(false), 2000);
                  };
                  return (
                    <tr key={stu.id}>
                      <td className="py-2.5 px-3 font-semibold text-[#0B1F3A]">{stu.fullName}</td>
                      <td className="py-2.5 px-3 text-right">
                        <input type="number" min={0} max={20} value={ca1} onChange={(e) => updateField({ ca1: Number(e.target.value) })} className="w-16 px-2 py-1 text-right font-mono border border-slate-300 rounded" />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <input type="number" min={0} max={20} value={ca2} onChange={(e) => updateField({ ca2: Number(e.target.value) })} className="w-16 px-2 py-1 text-right font-mono border border-slate-300 rounded" />
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <input type="number" min={0} max={60} value={exam} onChange={(e) => updateField({ exam: Number(e.target.value) })} className="w-16 px-2 py-1 text-right font-mono border border-slate-300 rounded" />
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-[#0B1F3A] tabular-nums">{total}</td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-[#9A7819]">{grade}</td>
                      <td className="py-2.5 px-3 capitalize text-slate-600">{(existing?.status || 'draft').replace('_', ' ')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'messages' && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-medium text-slate-600">Student Thread:</label>
            <select value={msgStudentId || myStudents[0]?.id} onChange={(e) => setMsgStudentId(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-md bg-white">
              {myStudents.map((s) => <option key={s.id} value={s.id}>{s.fullName}</option>)}
            </select>
          </div>
          <div className="space-y-3 max-h-80 overflow-y-auto p-3 bg-slate-50 rounded-md border border-slate-200">
            {db.messages.filter((m) => m.studentId === (msgStudentId || myStudents[0]?.id)).map((m) => (
              <div key={m.id} className={`p-3 rounded-md text-xs ${m.senderId === currentUser.id ? 'bg-[#0B1F3A] text-white ml-8' : 'bg-white border border-slate-200 mr-8'}`}>
                <p className="font-semibold opacity-80">{m.senderName} · {formatShortDate(m.createdAt)}</p>
                <p className="mt-1">{m.body}</p>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const stuId = msgStudentId || myStudents[0]?.id;
              const parent = parents.find((p) => p.linkedStudentIds?.includes(stuId));
              store.sendMessage(stuId, parent?.id || '', msgText);
              setMsgText('');
            }}
            className="flex gap-2"
          >
            <input value={msgText} onChange={(e) => setMsgText(e.target.value)} placeholder="Write an academic update to the guardian..." className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-md" />
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md">
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </div>
      )}

      {/* Upload Material Modal */}
      <Modal open={matModal} onClose={() => setMatModal(false)} title="Upload Digital Classroom Material" maxWidth="max-w-xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            store.addLearningMaterial({ ...newMat, classId: newMat.classId || myClasses[0]?.id || '', subjectId: newMat.subjectId || mySubjects[0]?.id || '' });
            setMatModal(false);
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <select value={newMat.classId || myClasses[0]?.id} onChange={(e) => setNewMat((m) => ({ ...m, classId: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded bg-white">
              {myClasses.map((c) => <option key={c.id} value={c.id}>{c.name} {c.arm}</option>)}
            </select>
            <select value={newMat.subjectId || mySubjects[0]?.id} onChange={(e) => setNewMat((m) => ({ ...m, subjectId: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded bg-white">
              {mySubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <input required placeholder="Topic (e.g. Calculus)" value={newMat.topic} onChange={(e) => setNewMat((m) => ({ ...m, topic: e.target.value }))} className="col-span-2 px-3 py-2 border border-slate-300 rounded" />
            <input type="number" min={1} placeholder="Lesson #" value={newMat.lessonNumber} onChange={(e) => setNewMat((m) => ({ ...m, lessonNumber: Number(e.target.value) }))} className="px-3 py-2 border border-slate-300 rounded" />
          </div>
          <input required placeholder="Lesson Title" value={newMat.title} onChange={(e) => setNewMat((m) => ({ ...m, title: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded" />
          <div className="grid grid-cols-2 gap-3">
            <select value={newMat.type} onChange={(e) => setNewMat((m) => ({ ...m, type: e.target.value as MaterialType }))} className="px-3 py-2 border border-slate-300 rounded bg-white">
              <option value="pdf">PDF Note</option>
              <option value="doc">Word Document</option>
              <option value="slides">Presentation Slides</option>
              <option value="video">Educational Video</option>
              <option value="audio">Audio Lesson</option>
              <option value="revision">Revision Sheet</option>
            </select>
            <input type="number" min={5} value={newMat.durationMinutes} onChange={(e) => setNewMat((m) => ({ ...m, durationMinutes: Number(e.target.value) }))} className="px-3 py-2 border border-slate-300 rounded" placeholder="Minutes" />
          </div>
          <input placeholder="Summary" value={newMat.summary} onChange={(e) => setNewMat((m) => ({ ...m, summary: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded" />
          <textarea required rows={4} placeholder="Full readable lesson notes (cached locally when students save for offline learning)" value={newMat.content} onChange={(e) => setNewMat((m) => ({ ...m, content: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded" />
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={newMat.offlineApproved} onChange={(e) => setNewMat((m) => ({ ...m, offlineApproved: e.target.checked }))} />
            Approve for offline student download
          </label>
          <button type="submit" className="w-full py-2.5 font-semibold text-white bg-[#0B1F3A] rounded-md">Publish Material</button>
        </form>
      </Modal>

      {/* Assignment Modal */}
      <Modal open={asgModal} onClose={() => setAsgModal(false)} title="Create Assignment">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            store.createAssignment({ ...newAsg, classId: newAsg.classId || myClasses[0]?.id || '', subjectId: newAsg.subjectId || mySubjects[0]?.id || '' });
            setAsgModal(false);
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <select value={newAsg.classId || myClasses[0]?.id} onChange={(e) => setNewAsg((a) => ({ ...a, classId: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded bg-white">
              {myClasses.map((c) => <option key={c.id} value={c.id}>{c.name} {c.arm}</option>)}
            </select>
            <select value={newAsg.subjectId || mySubjects[0]?.id} onChange={(e) => setNewAsg((a) => ({ ...a, subjectId: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded bg-white">
              {mySubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <input required placeholder="Assignment Title" value={newAsg.title} onChange={(e) => setNewAsg((a) => ({ ...a, title: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded" />
          <textarea required rows={3} placeholder="Instructions" value={newAsg.instructions} onChange={(e) => setNewAsg((a) => ({ ...a, instructions: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded" />
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={newAsg.dueDate} onChange={(e) => setNewAsg((a) => ({ ...a, dueDate: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded" />
            <input type="number" min={5} value={newAsg.maxScore} onChange={(e) => setNewAsg((a) => ({ ...a, maxScore: Number(e.target.value) }))} className="px-3 py-2 border border-slate-300 rounded" />
          </div>
          <button type="submit" className="w-full py-2.5 font-semibold text-white bg-[#0B1F3A] rounded-md">Publish Assignment</button>
        </form>
      </Modal>

      {/* Grade Submission Modal */}
      <Modal open={!!gradingSub} onClose={() => setGradingSub(null)} title="Grade Student Submission">
        {gradingSub && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              store.gradeSubmission(gradingSub.id, gradingSub.score, gradingSub.feedback);
              setGradingSub(null);
            }}
            className="space-y-3 text-xs"
          >
            <input type="number" min={0} max={gradingSub.max} value={gradingSub.score} onChange={(e) => setGradingSub((g) => g ? { ...g, score: Number(e.target.value) } : null)} className="w-full px-3 py-2 border border-slate-300 rounded font-mono" />
            <textarea rows={3} placeholder="Teacher feedback" value={gradingSub.feedback} onChange={(e) => setGradingSub((g) => g ? { ...g, feedback: e.target.value } : null)} className="w-full px-3 py-2 border border-slate-300 rounded" />
            <button type="submit" className="w-full py-2.5 font-semibold text-white bg-[#0B1F3A] rounded-md">Save Grade</button>
          </form>
        )}
      </Modal>

      {/* Create CBT Exam Modal */}
      <Modal open={examModal} onClose={() => setExamModal(false)} title="Create CBT Examination" maxWidth="max-w-2xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            store.createExamination({
              ...newExam,
              classId: newExam.classId || myClasses[0]?.id || '',
              subjectId: newExam.subjectId || mySubjects[0]?.id || '',
              questions: examQuestions.filter((q) => q.prompt.trim()),
            });
            setExamModal(false);
          }}
          className="space-y-4 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <select value={newExam.classId || myClasses[0]?.id} onChange={(e) => setNewExam((x) => ({ ...x, classId: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded bg-white">
              {myClasses.map((c) => <option key={c.id} value={c.id}>{c.name} {c.arm}</option>)}
            </select>
            <select value={newExam.subjectId || mySubjects[0]?.id} onChange={(e) => setNewExam((x) => ({ ...x, subjectId: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded bg-white">
              {mySubjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <input required placeholder="Examination Title" value={newExam.title} onChange={(e) => setNewExam((x) => ({ ...x, title: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded" />
          <div className="grid grid-cols-3 gap-3">
            <input type="number" min={5} value={newExam.durationMinutes} onChange={(e) => setNewExam((x) => ({ ...x, durationMinutes: Number(e.target.value) }))} placeholder="Minutes" className="px-3 py-2 border border-slate-300 rounded" />
            <input type="date" value={newExam.scheduledDate} onChange={(e) => setNewExam((x) => ({ ...x, scheduledDate: e.target.value }))} className="px-3 py-2 border border-slate-300 rounded" />
            <select value={newExam.status} onChange={(e) => setNewExam((x) => ({ ...x, status: e.target.value as 'draft' | 'published' }))} className="px-3 py-2 border border-slate-300 rounded bg-white">
              <option value="published">Publish Immediately</option>
              <option value="draft">Save as Draft</option>
            </select>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-200">
            <p className="font-semibold text-[#0B1F3A]">Questions</p>
            {examQuestions.map((q, idx) => (
              <div key={q.id} className="p-3 bg-slate-50 border border-slate-200 rounded space-y-2">
                <div className="flex justify-between gap-2">
                  <select
                    value={q.type}
                    onChange={(e) =>
                      setExamQuestions((list) =>
                        list.map((x, i) => (i === idx ? { ...x, type: e.target.value as 'objective' | 'theory' } : x))
                      )
                    }
                    className="px-2 py-1 border border-slate-300 rounded bg-white"
                  >
                    <option value="objective">Objective (Auto-graded)</option>
                    <option value="theory">Theory (Teacher-graded)</option>
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={q.marks}
                    onChange={(e) => setExamQuestions((list) => list.map((x, i) => (i === idx ? { ...x, marks: Number(e.target.value) } : x)))}
                    className="w-20 px-2 py-1 border border-slate-300 rounded font-mono"
                  />
                </div>
                <input
                  required
                  placeholder={`Question ${idx + 1} prompt`}
                  value={q.prompt}
                  onChange={(e) => setExamQuestions((list) => list.map((x, i) => (i === idx ? { ...x, prompt: e.target.value } : x)))}
                  className="w-full px-3 py-2 border border-slate-300 rounded bg-white"
                />
                {q.type === 'objective' && (
                  <div className="grid grid-cols-2 gap-2">
                    {(q.options || ['', '', '', '']).map((opt, oIdx) => (
                      <div key={oIdx} className="flex items-center gap-1.5">
                        <input
                          type="radio"
                          name={`correct_${q.id}`}
                          checked={q.correctOptionIndex === oIdx}
                          onChange={() => setExamQuestions((list) => list.map((x, i) => (i === idx ? { ...x, correctOptionIndex: oIdx } : x)))}
                        />
                        <input
                          required
                          placeholder={`Option ${String.fromCharCode(65 + oIdx)}`}
                          value={opt}
                          onChange={(e) =>
                            setExamQuestions((list) =>
                              list.map((x, i) => {
                                if (i !== idx) return x;
                                const nextOpts = [...(x.options || ['', '', '', ''])];
                                nextOpts[oIdx] = e.target.value;
                                return { ...x, options: nextOpts };
                              })
                            )
                          }
                          className="flex-1 px-2 py-1 border border-slate-300 rounded bg-white"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setExamQuestions((list) => [
                  ...list,
                  { id: uid('q'), type: 'objective', prompt: '', options: ['', '', '', ''], correctOptionIndex: 0, marks: 5 },
                ])
              }
              className="text-[#0B1F3A] font-semibold underline"
            >
              + Add Another Question
            </button>
          </div>
          <button type="submit" className="w-full py-2.5 font-semibold text-white bg-[#0B1F3A] rounded-md">Save Examination</button>
        </form>
      </Modal>
    </DashboardShell>
  );
};
