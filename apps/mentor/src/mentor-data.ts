export type ReviewStatus = "draft" | "pending" | "approved" | "rejected" | "revision";
export type AssessmentKind = "quiz" | "assignment";

export type MentorStudent = {
  id: string;
  name: string;
  email: string;
  university: string;
  departmentKey: string;
  year: number;
  progress: number;
  completedLessons: number;
  totalLessons: number;
  quizAverage: number;
  assignmentStatus: "submitted" | "inProgress" | "notStarted";
  lastActive: string;
  needsSupport: boolean;
  note: string;
};

export type MentorCourse = {
  id: string;
  title: string;
  titleKey?: string;
  description: string;
  descriptionKey?: string;
  category: string;
  department: string;
  level: string;
  duration: string;
  durationKey?: string;
  objectives: string[];
  prerequisites: string;
  coverUrl: string;
  modules: string[];
  status: ReviewStatus;
  feedback: string;
  published: boolean;
  archived: boolean;
  updatedAt: string;
};

export type MentorLesson = {
  id: string;
  title: string;
  titleKey?: string;
  description: string;
  courseId: string;
  chapter: string;
  videoUrl: string;
  videoFileName: string;
  thumbnailUrl: string;
  duration: number;
  status: ReviewStatus;
  feedback: string;
  updatedAt: string;
};

export type MentorMaterial = {
  id: string;
  title: string;
  titleKey?: string;
  description: string;
  courseId: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  status: ReviewStatus;
  feedback: string;
  updatedAt: string;
};

export type MentorSubmission = {
  id: string;
  studentId: string;
  submittedAt: string;
  score: number | null;
  feedback: string;
};

export type MentorAssessment = {
  id: string;
  kind: AssessmentKind;
  title: string;
  courseId: string;
  questionType: string;
  question: string;
  options: string[];
  instructions: string;
  deadline: string;
  marks: number;
  status: ReviewStatus;
  feedback: string;
  submissions: MentorSubmission[];
};

export type MentorSession = {
  id: string;
  studentId: string;
  topic: string;
  date: string;
  time: string;
  duration: number;
  type: "individual" | "group";
  description: string;
  notes: string;
  status: "upcoming" | "completed" | "cancelled";
};

export type MentorMessage = {
  id: string;
  sender: "mentor" | "student";
  text: string;
  sentAt: string;
};

export type MentorConversation = {
  studentId: string;
  messages: MentorMessage[];
};

export type MentorNotification = {
  id: string;
  messageKey: string;
  date: string;
  read: boolean;
};

export const initialStudents: MentorStudent[] = [
  {
    id: "student-1", name: "Selamawit T.", email: "selamawit.t@example.org",
    university: "Addis Ababa University", departmentKey: "demo.computerScience", year: 3,
    progress: 82, completedLessons: 18, totalLessons: 22, quizAverage: 88,
    assignmentStatus: "submitted", lastActive: "2026-12-19T08:30:00Z", needsSupport: false,
    note: "demo.feedback",
  },
  {
    id: "student-2", name: "Hana M.", email: "hana.m@example.org",
    university: "Bahir Dar University", departmentKey: "demo.publicHealth", year: 2,
    progress: 54, completedLessons: 11, totalLessons: 24, quizAverage: 67,
    assignmentStatus: "inProgress", lastActive: "2026-12-18T14:00:00Z", needsSupport: true,
    note: "demo.feedback",
  },
  {
    id: "student-3", name: "Rahel G.", email: "rahel.g@example.org",
    university: "Hawassa University", departmentKey: "demo.business", year: 4,
    progress: 91, completedLessons: 26, totalLessons: 28, quizAverage: 94,
    assignmentStatus: "submitted", lastActive: "2026-12-18T10:15:00Z", needsSupport: false,
    note: "demo.feedback",
  },
  {
    id: "student-4", name: "Mekdes A.", email: "mekdes.a@example.org",
    university: "Jimma University", departmentKey: "demo.engineering", year: 3,
    progress: 43, completedLessons: 9, totalLessons: 21, quizAverage: 61,
    assignmentStatus: "notStarted", lastActive: "2026-12-16T09:10:00Z", needsSupport: true,
    note: "demo.feedback",
  },
  {
    id: "student-5", name: "Saba K.", email: "saba.k@example.org",
    university: "Mekelle University", departmentKey: "demo.education", year: 2,
    progress: 73, completedLessons: 16, totalLessons: 22, quizAverage: 81,
    assignmentStatus: "inProgress", lastActive: "2026-12-17T13:40:00Z", needsSupport: false,
    note: "demo.feedback",
  },
  {
    id: "student-6", name: "Liya D.", email: "liya.d@example.org",
    university: "University of Gondar", departmentKey: "demo.computerScience", year: 1,
    progress: 62, completedLessons: 12, totalLessons: 20, quizAverage: 74,
    assignmentStatus: "submitted", lastActive: "2026-12-19T07:45:00Z", needsSupport: false,
    note: "demo.feedback",
  },
];

