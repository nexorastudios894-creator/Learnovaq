export type UserRole =
  | 'super_admin'
  | 'school_admin'
  | 'teacher'
  | 'student'
  | 'parent';

export type SchoolStatus = 'active' | 'trial' | 'suspended';
export type SubscriptionTier = 'starter' | 'standard' | 'premium';
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';
export type MaterialType = 'pdf' | 'doc' | 'slides' | 'image' | 'video' | 'audio' | 'revision';
export type ResultStatus = 'draft' | 'pending_approval' | 'approved' | 'published';

export interface GradingBand {
  grade: string;
  min: number;
  max: number;
  remark: string;
}

export interface School {
  id: string;
  name: string;
  motto: string;
  address: string;
  state: string;
  country: string;
  email: string;
  phone: string;
  status: SchoolStatus;
  tier: SubscriptionTier;
  activeSessionId: string;
  activeTermId: string;
  caWeight: number;
  examWeight: number;
  gradingScale: GradingBand[];
  logoInitials: string;
  primaryColor: string;
  createdAt: string;
  isDemo?: boolean;
}

export interface SubscriptionPlan {
  id: string;
  tier: SubscriptionTier;
  name: string;
  targetAudience: string;
  monthlyPriceNgn: number;
  annualPriceNgn: number;
  maxStudents: number;
  maxTeachers: number;
  offlineLearning: boolean;
  cbtExams: boolean;
  customReports: boolean;
}

export interface User {
  id: string;
  schoolId: string | null; // null only for super_admin
  role: UserRole;
  fullName: string;
  email: string;
  phone?: string;
  passwordHash: string;
  avatarUrl?: string;
  staffId?: string;
  admissionNumber?: string;
  classId?: string;
  dateOfBirth?: string;
  guardianName?: string;
  guardianPhone?: string;
  linkedStudentIds?: string[]; // for parent accounts
  assignedClassIds?: string[]; // for teachers
  assignedSubjectIds?: string[]; // for teachers
  status: 'active' | 'archived' | 'transferred';
  createdAt: string;
  isDemo?: boolean;
}

export interface AcademicSession {
  id: string;
  schoolId: string;
  name: string; // e.g., 2025/2026
  isActive: boolean;
}

