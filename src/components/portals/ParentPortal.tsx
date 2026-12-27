import React, { useMemo, useState } from 'react';
import {
  Bell,
  CheckSquare,
  FileBarChart2,
  FileEdit,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  Send,
  Users,
} from 'lucide-react';
import { DashboardShell, NavItem } from '../common/DashboardShell';
import { ReportCardView } from '../common/ReportCardView';
import { LearnovaqStore } from '../../store/useLearnovaqStore';
import { formatShortDate } from '../../utils/helpers';

export const ParentPortal: React.FC<{ store: LearnovaqStore }> = ({ store }) => {
  const [tab, setTab] = useState('dashboard');
  const { currentUser, currentSchool, db } = store;

  const sid = currentSchool?.id || '';
  const linkedIds = currentUser?.linkedStudentIds || [];
  // Strict guardian isolation: parents only see their own linked children
  const myChildren = useMemo(
    () => db.users.filter((u) => u.schoolId === sid && u.role === 'student' && linkedIds.includes(u.id)),
    [db.users, linkedIds, sid]
  );
  const [selectedChildId, setSelectedChildId] = useState(myChildren[0]?.id || '');
  const activeChild = myChildren.find((c) => c.id === selectedChildId) || myChildren[0];
  const activeChildClass = db.classes.find((c) => c.id === activeChild?.classId);

  const myNotifications = useMemo(
    () => db.notifications.filter((n) => n.userId === currentUser?.id),
    [currentUser?.id, db.notifications]
  );
  const unreadCount = myNotifications.filter((n) => !n.read).length;

  const [msgText, setMsgText] = useState('');

  const navItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'children', label: 'My Children', icon: Users },
    { id: 'results', label: 'Academic Results', icon: FileBarChart2 },
    { id: 'attendance', label: 'Attendance', icon: CheckSquare },
    { id: 'assignments', label: 'Assignments', icon: FileEdit },
    { id: 'announcements', label: 'Announcements', icon: Megaphone },
    { id: 'messages', label: 'Messages', icon: MessageSquare },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
  ];

  if (!currentUser || !currentSchool) return null;

  const childAttendance = db.attendance.filter((a) => a.studentId === activeChild?.id);
  const childReport = db.reportCards.find((r) => r.studentId === activeChild?.id && r.termId === currentSchool.activeTermId);
  const childPublishedScores = db.scores.filter((s) => s.studentId === activeChild?.id && s.status === 'published');
  const childAssignments = db.assignments.filter((a) => a.schoolId === sid && a.classId === activeChild?.classId);
  const childAvg = childPublishedScores.length
    ? (childPublishedScores.reduce((a, b) => a + b.total, 0) / childPublishedScores.length).toFixed(1)
    : '—';

  const parentAnnouncements = db.announcements.filter(
    (a) =>
      a.schoolId === sid &&
      (a.audience === 'all' || a.audience === 'parents' || (a.audience === 'class' && a.targetClassId === activeChild?.classId))
  );

  return (
    <DashboardShell
      user={currentUser}
      school={currentSchool}
      roleLabel="Parent & Guardian Portal"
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
      {/* Linked Child Switcher */}
      {myChildren.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-2 no-print">
          <span className="text-xs font-medium text-slate-500 mr-1">Viewing Child:</span>
          {myChildren.map((child) => (
            <button
              key={child.id}
              type="button"
              onClick={() => setSelectedChildId(child.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                activeChild?.id === child.id
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {child.fullName}
            </button>
          ))}
        </div>
      )}

      {tab === 'dashboard' && activeChild && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Current Class</p>
              <p className="font-display text-xl font-bold text-[#0B1F3A] mt-1">
                {activeChildClass ? `${activeChildClass.name} ${activeChildClass.arm}` : '—'}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Published Term Average</p>
              <p className="font-mono text-2xl font-bold text-[#9A7819] mt-1 tabular-nums">{childAvg === '—' ? '—' : `${childAvg}%`}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Days Present</p>
              <p className="font-mono text-2xl font-bold text-emerald-700 mt-1 tabular-nums">
                {childAttendance.filter((a) => a.status === 'present').length}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">Unread Notifications</p>
              <p className="font-mono text-2xl font-bold text-[#0B1F3A] mt-1 tabular-nums">{unreadCount}</p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Recent School Announcements</h3>
              <button type="button" onClick={() => setTab('results')} className="text-xs font-semibold text-[#0B1F3A] underline">
                Open Report Card
              </button>
            </div>
            {parentAnnouncements.slice(0, 3).map((a) => (
              <div key={a.id} className="py-2.5 border-t border-slate-100 text-xs">
                <p className="font-semibold text-[#0B1F3A]">{a.title}</p>
                <p className="text-slate-600 mt-0.5">{a.body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'children' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {myChildren.map((c) => {
            const cls = db.classes.find((x) => x.id === c.classId);
            return (
              <div key={c.id} className="bg-white border border-slate-200 rounded-lg p-5 space-y-2 text-xs">
                <h3 className="font-display text-base font-bold text-[#0B1F3A]">{c.fullName}</h3>
                <p className="text-slate-500 font-mono">{c.admissionNumber} · {cls ? `${cls.name} ${cls.arm}` : '—'}</p>
                <p className="text-slate-700 pt-2">
                  Assigned Subjects:{' '}
                  {(cls?.subjectIds || []).map((id) => db.subjects.find((s) => s.id === id)?.name).filter(Boolean).join(', ') || 'None'}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'results' && activeChild && (
        childReport?.status === 'published' ? (
          <ReportCardView
            school={currentSchool}
            session={db.sessions.find((s) => s.id === currentSchool.activeSessionId)}
            term={db.terms.find((t) => t.id === currentSchool.activeTermId)}
            classLevel={activeChildClass}
            student={activeChild}
            scores={childPublishedScores}
            subjects={db.subjects.filter((s) => s.schoolId === sid)}
            attendance={childAttendance}
            reportCard={childReport}
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
            <h3 className="font-display text-base font-bold text-[#0B1F3A]">Result Not Yet Published</h3>
            <p className="text-xs text-slate-600 mt-1">Results for {activeChild.fullName} will appear automatically once approved by the Principal.</p>
          </div>
        )
      )}

      {tab === 'attendance' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-left text-slate-600">
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {childAttendance.map((a) => (
                <tr key={a.id}>
                  <td className="py-3 px-4 font-mono tabular-nums">{a.date}</td>
                  <td className={`py-3 px-4 font-medium capitalize ${a.status === 'present' ? 'text-emerald-700' : a.status === 'absent' ? 'text-red-700' : 'text-amber-700'}`}>{a.status}</td>
                  <td className="py-3 px-4 text-slate-500">{a.note || '—'}</td>
                </tr>
              ))}
              {childAttendance.length === 0 && (
                <tr><td colSpan={3} className="py-6 text-center text-slate-500">No attendance logged yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'assignments' && activeChild && (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {childAssignments.map((a) => {
            const sub = db.submissions.find((s) => s.assignmentId === a.id && s.studentId === activeChild.id);
            return (
              <div key={a.id} className="p-5 text-xs flex flex-wrap justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-[#0B1F3A]">{a.title}</p>
                  <p className="text-slate-500 mt-0.5">Due {a.dueDate} · {db.subjects.find((s) => s.id === a.subjectId)?.name}</p>
                </div>
                <span className={`font-semibold ${sub?.status === 'graded' ? 'text-emerald-700' : sub ? 'text-[#0B1F3A]' : 'text-amber-700'}`}>
                  {sub?.status === 'graded' ? `Graded ${sub.score}/${a.maxScore}` : sub ? 'Submitted' : 'Pending'}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'announcements' && (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {parentAnnouncements.map((a) => (
            <div key={a.id} className="p-5">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">{a.title}</h3>
              <p className="text-xs text-slate-500 mt-0.5">{a.createdByName} · {formatShortDate(a.createdAt)}</p>
              <p className="text-sm text-slate-700 mt-2">{a.body}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'messages' && activeChild && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <p className="text-xs text-slate-600">Direct communication regarding <strong>{activeChild.fullName}</strong></p>
          <div className="space-y-3 max-h-80 overflow-y-auto p-3 bg-slate-50 border border-slate-200 rounded-md">
            {db.messages.filter((m) => m.studentId === activeChild.id).map((m) => (
              <div key={m.id} className={`p-3 rounded-md text-xs ${m.senderId === currentUser.id ? 'bg-[#0B1F3A] text-white ml-8' : 'bg-white border border-slate-200 mr-8'}`}>
                <p className="font-semibold opacity-80">{m.senderName} · {formatShortDate(m.createdAt)}</p>
                <p className="mt-1">{m.body}</p>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const tch = db.users.find((u) => u.schoolId === sid && u.role === 'teacher' && u.assignedClassIds?.includes(activeChild.classId || ''));
              store.sendMessage(activeChild.id, tch?.id || '', msgText);
              setMsgText('');
            }}
            className="flex gap-2"
          >
            <input value={msgText} onChange={(e) => setMsgText(e.target.value)} placeholder="Write a message to the class teacher..." className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-md" />
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-md">
              <Send className="w-3.5 h-3.5" />
              Send
            </button>
          </form>
        </div>
      )}

      {tab === 'notifications' && (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          {myNotifications.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">No notifications yet.</div>
          ) : (
            myNotifications.map((n) => (
              <div key={n.id} className="p-4 flex items-start justify-between gap-4 text-xs">
                <div>
                  <p className={`font-semibold ${n.read ? 'text-slate-700' : 'text-[#0B1F3A]'}`}>{n.title}</p>
                  <p className="text-slate-600 mt-0.5">{n.body}</p>
                  <p className="text-slate-400 mt-1">{formatShortDate(n.createdAt)}</p>
                </div>
                {!n.read && (
                  <button type="button" onClick={() => store.markNotificationRead(n.id)} className="text-[#9A7819] font-semibold shrink-0">
                    Mark read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </DashboardShell>
  );
};
