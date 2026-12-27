import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckSquare,
  ClipboardCheck,
  Download,
  FileBarChart2,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Megaphone,
  Plus,
  Printer,
  Search,
  Settings,
  Upload,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DashboardShell, NavItem } from '../common/DashboardShell';
import { Modal } from '../common/Modal';
import { ReportCardView } from '../common/ReportCardView';
import { LearnovaqStore } from '../../store/useLearnovaqStore';
import { AttendanceStatus, Subject, User } from '../../types/learnovaq';
import { downloadCsvFile, downloadJsonFile, formatShortDate, parseCsvLine } from '../../utils/helpers';

export const SchoolAdminPortal: React.FC<{ store: LearnovaqStore }> = ({ store }) => {
  const [tab, setTab] = useState('dashboard');
  const { currentUser, currentSchool, db } = store;

  // All data strictly isolated to currentSchool.id
  const sid = currentSchool?.id || '';
  const students = useMemo(() => db.users.filter((u) => u.schoolId === sid && u.role === 'student'), [db.users, sid]);
  const teachers = useMemo(() => db.users.filter((u) => u.schoolId === sid && u.role === 'teacher'), [db.users, sid]);
  const parents = useMemo(() => db.users.filter((u) => u.schoolId === sid && u.role === 'parent'), [db.users, sid]);
  const classes = useMemo(() => db.classes.filter((c) => c.schoolId === sid), [db.classes, sid]);
  const subjects = useMemo(() => db.subjects.filter((s) => s.schoolId === sid), [db.subjects, sid]);
  const sessions = useMemo(() => db.sessions.filter((s) => s.schoolId === sid), [db.sessions, sid]);
  const terms = useMemo(() => db.terms.filter((t) => t.schoolId === sid), [db.terms, sid]);
  const scores = useMemo(() => db.scores.filter((s) => s.schoolId === sid), [db.scores, sid]);
  const attendance = useMemo(() => db.attendance.filter((a) => a.schoolId === sid), [db.attendance, sid]);
  const exams = useMemo(() => db.examinations.filter((e) => e.schoolId === sid), [db.examinations, sid]);
  const materials = useMemo(() => db.materials.filter((m) => m.schoolId === sid), [db.materials, sid]);
  const announcements = useMemo(() => db.announcements.filter((a) => a.schoolId === sid), [db.announcements, sid]);
  const timetable = useMemo(() => db.timetable.filter((t) => t.schoolId === sid), [db.timetable, sid]);
  const reportCards = useMemo(() => db.reportCards.filter((r) => r.schoolId === sid), [db.reportCards, sid]);
  const auditLogs = useMemo(() => db.auditLogs.filter((l) => l.schoolId === sid), [db.auditLogs, sid]);

  const activeSession = sessions.find((s) => s.isActive);
  const activeTerm = terms.find((t) => t.isActive);

  // Local UI state
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('all');
  const [studentModal, setStudentModal] = useState(false);
  const [bulkModal, setBulkModal] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [bulkResult, setBulkResult] = useState<string | null>(null);
  const [selectedProfile, setSelectedProfile] = useState<User | null>(null);
  const [reportStudentId, setReportStudentId] = useState<string>('');
  const [approvalModal, setApprovalModal] = useState<{ studentId: string; classId: string; name: string } | null>(null);
  const [approvalRemarks, setApprovalRemarks] = useState({ classTeacher: '', principal: '' });
  const [teacherModal, setTeacherModal] = useState(false);
  const [parentModal, setParentModal] = useState(false);
  const [formError, setFormError] = useState('');

  const [newStudent, setNewStudent] = useState({
    fullName: '',
    email: '',
    admissionNumber: '',
    classId: classes[0]?.id || '',
    dateOfBirth: '',
    guardianName: '',
    guardianPhone: '',
  });
  const [newTeacher, setNewTeacher] = useState({ fullName: '', email: '', phone: '', staffId: '' });
  const [newParent, setNewParent] = useState({ fullName: '', email: '', phone: '', linkedStudentIds: [] as string[] });
  const [newClass, setNewClass] = useState({ name: '', arm: 'A', level: 'sss' as 'primary' | 'jss' | 'sss', classTeacherId: '' });
  const [newSubject, setNewSubject] = useState({ code: '', name: '', department: 'Science' as Subject['department'] });
  const [newAnn, setNewAnn] = useState<{
    title: string;
    body: string;
    audience: 'all' | 'parents' | 'teachers' | 'students' | 'class';
    targetClassId: string;
    emailSent: boolean;
  }>({ title: '', body: '', audience: 'parents', targetClassId: '', emailSent: true });
  const [newSlot, setNewSlot] = useState({
    classId: classes[0]?.id || '',
    day: 'Monday' as 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday',
    startTime: '08:00',
    endTime: '08:45',
    subjectId: subjects[0]?.id || '',
    teacherId: teachers[0]?.id || '',
    room: 'Room 101',
  });
  const [newSessionName, setNewSessionName] = useState('');
  const [newTermName, setNewTermName] = useState('');

  const pendingApprovalsCount = useMemo(() => {
    const stuIds = new Set(scores.filter((s) => s.status === 'pending_approval').map((s) => s.studentId));
    return stuIds.size;
  }, [scores]);

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'students', label: 'Students', icon: GraduationCap },
    { id: 'teachers', label: 'Teachers', icon: UserCheck },
    { id: 'parents', label: 'Parents', icon: Users },
    { id: 'classes', label: 'Classes & Subjects', icon: Layers },
    { id: 'timetable', label: 'Timetable', icon: Calendar },
    { id: 'attendance', label: 'Attendance', icon: CheckSquare },
    { id: 'exams', label: 'Examinations', icon: ClipboardCheck },
    { id: 'results', label: 'Results & Approval', icon: FileBarChart2, badge: pendingApprovalsCount },
    { id: 'reports', label: 'Report Cards', icon: Printer },
    { id: 'classroom', label: 'Digital Classroom', icon: BookOpen },
    { id: 'announcements', label: 'Announcements', icon: Megaphone },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // Analytics derived
  const subjectPerfData = useMemo(() => {
    return subjects.map((sub) => {
      const subScores = scores.filter((s) => s.subjectId === sub.id);
      const avg = subScores.length ? Math.round(subScores.reduce((a, b) => a + b.total, 0) / subScores.length) : 0;
      return { name: sub.code, fullName: sub.name, average: avg };
    }).filter((d) => d.average > 0);
  }, [scores, subjects]);

  const attendanceBreakdown = useMemo(() => {
    const counts: Record<AttendanceStatus, number> = { present: 0, late: 0, absent: 0, excused: 0 };
    attendance.forEach((a) => {
      counts[a.status] += 1;
    });
    return [
      { name: 'Present', value: counts.present, color: '#0F766E' },
      { name: 'Late', value: counts.late, color: '#C59B27' },
      { name: 'Absent', value: counts.absent, color: '#B91C1C' },
      { name: 'Excused', value: counts.excused, color: '#64748B' },
    ].filter((d) => d.value > 0);
  }, [attendance]);

  const supportStudents = useMemo(() => {
    return students
      .map((stu) => {
        const stuScores = scores.filter((s) => s.studentId === stu.id);
        if (stuScores.length === 0) return null;
        const avg = stuScores.reduce((a, b) => a + b.total, 0) / stuScores.length;
        return { student: stu, avg };
      })
      .filter((x): x is { student: User; avg: number } => x !== null && x.avg < 55);
  }, [scores, students]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchSearch =
        s.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (s.admissionNumber || '').toLowerCase().includes(searchTerm.toLowerCase());
      const matchClass = classFilter === 'all' || s.classId === classFilter;
      return matchSearch && matchClass;
    });
  }, [classFilter, searchTerm, students]);

  const handleAddStudent = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const res = store.addUserToSchool({
      role: 'student',
      ...newStudent,
      classId: newStudent.classId || classes[0]?.id,
    });
    if (!res.ok) {
      setFormError(res.error || 'Could not add student.');
      return;
    }
    setStudentModal(false);
    setNewStudent({ fullName: '', email: '', admissionNumber: '', classId: classes[0]?.id || '', dateOfBirth: '', guardianName: '', guardianPhone: '' });
  };

  const handleCsvBulkImport = () => {
    const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return;
    const startIdx = lines[0].toLowerCase().includes('name') ? 1 : 0;
    const parsed = lines.slice(startIdx).map((line) => {
      const [fullName, email, admissionNumber, className, guardianName, guardianPhone] = parseCsvLine(line);
      const matchedCls = classes.find((c) => `${c.name} ${c.arm}`.toLowerCase() === (className || '').toLowerCase()) || classes[0];
      return {
        fullName: fullName || '',
        email: email || '',
        admissionNumber: admissionNumber || '',
        classId: matchedCls?.id || '',
        guardianName: guardianName || '',
        guardianPhone: guardianPhone || '',
      };
    });
    const imported = store.bulkImportStudents(parsed);
    setBulkResult(`Imported ${imported} student record(s) into ${currentSchool?.name}. Duplicate or incomplete rows were skipped.`);
    setCsvText('');
  };

  const handleApproveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!approvalModal) return;
    store.approveAndPublishStudentResult(
      approvalModal.studentId,
      approvalModal.classId,
      approvalRemarks.classTeacher,
      approvalRemarks.principal
    );
    setApprovalModal(null);
  };

  if (!currentUser || !currentSchool) return null;

  const activeReportStudent = students.find((s) => s.id === (reportStudentId || students[0]?.id));
  const attendanceRate = attendance.length
    ? Math.round((attendance.filter((a) => a.status === 'present' || a.status === 'late').length / attendance.length) * 100)
    : 0;

  return (
    <DashboardShell
      user={currentUser}
      school={currentSchool}
      roleLabel="School Administrator / Principal"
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
      {/* DASHBOARD */}
      {tab === 'dashboard' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0B1F3A]">{currentSchool.name}</h2>
              <p className="text-xs text-slate-500">
                {activeSession?.name || '2025/2026'} · {activeTerm?.name || 'Second Term'} · CA {currentSchool.caWeight}% / Exam {currentSchool.examWeight}%
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTab('results')}
                className="px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#122B4E]"
              >
                Review Results ({pendingApprovalsCount})
              </button>
              <button
                type="button"
                onClick={() => setStudentModal(true)}
                className="px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] border border-slate-300 bg-white rounded-md hover:bg-slate-50"
              >
                Admit Student
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Active Students</p>
              <p className="font-mono text-2xl font-bold text-[#0B1F3A] mt-1 tabular-nums">
                {students.filter((s) => s.status === 'active').length}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">{classes.length} classes configured</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Faculty Teachers</p>
              <p className="font-mono text-2xl font-bold text-[#0B1F3A] mt-1 tabular-nums">{teachers.length}</p>
              <p className="text-[11px] text-slate-500 mt-1">{subjects.length} subjects active</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Attendance Rate</p>
              <p className="font-mono text-2xl font-bold text-emerald-700 mt-1 tabular-nums">{attendanceRate}%</p>
              <p className="text-[11px] text-slate-500 mt-1">{attendance.length} records logged</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Pending Approvals</p>
              <p className="font-mono text-2xl font-bold text-[#9A7819] mt-1 tabular-nums">{pendingApprovalsCount}</p>
              <p className="text-[11px] text-slate-500 mt-1">Awaiting Principal sign-off</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Subject Average Performance</h3>
              <p className="text-xs text-slate-500 mt-0.5">Average total score (out of 100) for recorded subjects</p>
              <div className="h-64 mt-4">
                {subjectPerfData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-500">No scores entered yet.</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={subjectPerfData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
                      <Tooltip />
                      <Bar dataKey="average" name="Avg Score" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Attendance Distribution</h3>
              <div className="h-56 mt-3">
                {attendanceBreakdown.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-500">No attendance logged yet.</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={attendanceBreakdown} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={2}>
                        {attendanceBreakdown.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
              <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-slate-600">
                {attendanceBreakdown.map((d) => (
                  <span key={d.name} className="font-mono tabular-nums">{d.name}: {d.value}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Students Requiring Additional Academic Support</h3>
            <p className="text-xs text-slate-500 mt-0.5">Students currently averaging below 55% across recorded subjects</p>
            {supportStudents.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">No students are currently flagged below the 55% threshold.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-200">
                {supportStudents.map(({ student, avg }) => {
                  const cls = classes.find((c) => c.id === student.classId);
                  return (
                    <div key={student.id} className="py-3 flex items-center justify-between gap-4 text-xs">
                      <div>
                        <p className="font-semibold text-[#0B1F3A]">{student.fullName}</p>
                        <p className="text-slate-500">{student.admissionNumber} · {cls ? `${cls.name} ${cls.arm}` : '—'} · Guardian: {student.guardianName || '—'}</p>
                      </div>
                      <span className="font-mono font-bold text-red-700 tabular-nums">{avg.toFixed(1)}%</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* STUDENTS */}
      {tab === 'students' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search name or admission no."
                  className="pl-9 pr-3 py-2 text-xs border border-slate-300 bg-white rounded-md w-60"
                />
              </div>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="px-3 py-2 text-xs border border-slate-300 bg-white rounded-md"
              >
                <option value="all">All Classes</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} {c.arm}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBulkModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0B1F3A] border border-slate-300 bg-white rounded-md hover:bg-slate-50"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Bulk CSV Import
              </button>
              <button
                type="button"
                onClick={() => setStudentModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#122B4E]"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Student
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                    <th className="py-3 px-4 font-semibold">Student</th>
                    <th className="py-3 px-4 font-semibold">Admission No.</th>
                    <th className="py-3 px-4 font-semibold">Class</th>
                    <th className="py-3 px-4 font-semibold">Guardian</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredStudents.map((stu) => {
                    const cls = classes.find((c) => c.id === stu.classId);
                    return (
                      <tr key={stu.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#0B1F3A]">{stu.fullName}</p>
                          <p className="text-slate-500">{stu.email}</p>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums">{stu.admissionNumber || '—'}</td>
                        <td className="py-3 px-4">{cls ? `${cls.name} ${cls.arm}` : 'Unassigned'}</td>
                        <td className="py-3 px-4 text-slate-700">{stu.guardianName || '—'}</td>
                        <td className="py-3 px-4">
                          <span className={stu.status === 'active' ? 'text-emerald-700 font-medium' : 'text-slate-500 font-medium'}>
                            {stu.status === 'active' ? 'Active' : stu.status === 'transferred' ? 'Transferred' : 'Archived'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            onClick={() => setSelectedProfile(stu)}
                            className="text-[#0B1F3A] font-medium hover:underline"
                          >
                            Profile
                          </button>
                          <select
                            aria-label={`Change status for ${stu.fullName}`}
                            value={stu.status}
                            onChange={(e) => store.updateStudentRecord(stu.id, { status: e.target.value as User['status'] })}
                            className="px-1.5 py-1 text-[11px] border border-slate-300 rounded bg-white"
                          >
                            <option value="active">Active</option>
                            <option value="transferred">Transfer</option>
                            <option value="archived">Archive</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredStudents.length === 0 && (
                    <tr><td colSpan={6} className="py-8 text-center text-slate-500">No students match this filter.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TEACHERS */}
      {tab === 'teachers' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setTeacherModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#122B4E]"
            >
              <Plus className="w-3.5 h-3.5" />
              Register Teacher
            </button>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                  <th className="py-3 px-4 font-semibold">Teacher</th>
                  <th className="py-3 px-4 font-semibold">Staff ID</th>
                  <th className="py-3 px-4 font-semibold">Assigned Subjects</th>
                  <th className="py-3 px-4 font-semibold">Assigned Classes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {teachers.map((t) => (
                  <tr key={t.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#0B1F3A]">{t.fullName}</p>
                      <p className="text-slate-500">{t.email}</p>
                    </td>
                    <td className="py-3 px-4 font-mono">{t.staffId || '—'}</td>
                    <td className="py-3 px-4 text-slate-700">
                      {(t.assignedSubjectIds || []).map((id) => subjects.find((s) => s.id === id)?.name).filter(Boolean).join(', ') || 'None'}
                    </td>
                    <td className="py-3 px-4 text-slate-700">
                      {(t.assignedClassIds || []).map((id) => {
                        const c = classes.find((x) => x.id === id);
                        return c ? `${c.name} ${c.arm}` : '';
                      }).filter(Boolean).join(', ') || 'None'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PARENTS */}
      {tab === 'parents' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setParentModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md hover:bg-[#122B4E]"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Parent Account
            </button>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {parents.map((p) => (
              <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-semibold text-[#0B1F3A]">{p.fullName}</p>
                  <p className="text-slate-500">{p.email} · {p.phone || 'No phone'}</p>
                </div>
                <p className="text-slate-700">
                  Linked Children:{' '}
                  <strong>
                    {(p.linkedStudentIds || []).map((id) => students.find((s) => s.id === id)?.fullName).filter(Boolean).join(', ') || 'None'}
                  </strong>
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CLASSES & SUBJECTS */}
      {tab === 'classes' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newClass.name) return;
                store.createClass(newClass);
                setNewClass({ name: '', arm: 'A', level: 'sss', classTeacherId: '' });
              }}
              className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
            >
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Create Class / Arm</h3>
              <div className="grid grid-cols-3 gap-2">
                <input
                  required
                  value={newClass.name}
                  onChange={(e) => setNewClass((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. JSS 2"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
                <input
                  required
                  value={newClass.arm}
                  onChange={(e) => setNewClass((f) => ({ ...f, arm: e.target.value }))}
                  placeholder="Arm (A)"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
                <select
                  value={newClass.level}
                  onChange={(e) => setNewClass((f) => ({ ...f, level: e.target.value as 'primary' | 'jss' | 'sss' }))}
                  className="px-2 py-2 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="primary">Primary</option>
                  <option value="jss">JSS</option>
                  <option value="sss">SSS</option>
                </select>
              </div>
              <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md">
                Add Class
              </button>
            </form>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newSubject.name || !newSubject.code) return;
                store.createSubject(newSubject);
                setNewSubject({ code: '', name: '', department: 'Science' });
              }}
              className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
            >
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Add Subject</h3>
              <div className="grid grid-cols-3 gap-2">
                <input
                  required
                  value={newSubject.code}
                  onChange={(e) => setNewSubject((f) => ({ ...f, code: e.target.value }))}
                  placeholder="Code (ECO)"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
                <input
                  required
                  value={newSubject.name}
                  onChange={(e) => setNewSubject((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Economics"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
                <select
                  value={newSubject.department}
                  onChange={(e) => setNewSubject((f) => ({ ...f, department: e.target.value as Subject['department'] }))}
                  className="px-2 py-2 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="Core">Core</option>
                  <option value="Science">Science</option>
                  <option value="Arts">Arts</option>
                  <option value="Commercial">Commercial</option>
                </select>
              </div>
              <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md">
                Add Subject
              </button>
            </form>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Auto-Assigned Class Subjects</h3>
              <p className="text-xs text-slate-500">Toggle subjects per class. Every student in that class immediately sees the assigned subjects without manual registration.</p>
            </div>
            <div className="space-y-4">
              {classes.map((cls) => (
                <div key={cls.id} className="pt-4 border-t border-slate-200 first:border-t-0 first:pt-0">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <p className="text-sm font-bold text-[#0B1F3A]">{cls.name} {cls.arm}</p>
                    <p className="text-xs text-slate-500">
                      {students.filter((s) => s.classId === cls.id).length} students · {cls.subjectIds.length} subjects
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {subjects.map((sub) => {
                      const assigned = cls.subjectIds.includes(sub.id);
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => store.toggleClassSubject(cls.id, sub.id)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                            assigned
                              ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                              : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {sub.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Academic Sessions</h3>
              <p className="text-xs text-slate-600">Active: <strong>{activeSession?.name || 'None'}</strong></p>
              <div className="flex gap-2">
                <input
                  value={newSessionName}
                  onChange={(e) => setNewSessionName(e.target.value)}
                  placeholder="2026/2027"
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newSessionName.trim()) return;
                    store.createSessionOrTerm('session', newSessionName);
                    setNewSessionName('');
                  }}
                  className="px-3 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md"
                >
                  Activate
                </button>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Academic Terms</h3>
              <p className="text-xs text-slate-600">Active: <strong>{activeTerm?.name || 'None'}</strong></p>
              <div className="flex gap-2">
                <input
                  value={newTermName}
                  onChange={(e) => setNewTermName(e.target.value)}
                  placeholder="Third Term"
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-md"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newTermName.trim()) return;
                    store.createSessionOrTerm('term', newTermName);
                    setNewTermName('');
                  }}
                  className="px-3 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md"
                >
                  Activate
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TIMETABLE */}
      {tab === 'timetable' && (
        <div className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              store.addTimetableSlot(newSlot);
            }}
            className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-2 sm:grid-cols-6 gap-2 items-end"
          >
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Class</label>
              <select value={newSlot.classId} onChange={(e) => setNewSlot((s) => ({ ...s, classId: e.target.value }))} className="w-full px-2 py-2 text-xs border border-slate-300 rounded bg-white">
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name} {c.arm}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Day</label>
              <select value={newSlot.day} onChange={(e) => setNewSlot((s) => ({ ...s, day: e.target.value as typeof newSlot.day }))} className="w-full px-2 py-2 text-xs border border-slate-300 rounded bg-white">
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Subject</label>
              <select value={newSlot.subjectId} onChange={(e) => setNewSlot((s) => ({ ...s, subjectId: e.target.value }))} className="w-full px-2 py-2 text-xs border border-slate-300 rounded bg-white">
                {subjects.map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Start</label>
              <input type="time" value={newSlot.startTime} onChange={(e) => setNewSlot((s) => ({ ...s, startTime: e.target.value }))} className="w-full px-2 py-2 text-xs border border-slate-300 rounded" />
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Room</label>
              <input value={newSlot.room} onChange={(e) => setNewSlot((s) => ({ ...s, room: e.target.value }))} className="w-full px-2 py-2 text-xs border border-slate-300 rounded" />
            </div>
            <button type="submit" className="px-3 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md">Add Period</button>
          </form>

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                  <th className="py-3 px-4 font-semibold">Day</th>
                  <th className="py-3 px-4 font-semibold">Time</th>
                  <th className="py-3 px-4 font-semibold">Class</th>
                  <th className="py-3 px-4 font-semibold">Subject</th>
                  <th className="py-3 px-4 font-semibold">Teacher</th>
                  <th className="py-3 px-4 font-semibold">Room</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {timetable.map((slot) => {
                  const cls = classes.find((c) => c.id === slot.classId);
                  const sub = subjects.find((s) => s.id === slot.subjectId);
                  const tch = teachers.find((t) => t.id === slot.teacherId);
                  return (
                    <tr key={slot.id}>
                      <td className="py-3 px-4 font-medium">{slot.day}</td>
                      <td className="py-3 px-4 font-mono tabular-nums">{slot.startTime}–{slot.endTime}</td>
                      <td className="py-3 px-4">{cls ? `${cls.name} ${cls.arm}` : '—'}</td>
                      <td className="py-3 px-4 font-semibold text-[#0B1F3A]">{sub?.name || '—'}</td>
                      <td className="py-3 px-4 text-slate-600">{tch?.fullName || '—'}</td>
                      <td className="py-3 px-4 text-slate-600">{slot.room}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ATTENDANCE */}
      {tab === 'attendance' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">School Attendance Register</h3>
              <p className="text-xs text-slate-500">Overall attendance rate: <strong className="font-mono">{attendanceRate}%</strong></p>
            </div>
            <button
              type="button"
              onClick={() =>
                downloadCsvFile('learnovaq-attendance.csv', [
                  ['Date', 'Student', 'Class', 'Status', 'Note'],
                  ...attendance.map((a) => [
                    a.date,
                    students.find((s) => s.id === a.studentId)?.fullName || a.studentId,
                    classes.find((c) => c.id === a.classId)?.name || a.classId,
                    a.status,
                    a.note || '',
                  ]),
                ])
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-md hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Student</th>
                  <th className="py-3 px-4 font-semibold">Class</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {attendance.slice(0, 30).map((a) => {
                  const stu = students.find((s) => s.id === a.studentId);
                  const cls = classes.find((c) => c.id === a.classId);
                  return (
                    <tr key={a.id}>
                      <td className="py-2.5 px-4 font-mono tabular-nums">{a.date}</td>
                      <td className="py-2.5 px-4 font-medium text-[#0B1F3A]">{stu?.fullName || '—'}</td>
                      <td className="py-2.5 px-4">{cls ? `${cls.name} ${cls.arm}` : '—'}</td>
                      <td className={`py-2.5 px-4 font-medium capitalize ${a.status === 'present' ? 'text-emerald-700' : a.status === 'absent' ? 'text-red-700' : 'text-amber-700'}`}>
                        {a.status}
                      </td>
                      <td className="py-2.5 px-4 text-slate-500">{a.note || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EXAMS */}
      {tab === 'exams' && (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          <div className="px-5 py-4">
            <h3 className="font-display text-sm font-bold text-[#0B1F3A]">School Examinations Oversight</h3>
            <p className="text-xs text-slate-500">Publish or close examinations created by teachers</p>
          </div>
          {exams.map((ex) => {
            const sub = subjects.find((s) => s.id === ex.subjectId);
            const cls = classes.find((c) => c.id === ex.classId);
            const attemptsCount = db.examAttempts.filter((a) => a.examId === ex.id).length;
            return (
              <div key={ex.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div>
                  <p className="text-sm font-semibold text-[#0B1F3A]">{ex.title}</p>
                  <p className="text-slate-500 mt-0.5">
                    {sub?.name} · {cls ? `${cls.name} ${cls.arm}` : '—'} · {ex.durationMinutes} min · {ex.questions.length} questions · {attemptsCount} submission(s)
                  </p>
                </div>
                <select
                  value={ex.status}
                  onChange={(e) => store.updateExamStatus(ex.id, e.target.value as 'draft' | 'published' | 'closed')}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            );
          })}
        </div>
      )}

      {/* RESULTS & APPROVAL */}
      {tab === 'results' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">Result Processing &amp; Approval Gate</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Results stay locked from students and parents until formally approved and published by the Principal.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                  <th className="py-3 px-4 font-semibold">Student</th>
                  <th className="py-3 px-4 font-semibold">Class</th>
                  <th className="py-3 px-4 font-semibold text-right">Subjects</th>
                  <th className="py-3 px-4 font-semibold text-right">Term Avg</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {students.map((stu) => {
                  const stuScores = scores.filter((s) => s.studentId === stu.id);
                  const rc = reportCards.find((r) => r.studentId === stu.id);
                  const avg = stuScores.length ? stuScores.reduce((a, b) => a + b.total, 0) / stuScores.length : 0;
                  const cls = classes.find((c) => c.id === stu.classId);
                  return (
                    <tr key={stu.id}>
                      <td className="py-3 px-4 font-semibold text-[#0B1F3A]">{stu.fullName}</td>
                      <td className="py-3 px-4">{cls ? `${cls.name} ${cls.arm}` : '—'}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">{stuScores.length}</td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">{stuScores.length ? `${avg.toFixed(1)}%` : '—'}</td>
                      <td className="py-3 px-4">
                        <span className={rc?.status === 'published' ? 'text-emerald-700 font-medium' : stuScores.length ? 'text-amber-700 font-medium' : 'text-slate-400'}>
                          {rc?.status === 'published' ? 'Published' : stuScores.length ? 'Pending Approval' : 'No Scores'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                        {stuScores.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setApprovalRemarks({
                                classTeacher: rc?.classTeacherRemark || 'Consistent classroom participation and steady academic effort.',
                                principal: rc?.principalRemark || 'Approved for publication. Keep aiming higher.',
                              });
                              setApprovalModal({ studentId: stu.id, classId: stu.classId || '', name: stu.fullName });
                            }}
                            className="text-[#0B1F3A] font-semibold hover:underline"
                          >
                            {rc?.status === 'published' ? 'Update Remarks' : 'Approve & Publish'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setReportStudentId(stu.id);
                            setTab('reports');
                          }}
                          className="text-[#9A7819] font-medium hover:underline"
                        >
                          View Card
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORTS */}
      {tab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3 no-print">
            <label className="text-xs font-medium text-slate-600">Select Student:</label>
            <select
              value={reportStudentId || students[0]?.id || ''}
              onChange={(e) => setReportStudentId(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 bg-white rounded-md"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.fullName} ({s.admissionNumber})</option>
              ))}
            </select>
          </div>
          {activeReportStudent ? (
            <ReportCardView
              school={currentSchool}
              session={activeSession}
              term={activeTerm}
              classLevel={classes.find((c) => c.id === activeReportStudent.classId)}
              student={activeReportStudent}
              scores={scores}
              subjects={subjects}
              attendance={attendance}
              reportCard={reportCards.find((r) => r.studentId === activeReportStudent.id)}
            />
          ) : (
            <div className="p-8 bg-white border border-slate-200 rounded-lg text-center text-sm text-slate-500">
              Add students to generate printable report cards.
            </div>
          )}
        </div>
      )}

      {/* DIGITAL CLASSROOM */}
      {tab === 'classroom' && (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          <div className="px-5 py-4">
            <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Published Learning Materials ({materials.length})</h3>
            <p className="text-xs text-slate-500">Organized by class, subject, topic, and lesson</p>
          </div>
          {materials.map((m) => (
            <div key={m.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div>
                <p className="text-sm font-semibold text-[#0B1F3A]">{m.title}</p>
                <p className="text-slate-500 mt-0.5">
                  {subjects.find((s) => s.id === m.subjectId)?.name} · {m.topic} · Lesson {m.lessonNumber} · {m.type.toUpperCase()}
                </p>
              </div>
              <span className="font-medium text-emerald-700">{m.offlineApproved ? 'Offline Approved' : 'Online Only'}</span>
            </div>
          ))}
        </div>
      )}

      {/* ANNOUNCEMENTS */}
      {tab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newAnn.title || !newAnn.body) return;
              store.sendAnnouncement(newAnn);
              setNewAnn({ title: '', body: '', audience: 'parents', targetClassId: '', emailSent: true });
            }}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4 h-fit"
          >
            <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Send Announcement</h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Title</label>
              <input required value={newAnn.title} onChange={(e) => setNewAnn((a) => ({ ...a, title: e.target.value }))} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md" placeholder="Mid-term break schedule" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Target Audience</label>
              <select value={newAnn.audience} onChange={(e) => setNewAnn((a) => ({ ...a, audience: e.target.value as typeof newAnn.audience }))} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md bg-white">
                <option value="all">Entire School</option>
                <option value="parents">All Parents &amp; Guardians</option>
                <option value="teachers">All Teachers</option>
                <option value="students">All Students</option>
                <option value="class">Selected Class</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Message</label>
              <textarea required rows={4} value={newAnn.body} onChange={(e) => setNewAnn((a) => ({ ...a, body: e.target.value }))} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-md" />
            </div>
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input type="checkbox" checked={newAnn.emailSent} onChange={(e) => setNewAnn((a) => ({ ...a, emailSent: e.target.checked }))} />
              Queue email notification log for recipients
            </label>
            <button type="submit" className="w-full py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md">Publish Announcement</button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
            {announcements.map((a) => (
              <div key={a.id} className="p-5">
                <p className="text-sm font-bold text-[#0B1F3A]">{a.title}</p>
                <p className="text-xs text-slate-500 mt-0.5 capitalize">
                  To: {a.audience} · {a.createdByName} · {formatShortDate(a.createdAt)}{a.emailSent ? ' · Email queued' : ''}
                </p>
                <p className="text-sm text-slate-700 mt-2 leading-relaxed">{a.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SETTINGS & AUDIT */}
      {tab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <h3 className="font-display text-sm font-bold text-[#0B1F3A]">School Profile &amp; Weighting</h3>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-600 mb-1">School Name</label>
                <input
                  value={currentSchool.name}
                  onChange={(e) => store.updateSchoolSettings({ name: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">School Motto</label>
                <input
                  value={currentSchool.motto}
                  onChange={(e) => store.updateSchoolSettings({ motto: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-md"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1">CA Weight (%)</label>
                  <input
                    type="number"
                    value={currentSchool.caWeight}
                    onChange={(e) => store.updateSchoolSettings({ caWeight: Number(e.target.value), examWeight: 100 - Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-md font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1">Exam Weight (%)</label>
                  <input type="number" readOnly value={currentSchool.examWeight} className="w-full px-3 py-2 border border-slate-200 bg-slate-50 rounded-md font-mono" />
                </div>
              </div>
              <button
                type="button"
                onClick={() => downloadJsonFile(`${currentSchool.id}-backup.json`, { school: currentSchool, students, teachers, classes, subjects, scores, attendance })}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md"
              >
                <Download className="w-3.5 h-3.5" />
                Export Isolated School Backup
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h3 className="font-display text-sm font-bold text-[#0B1F3A]">School Audit Log</h3>
            <div className="mt-3 divide-y divide-slate-200 max-h-80 overflow-y-auto">
              {auditLogs.map((l) => (
                <div key={l.id} className="py-2.5 text-xs">
                  <p className="font-medium text-slate-900">{l.details}</p>
                  <p className="text-slate-500 mt-0.5">{l.actorName} · {l.action} · {formatShortDate(l.createdAt)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      <Modal open={studentModal} onClose={() => setStudentModal(false)} title="Register New Student">
        <form onSubmit={handleAddStudent} className="space-y-3 text-xs">
          {formError && <p className="p-2.5 bg-red-50 text-red-700 rounded">{formError}</p>}
          <input required placeholder="Full Name" value={newStudent.fullName} onChange={(e) => setNewStudent((f) => ({ ...f, fullName: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          <input required type="email" placeholder="Student Email" value={newStudent.email} onChange={(e) => setNewStudent((f) => ({ ...f, email: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Admission No. (CB/2026/014)" value={newStudent.admissionNumber} onChange={(e) => setNewStudent((f) => ({ ...f, admissionNumber: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
            <select value={newStudent.classId || classes[0]?.id} onChange={(e) => setNewStudent((f) => ({ ...f, classId: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-md bg-white">
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name} {c.arm}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Guardian Name" value={newStudent.guardianName} onChange={(e) => setNewStudent((f) => ({ ...f, guardianName: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
            <input placeholder="Guardian Phone" value={newStudent.guardianPhone} onChange={(e) => setNewStudent((f) => ({ ...f, guardianPhone: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          </div>
          <button type="submit" className="w-full py-2.5 font-semibold text-white bg-[#0B1F3A] rounded-md">Save Student Record</button>
        </form>
      </Modal>

      {/* Bulk CSV Import Modal */}
      <Modal open={bulkModal} onClose={() => setBulkModal(false)} title="Bulk Student Registration (CSV Import)" subtitle="Paste CSV rows or download the template.">
        <div className="space-y-3 text-xs">
          <button
            type="button"
            onClick={() =>
              downloadCsvFile('learnovaq-student-import-template.csv', [
                ['Full Name', 'Email', 'Admission Number', 'Class', 'Guardian Name', 'Guardian Phone'],
                ['Ayo Balogun', 'ayo.balogun@school.edu.ng', 'CB/2026/0301', 'SS 2 A', 'Mrs. Tunde Balogun', '+2348030001122'],
              ])
            }
            className="inline-flex items-center gap-1.5 text-[#0B1F3A] font-semibold underline"
          >
            <Download className="w-3.5 h-3.5" />
            Download CSV Template
          </button>
          <textarea
            rows={6}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="Full Name,Email,Admission Number,Class,Guardian Name,Guardian Phone&#10;Hauwa Yusuf,hauwa.y@school.edu.ng,CB/2026/0302,SS 2 A,Alhaji Yusuf,+2348031112233"
            className="w-full px-3 py-2 font-mono text-[11px] border border-slate-300 rounded-md"
          />
          {bulkResult && <p className="p-2.5 bg-emerald-50 text-emerald-800 rounded">{bulkResult}</p>}
          <button type="button" onClick={handleCsvBulkImport} className="inline-flex items-center gap-1.5 px-4 py-2 font-semibold text-white bg-[#0B1F3A] rounded-md">
            <Upload className="w-3.5 h-3.5" />
            Import Students
          </button>
        </div>
      </Modal>

      {/* Student Profile Modal */}
      <Modal open={!!selectedProfile} onClose={() => setSelectedProfile(null)} title={selectedProfile?.fullName || 'Student Profile'}>
        {selectedProfile && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 pb-3 border-b border-slate-200">
              <div><p className="text-slate-500">Admission Number</p><p className="font-mono font-semibold">{selectedProfile.admissionNumber || '—'}</p></div>
              <div><p className="text-slate-500">Date of Birth</p><p className="font-semibold">{selectedProfile.dateOfBirth || '—'}</p></div>
              <div><p className="text-slate-500">Guardian</p><p className="font-semibold">{selectedProfile.guardianName || '—'}</p></div>
              <div><p className="text-slate-500">Guardian Phone</p><p className="font-mono">{selectedProfile.guardianPhone || '—'}</p></div>
            </div>
            <div>
              <p className="font-semibold text-[#0B1F3A] mb-1.5">Auto-Assigned Subjects</p>
              <p className="text-slate-600">
                {(classes.find((c) => c.id === selectedProfile.classId)?.subjectIds || [])
                  .map((id) => subjects.find((s) => s.id === id)?.name)
                  .filter(Boolean)
                  .join(', ') || 'None assigned yet.'}
              </p>
            </div>
          </div>
        )}
      </Modal>

      {/* Approval Modal */}
      <Modal open={!!approvalModal} onClose={() => setApprovalModal(null)} title={`Approve Result — ${approvalModal?.name || ''}`}>
        <form onSubmit={handleApproveSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Class Teacher Remark</label>
            <textarea rows={2} required value={approvalRemarks.classTeacher} onChange={(e) => setApprovalRemarks((r) => ({ ...r, classTeacher: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Principal Remark</label>
            <textarea rows={2} required value={approvalRemarks.principal} onChange={(e) => setApprovalRemarks((r) => ({ ...r, principal: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          </div>
          <button type="submit" className="w-full py-2.5 font-semibold text-white bg-[#0B1F3A] rounded-md">Approve &amp; Publish Report Card</button>
        </form>
      </Modal>

      {/* Teacher Modal */}
      <Modal open={teacherModal} onClose={() => setTeacherModal(false)} title="Register Teacher">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            store.addUserToSchool({ role: 'teacher', ...newTeacher });
            setTeacherModal(false);
            setNewTeacher({ fullName: '', email: '', phone: '', staffId: '' });
          }}
          className="space-y-3 text-xs"
        >
          <input required placeholder="Full Name" value={newTeacher.fullName} onChange={(e) => setNewTeacher((f) => ({ ...f, fullName: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          <input required type="email" placeholder="Work Email" value={newTeacher.email} onChange={(e) => setNewTeacher((f) => ({ ...f, email: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          <input placeholder="Phone" value={newTeacher.phone} onChange={(e) => setNewTeacher((f) => ({ ...f, phone: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          <input placeholder="Staff ID" value={newTeacher.staffId} onChange={(e) => setNewTeacher((f) => ({ ...f, staffId: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          <button type="submit" className="w-full py-2.5 font-semibold text-white bg-[#0B1F3A] rounded-md">Save Teacher</button>
        </form>
      </Modal>

      {/* Parent Modal */}
      <Modal open={parentModal} onClose={() => setParentModal(false)} title="Add Parent / Guardian Account">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            store.addUserToSchool({ role: 'parent', ...newParent });
            setParentModal(false);
            setNewParent({ fullName: '', email: '', phone: '', linkedStudentIds: [] });
          }}
          className="space-y-3 text-xs"
        >
          <input required placeholder="Full Name" value={newParent.fullName} onChange={(e) => setNewParent((f) => ({ ...f, fullName: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          <input required type="email" placeholder="Email" value={newParent.email} onChange={(e) => setNewParent((f) => ({ ...f, email: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          <input placeholder="Phone" value={newParent.phone} onChange={(e) => setNewParent((f) => ({ ...f, phone: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-md" />
          <div className="space-y-1">
            <p className="font-medium text-slate-700">Link Children:</p>
            <div className="max-h-32 overflow-y-auto space-y-1 border border-slate-200 rounded p-2">
              {students.map((s) => (
                <label key={s.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newParent.linkedStudentIds.includes(s.id)}
                    onChange={(e) =>
                      setNewParent((f) => ({
                        ...f,
                        linkedStudentIds: e.target.checked
                          ? [...f.linkedStudentIds, s.id]
                          : f.linkedStudentIds.filter((id) => id !== s.id),
                      }))
                    }
                  />
                  {s.fullName} ({s.admissionNumber})
                </label>
              ))}
            </div>
          </div>
          <button type="submit" className="w-full py-2.5 font-semibold text-white bg-[#0B1F3A] rounded-md">Save Parent Account</button>
        </form>
      </Modal>
    </DashboardShell>
  );
};