export interface Term {
  id: string;
  schoolId: string;
  sessionId: string;
  name: string; // First Term, Second Term, Third Term
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export interface ClassLevel {
  id: string;
  schoolId: string;
  name: string; // e.g. SS 2
  arm: string; // e.g. A
  level: 'primary' | 'jss' | 'sss';
  classTeacherId?: string;
  subjectIds: string[];
}

export interface Subject {
  id: string;
  schoolId: string;
  code: string;
  name: string;
  department: 'Core' | 'Science' | 'Arts' | 'Commercial' | 'Basic';
}

export interface TeacherSubjectAssignment {
  id: string;
  schoolId: string;
  classId: string;
  subjectId: string;
  teacherId: string;
}

export interface TimetableSlot {
  id: string;
  schoolId: string;
  classId: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
  startTime: string;
  endTime: string;
  subjectId: string;
  teacherId: string;
  room: string;
}

export interface AttendanceRecord {
  id: string;
  schoolId: string;
  classId: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  status: AttendanceStatus;
  recordedBy: string;
  note?: string;
}

export interface LearningMaterial {
  id: string;
  schoolId: string;
  sessionId: string;
  termId: string;
  classId: string;
  subjectId: string;
  topic: string;
  lessonNumber: number;
  title: string;
  type: MaterialType;
  durationMinutes: number;
  summary: string;
  content: string; // full lesson text for genuine offline reading
  attachmentName?: string;
  mediaUrl?: string;
  teacherId: string;
  offlineApproved: boolean;
  createdAt: string;
}

export interface LessonCompletion {
  id: string;
  schoolId: string;
  studentId: string;
  materialId: string;
  completedAt: string;
  synced: boolean;
}

export interface Assignment {
  id: string;
  schoolId: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  title: string;
  instructions: string;
  attachmentName?: string;
  dueDate: string;
  maxScore: number;
  createdAt: string;
}

export interface AssignmentSubmission {
  id: string;
  schoolId: string;
  assignmentId: string;
  studentId: string;
  responseText: string;
  fileName?: string;
  submittedAt: string;
  score?: number;
  feedback?: string;
  status: 'submitted' | 'graded';
}

export interface ExamQuestion {
  id: string;
  type: 'objective' | 'theory';
  prompt: string;
  options?: string[]; // for objective
  correctOptionIndex?: number; // for objective
  marks: number;
  markingGuide?: string;
}

export interface Examination {
  id: string;
  schoolId: string;
  sessionId: string;
  termId: string;
  classId: string;
  subjectId: string;
  teacherId: string;
  title: string;
  instructions: string;
  scheduledDate: string;
  durationMinutes: number;
  status: 'draft' | 'published' | 'closed';
  questions: ExamQuestion[];
  createdAt: string;
}

export interface ExamAttempt {
  id: string;
  schoolId: string;
  examId: string;
  studentId: string;
  answers: Record<string, string | number>; // questionId -> optionIndex or text
  objectiveScore: number;
  objectiveMax: number;
  theoryScores: Record<string, number>;
  theoryMax: number;
  theoryGraded: boolean;
  totalScore: number;
  totalMax: number;
  tabSwitchWarnings: number;
  startedAt: string;
  submittedAt?: string;
  status: 'in_progress' | 'submitted' | 'graded';
}

export interface ScoreEntry {
  id: string;
  schoolId: string;
  sessionId: string;
  termId: string;
  classId: string;
  subjectId: string;
  studentId: string;
  ca1: number; // out of 20
  ca2: number; // out of 20
  exam: number; // out of 60
  total: number;
  grade: string;
  remark: string;
  status: ResultStatus;
  updatedBy: string;
  updatedAt: string;
}

export interface TermReportCard {
  id: string;
  schoolId: string;
  sessionId: string;
  termId: string;
  classId: string;
  studentId: string;
  status: ResultStatus;
  classTeacherRemark: string;
  principalRemark: string;
  approvedBy?: string;
  approvedAt?: string;
  publishedAt?: string;
  sharedWithParentAt?: string;
}

export interface ReadingScheduleItem {
  id: string;
  schoolId: string;
  studentId: string; // 'recommended' for teacher/admin recommended plans or student userId
  classId?: string;
  subjectId: string;
  title: string;
  studyDate: string;
  startTime: string;
  durationMinutes: number;
  reminderEnabled: boolean;
  completed: boolean;
  recommendedBy?: string;
}

export interface Announcement {
  id: string;
  schoolId: string;
  title: string;
  body: string;
  audience: 'all' | 'parents' | 'teachers' | 'students' | 'class' | 'individual';
  targetClassId?: string;
  targetUserId?: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  emailSent: boolean;
}

export interface ParentTeacherMessage {
  id: string;
  schoolId: string;
  studentId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  recipientId: string;
  body: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  schoolId: string;
  userId: string;
  title: string;
  body: string;
  category: 'result' | 'attendance' | 'assignment' | 'exam' | 'announcement' | 'system';
  read: boolean;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  schoolId?: string;
  schoolName: string;
  contactName: string;
  email: string;
  subject: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  schoolId: string | null;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  details: string;
  createdAt: string;
}

export interface SyncQueueItem {
  id: string;
  type: 'lesson_complete' | 'reading_item' | 'offline_note';
  label: string;
  payload: Record<string, unknown>;
  createdAt: string;
  status: 'pending' | 'synced' | 'conflict' | 'failed';
  errorMessage?: string;
}

export interface LearnovaqDatabase {
  schools: School[];
  plans: SubscriptionPlan[];
  users: User[];
  sessions: AcademicSession[];
  terms: Term[];
  classes: ClassLevel[];
  subjects: Subject[];
  teacherAssignments: TeacherSubjectAssignment[];
  timetable: TimetableSlot[];
  attendance: AttendanceRecord[];
  materials: LearningMaterial[];
  lessonCompletions: LessonCompletion[];
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  examinations: Examination[];
  examAttempts: ExamAttempt[];
  scores: ScoreEntry[];
  reportCards: TermReportCard[];
  readingSchedule: ReadingScheduleItem[];
  announcements: Announcement[];
  messages: ParentTeacherMessage[];
  notifications: NotificationItem[];
  supportTickets: SupportTicket[];
  auditLogs: AuditLogEntry[];
}