export const initialCourses: MentorCourse[] = [
  {
    id: "course-1", title: "", titleKey: "demo.courseLeadership", description: "", descriptionKey: "demo.courseLeadershipDesc",
    category: "leadership", department: "socialSciences", level: "intermediate", duration: "6 weeks", durationKey: "demo.durationSixWeeks",
    objectives: ["demo.objectiveCommunication", "demo.objectiveConfidence"], prerequisites: "",
    coverUrl: "", modules: ["demo.moduleCommunication", "demo.modulePractice", "demo.modulePresentation"],
    status: "approved", feedback: "", published: true, archived: false, updatedAt: "2026-12-14T10:00:00Z",
  },
  {
    id: "course-2", title: "", titleKey: "demo.courseData", description: "", descriptionKey: "demo.courseDataDesc",
    category: "technology", department: "computerScience", level: "beginner", duration: "8 weeks", durationKey: "demo.durationEightWeeks",
    objectives: ["demo.objectiveData", "demo.objectiveEthics"], prerequisites: "",
    coverUrl: "", modules: ["demo.moduleDataBasics", "demo.moduleVisualization"],
    status: "pending", feedback: "", published: false, archived: false, updatedAt: "2026-12-18T09:00:00Z",
  },
  {
    id: "course-3", title: "", titleKey: "demo.courseResearch", description: "", descriptionKey: "demo.courseResearchDesc",
    category: "academicSkills", department: "education", level: "intermediate", duration: "5 weeks", durationKey: "demo.durationFiveWeeks",
    objectives: ["demo.objectiveResearch", "demo.objectiveWriting"], prerequisites: "",
    coverUrl: "", modules: ["demo.moduleQuestion", "demo.moduleMethod", "demo.moduleWriting"],
    status: "revision", feedback: "demo.reviewFeedback", published: false, archived: false, updatedAt: "2026-12-17T08:00:00Z",
  },
  {
    id: "course-4", title: "", titleKey: "demo.courseProject", description: "", descriptionKey: "demo.courseProjectDesc",
    category: "innovation", department: "business", level: "beginner", duration: "4 weeks", durationKey: "demo.durationFourWeeks",
    objectives: ["demo.objectiveIdea", "demo.objectivePitch"], prerequisites: "",
    coverUrl: "", modules: ["demo.moduleProblem", "demo.modulePrototype"],
    status: "draft", feedback: "", published: false, archived: false, updatedAt: "2026-12-19T08:00:00Z",
  },
];

export const initialLessons: MentorLesson[] = [
  {
    id: "lesson-1", title: "", titleKey: "demo.lessonCommunication", description: "",
    courseId: "course-1", chapter: "1", videoUrl: "https://example.org/demo-video",
    videoFileName: "", thumbnailUrl: "", duration: 12, status: "approved", feedback: "",
    updatedAt: "2026-12-15T10:00:00Z",
  },
  {
    id: "lesson-2", title: "", titleKey: "demo.lessonData", description: "",
    courseId: "course-2", chapter: "1", videoUrl: "", videoFileName: "",
    thumbnailUrl: "", duration: 18, status: "pending", feedback: "",
    updatedAt: "2026-12-18T12:00:00Z",
  },
];

