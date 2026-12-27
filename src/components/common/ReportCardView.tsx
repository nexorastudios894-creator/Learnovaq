import React, { useState } from 'react';
import { Mail, Printer, CheckCircle2 } from 'lucide-react';
import { AcademicSession, AttendanceRecord, ClassLevel, School, ScoreEntry, Subject, Term, TermReportCard, User } from '../../types/learnovaq';
import { formatShortDate } from '../../utils/helpers';

interface ReportCardViewProps {
  school: School;
  session?: AcademicSession;
  term?: Term;
  classLevel?: ClassLevel;
  student: User;
  scores: ScoreEntry[];
  subjects: Subject[];
  attendance: AttendanceRecord[];
  reportCard?: TermReportCard;
  onEmailShare?: () => void;
}

export const ReportCardView: React.FC<ReportCardViewProps> = ({
  school,
  session,
  term,
  classLevel,
  student,
  scores,
  subjects,
  attendance,
  reportCard,
  onEmailShare,
}) => {
  const [sharedNotice, setSharedNotice] = useState(false);

  const studentScores = scores.filter((s) => s.studentId === student.id);
  const totalObtainable = studentScores.length * 100;
  const totalObtained = studentScores.reduce((acc, s) => acc + s.total, 0);
  const average = studentScores.length ? totalObtained / studentScores.length : 0;

  const attPresent = attendance.filter((a) => a.studentId === student.id && a.status === 'present').length;
  const attLate = attendance.filter((a) => a.studentId === student.id && a.status === 'late').length;
  const attAbsent = attendance.filter((a) => a.studentId === student.id && a.status === 'absent').length;
  const attExcused = attendance.filter((a) => a.studentId === student.id && a.status === 'excused').length;

  const handlePrint = () => {
    window.print();
  };

  const handleShare = () => {
    setSharedNotice(true);
    onEmailShare?.();
    window.setTimeout(() => setSharedNotice(false), 3500);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <p className="text-xs text-slate-600">
          Status: <strong className="text-[#0B1F3A]">{reportCard?.status === 'published' ? 'Approved & Published' : 'Pending Approval'}</strong>
          {reportCard?.publishedAt && ` · ${formatShortDate(reportCard.publishedAt)}`}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#0B1F3A] border border-slate-300 bg-white rounded-md hover:bg-slate-50"
          >
            <Mail className="w-3.5 h-3.5" />
            Share to Guardian
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0B1F3A] rounded-md hover:bg-[#122B4E]"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {sharedNotice && (
        <div className="flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md no-print">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          Report card notification logged for {student.guardianName || 'linked guardian'} ({student.guardianPhone || 'on file'}).
        </div>
      )}

      <div className="print-only-report bg-white border border-slate-300 rounded-lg p-6 sm:p-8 space-y-6">
        {/* School Crest & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b-2 border-[#0B1F3A]">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-lg bg-[#0B1F3A] text-[#D8B44B] font-display text-2xl font-extrabold flex items-center justify-center shrink-0">
              {school.logoInitials}
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0B1F3A]">{school.name}</h2>
              <p className="text-xs italic text-[#9A7819] font-medium">{school.motto}</p>
              <p className="text-xs text-slate-600 mt-0.5">{school.address}, {school.state}, {school.country}</p>
              <p className="text-xs text-slate-500">{school.phone} · {school.email}</p>
            </div>
          </div>
          <div className="sm:text-right">
            <p className="font-display text-xs font-bold tracking-[0.08em] text-[#0B1F3A]">STUDENT ACADEMIC REPORT CARD</p>
            <p className="text-sm font-semibold text-slate-800 mt-1">{session?.name || '2025/2026'} · {term?.name || 'Second Term'}</p>
            {school.isDemo && <p className="text-[11px] text-slate-400 mt-0.5">Sample Demonstration Record</p>}
          </div>
        </div>

        {/* Student Biodata */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-slate-200 text-xs">
          <div>
            <p className="text-slate-500">Student Name</p>
            <p className="font-semibold text-[#0B1F3A] mt-0.5">{student.fullName}</p>
          </div>
          <div>
            <p className="text-slate-500">Admission Number</p>
            <p className="font-mono font-semibold text-[#0B1F3A] mt-0.5 tabular-nums">{student.admissionNumber || '—'}</p>
          </div>
          <div>
            <p className="text-slate-500">Class / Arm</p>
            <p className="font-semibold text-[#0B1F3A] mt-0.5">{classLevel ? `${classLevel.name} ${classLevel.arm}` : '—'}</p>
          </div>
          <div>
            <p className="text-slate-500">Guardian</p>
            <p className="font-semibold text-[#0B1F3A] mt-0.5">{student.guardianName || '—'}</p>
          </div>
        </div>

        {/* Academic Score Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-xs border border-slate-200">
            <thead>
              <tr className="bg-[#0B1F3A] text-white">
                <th className="py-2.5 px-3 text-left font-semibold">Subject</th>
                <th className="py-2.5 px-3 text-right font-semibold tabular-nums">CA1 (20)</th>
                <th className="py-2.5 px-3 text-right font-semibold tabular-nums">CA2 (20)</th>
                <th className="py-2.5 px-3 text-right font-semibold tabular-nums">Exam (60)</th>
                <th className="py-2.5 px-3 text-right font-semibold tabular-nums">Total (100)</th>
                <th className="py-2.5 px-3 text-center font-semibold">Grade</th>
                <th className="py-2.5 px-3 text-left font-semibold">Remark</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {studentScores.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-500">
                    No subject scores have been recorded for this term yet.
                  </td>
                </tr>
              ) : (
                studentScores.map((sc) => {
                  const sub = subjects.find((x) => x.id === sc.subjectId);
                  return (
                    <tr key={sc.id} className="even:bg-slate-50/60">
                      <td className="py-2.5 px-3 font-medium text-slate-900">{sub?.name || sc.subjectId}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{sc.ca1}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{sc.ca2}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">{sc.exam}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-[#0B1F3A] tabular-nums">{sc.total}</td>
                      <td className="py-2.5 px-3 text-center font-mono font-bold text-[#9A7819]">{sc.grade}</td>
                      <td className="py-2.5 px-3 text-slate-700">{sc.remark}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Summary & Attendance */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
          <div className="p-4 rounded-md bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <h4 className="font-display font-bold text-[#0B1F3A]">Overall Performance Summary</h4>
            <div className="flex justify-between">
              <span className="text-slate-600">Total Score Obtained</span>
              <span className="font-mono font-semibold tabular-nums">{totalObtained} / {totalObtainable}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Term Average</span>
              <span className="font-mono font-bold text-[#0B1F3A] tabular-nums">{average.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Subjects Recorded</span>
              <span className="font-mono tabular-nums">{studentScores.length}</span>
            </div>
          </div>

          <div className="p-4 rounded-md bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <h4 className="font-display font-bold text-[#0B1F3A]">Attendance Summary</h4>
            <div className="grid grid-cols-4 gap-2 pt-1 text-center">
              <div>
                <p className="font-mono text-base font-bold text-emerald-700 tabular-nums">{attPresent}</p>
                <p className="text-[11px] text-slate-500">Present</p>
              </div>
              <div>
                <p className="font-mono text-base font-bold text-amber-700 tabular-nums">{attLate}</p>
                <p className="text-[11px] text-slate-500">Late</p>
              </div>
              <div>
                <p className="font-mono text-base font-bold text-red-700 tabular-nums">{attAbsent}</p>
                <p className="text-[11px] text-slate-500">Absent</p>
              </div>
              <div>
                <p className="font-mono text-base font-bold text-slate-700 tabular-nums">{attExcused}</p>
                <p className="text-[11px] text-slate-500">Excused</p>
              </div>
            </div>
          </div>
        </div>

        {/* Remarks */}
        <div className="space-y-3 pt-2 text-xs">
          <div className="p-3.5 border border-slate-200 rounded-md">
            <p className="text-slate-500 font-medium">Class Teacher’s Remark</p>
            <p className="text-slate-900 mt-1 leading-relaxed">
              {reportCard?.classTeacherRemark || 'Consistent effort displayed across term assessments.'}
            </p>
          </div>
          <div className="p-3.5 border border-slate-200 rounded-md">
            <p className="text-slate-500 font-medium">Principal’s Remark</p>
            <p className="text-slate-900 mt-1 leading-relaxed">
              {reportCard?.principalRemark || 'Approved for academic progression and continued focus next term.'}
            </p>
          </div>
        </div>

        {/* Grading Key */}
        <div className="pt-3 border-t border-slate-200 text-[11px] text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
          <span className="font-semibold text-slate-700">Grading Scale ({school.caWeight}% CA / {school.examWeight}% Exam):</span>
          {school.gradingScale.map((b) => (
            <span key={b.grade} className="font-mono tabular-nums">
              {b.grade}: {b.min}–{b.max}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
