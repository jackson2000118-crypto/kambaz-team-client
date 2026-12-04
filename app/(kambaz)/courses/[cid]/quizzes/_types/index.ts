export type QuizQuestionType =
  | "MULTIPLE_CHOICE"
  | "TRUE_FALSE"
  | "FILL_IN_BLANK";

export type QuizRunnerQuiz = {
  _id: string;
  courseId: string;
  title: string;
  description: string;
  published: boolean;
  availableFrom: string | null;
  availableUntil: string | null;
  dueAt: string | null;
  timeLimitMinutes: number | null;
  multipleAttempts: boolean;
  maxAttempts: number;
  shuffleAnswers: boolean;
  oneQuestionAtATime: boolean;
  lockQuestionsAfterAnswering: boolean;
  accessCodeRequired: boolean;
  showCorrectAnswers: boolean;
};

export type QuizChoice = {
  _id: string;
  text: string;
};

export type QuizRunnerQuestion = {
  _id: string;
  quizId: string;
  type: QuizQuestionType;
  title: string;
  prompt: string;
  points: number;
  choices?: QuizChoice[];
};

export type AttemptAnswer =
  | { questionId: string; selectedChoiceId: string }
  | { questionId: string; booleanAnswer: boolean }
  | { questionId: string; textAnswer: string };

export type QuizAttemptStatus = "IN_PROGRESS" | "SUBMITTED" | "EXPIRED";

export type QuizQuestionResult = {
  questionId: string;
  correct: boolean;
  awardedPoints: number;
  possiblePoints: number;
  answer: AttemptAnswer | null;
  correctAnswer?: AttemptAnswer;
};

export type QuizAttempt = {
  _id: string;
  quizId: string;
  studentId: string;
  attemptNumber: number;
  status: QuizAttemptStatus;
  startedAt: string;
  submittedAt: string | null;
  answers: AttemptAnswer[];
  score: number | null;
  possiblePoints: number;
  questionResults: QuizQuestionResult[];
};

export type QuizEligibility = {
  canStart: boolean;
  reason: string | null;
  attemptsUsed: number;
  attemptsRemaining: number;
};

export type QuizTakePayload = {
  quiz: QuizRunnerQuiz;
  questions: QuizRunnerQuestion[];
  eligibility: QuizEligibility;
  activeAttempt: QuizAttempt | null;
};

export type StartAttemptInput = {
  courseId: string;
  quizId: string;
  accessCode?: string;
};

export type AttemptService = {
  getTakeQuiz: (courseId: string, quizId: string) => Promise<QuizTakePayload>;
  startAttempt: (input: StartAttemptInput) => Promise<QuizAttempt>;
  submitAttempt: (
    attemptId: string,
    answers: AttemptAnswer[],
  ) => Promise<QuizAttempt>;
  saveAttemptAnswers: (
    attemptId: string,
    answers: AttemptAnswer[],
  ) => Promise<QuizAttempt>;
  getLatestAttempt: (quizId: string) => Promise<QuizAttempt | null>;
  previewQuiz: (
    quizId: string,
    answers: AttemptAnswer[],
  ) => Promise<QuizAttempt>;
};