export const initialMaterials: MentorMaterial[] = [
  {
    id: "material-1", title: "", titleKey: "demo.materialCommunication", description: "demo.materialDescription",
    courseId: "course-1", fileName: "communication-practice-guide.pdf", fileSize: 528000,
    fileType: "application/pdf", status: "approved", feedback: "", updatedAt: "2026-12-13T08:00:00Z",
  },
  {
    id: "material-2", title: "", titleKey: "demo.materialResearch", description: "demo.materialDescription",
    courseId: "course-3", fileName: "research-planning-worksheet.pdf", fileSize: 354000,
    fileType: "application/pdf", status: "revision", feedback: "demo.reviewFeedback",
    updatedAt: "2026-12-16T11:00:00Z",
  },
];

export const initialAssessments: MentorAssessment[] = [
  {
    id: "assessment-1", kind: "quiz", title: "demo.quizTitle", courseId: "course-1",
    questionType: "multipleChoice", question: "demo.quizQuestion", options: ["demo.quizOption1", "demo.quizOption2"],
    instructions: "demo.quizInstructions", deadline: "2026-12-28", marks: 20, status: "approved", feedback: "",
    submissions: [
      { id: "submission-1", studentId: "student-1", submittedAt: "2026-12-18T10:00:00Z", score: 18, feedback: "" },
      { id: "submission-2", studentId: "student-2", submittedAt: "2026-12-18T13:00:00Z", score: null, feedback: "" },
    ],
  },
  {
    id: "assessment-2", kind: "assignment", title: "demo.assignmentTitle", courseId: "course-3",
    questionType: "shortAnswer", question: "demo.assignmentQuestion", options: [],
    instructions: "demo.assignmentInstructions", deadline: "2027-01-08", marks: 30, status: "draft", feedback: "",
    submissions: [
      { id: "submission-3", studentId: "student-3", submittedAt: "2026-12-17T15:00:00Z", score: 27, feedback: "demo.feedback" },
      { id: "submission-4", studentId: "student-4", submittedAt: "2026-12-18T08:00:00Z", score: null, feedback: "" },
    ],
  },
];

export const initialSessions: MentorSession[] = [
  {
    id: "session-1", studentId: "student-1", topic: "demo.sessionResearch",
    date: "2026-12-21", time: "09:30", duration: 45, type: "individual",
    description: "", notes: "", status: "upcoming",
  },
  {
    id: "session-2", studentId: "student-2", topic: "demo.sessionCareer",
    date: "2026-12-22", time: "11:00", duration: 45, type: "individual",
    description: "", notes: "", status: "upcoming",
  },
  {
    id: "session-3", studentId: "student-3", topic: "demo.sessionGroup",
    date: "2026-12-14", time: "13:00", duration: 60, type: "group",
    description: "", notes: "demo.sessionNote", status: "completed",
  },
];

export const initialConversations: MentorConversation[] = [
  {
    studentId: "student-1",
    messages: [
      { id: "message-1", sender: "student", text: "demo.messageQuestion", sentAt: "2026-12-19T08:10:00Z" },
      { id: "message-2", sender: "mentor", text: "demo.messageAnswer", sentAt: "2026-12-19T08:30:00Z" },
    ],
  },
  {
    studentId: "student-2",
    messages: [
      { id: "message-3", sender: "student", text: "demo.messageCareer", sentAt: "2026-12-18T15:20:00Z" },
    ],
  },
  {
    studentId: "student-3",
    messages: [
      { id: "message-4", sender: "student", text: "demo.messageThanks", sentAt: "2026-12-17T12:00:00Z" },
    ],
  },
];

export const initialNotifications = [
  { id: "notice-1", messageKey: "notifications.studentAssignment", date: "2026-12-19T08:00:00Z", read: false },
  { id: "notice-2", messageKey: "notifications.newMessage", date: "2026-12-18T15:20:00Z", read: false },
  { id: "notice-3", messageKey: "notifications.sessionSoon", date: "2026-12-18T09:00:00Z", read: true },
  { id: "notice-4", messageKey: "notifications.contentReview", date: "2026-12-16T11:00:00Z", read: true },
];
