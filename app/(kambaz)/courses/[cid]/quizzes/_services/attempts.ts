import { apiJson } from "../../../../api/http";
import type {
  AttemptAnswer,
  AttemptService,
  QuizAttempt,
  QuizChoice,
  QuizEligibility,
  QuizQuestionResult,
  QuizAssignmentGroup,
  QuizRunnerQuestion,
  QuizRunnerQuiz,
  QuizTakePayload,
  QuizType,
} from "../_types";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const invalidResponse = (resource: string): never => {
  throw new Error(`The server returned an invalid ${resource}.`);
};

const readString = (
  value: Record<string, unknown>,
  field: string,
  resource: string,
) => {
  const candidate = value[field];
  return typeof candidate === "string"
    ? candidate
    : invalidResponse(resource);
};

const readNullableString = (
  value: Record<string, unknown>,
  field: string,
  resource: string,
) => {
  const candidate = value[field];
  return candidate === null || typeof candidate === "string"
    ? candidate
    : invalidResponse(resource);
};

const readBoolean = (
  value: Record<string, unknown>,
  field: string,
  resource: string,
) => {
  const candidate = value[field];
  return typeof candidate === "boolean"
    ? candidate
    : invalidResponse(resource);
};

const readNumber = (
  value: Record<string, unknown>,
  field: string,
  resource: string,
) => {
  const candidate = value[field];
  return typeof candidate === "number" && Number.isFinite(candidate)
    ? candidate
    : invalidResponse(resource);
};

const readNullableNumber = (
  value: Record<string, unknown>,
  field: string,
  resource: string,
) => {
  const candidate = value[field];
  return candidate === null ||
    (typeof candidate === "number" && Number.isFinite(candidate))
      ? candidate
      : invalidResponse(resource);
};

const quizTypes = [
  "Graded Quiz",
  "Practice Quiz",
  "Graded Survey",
  "Ungraded Survey",
] satisfies readonly QuizType[];

const assignmentGroups = [
  "Quizzes",
  "Exams",
  "Assignments",
  "Project",
] satisfies readonly QuizAssignmentGroup[];

const readQuizType = (value: Record<string, unknown>, resource: string) => {
  const candidate = value.quizType;
  return quizTypes.find((quizType) => quizType === candidate) ??
    invalidResponse(resource);
};

const readAssignmentGroup = (
  value: Record<string, unknown>,
  resource: string,
) => {
  const candidate = value.assignmentGroup;
  return assignmentGroups.find((group) => group === candidate) ??
    invalidResponse(resource);
};

export const parseQuiz = (payload: unknown): QuizRunnerQuiz => {
  const resource = "quiz";
  if (!isRecord(payload)) return invalidResponse(resource);

  return {
    _id: readString(payload, "_id", resource),
    courseId: readString(payload, "courseId", resource),
    title: readString(payload, "title", resource),
    description: readString(payload, "description", resource),
    quizType: readQuizType(payload, resource),
    assignmentGroup: readAssignmentGroup(payload, resource),
    published: readBoolean(payload, "published", resource),
    availableFrom: readNullableString(payload, "availableFrom", resource),
    availableUntil: readNullableString(payload, "availableUntil", resource),
    dueAt: readNullableString(payload, "dueAt", resource),
    timeLimitMinutes: readNullableNumber(payload, "timeLimitMinutes", resource),
    multipleAttempts: readBoolean(payload, "multipleAttempts", resource),
    maxAttempts: readNumber(payload, "maxAttempts", resource),
    shuffleAnswers: readBoolean(payload, "shuffleAnswers", resource),
    oneQuestionAtATime: readBoolean(payload, "oneQuestionAtATime", resource),
    lockQuestionsAfterAnswering: readBoolean(
      payload,
      "lockQuestionsAfterAnswering",
      resource,
    ),
    webcamRequired: readBoolean(payload, "webcamRequired", resource),
    accessCodeRequired: readBoolean(payload, "accessCodeRequired", resource),
    showCorrectAnswers: readBoolean(payload, "showCorrectAnswers", resource),
    showCorrectAnswersAt: readNullableString(
      payload,
      "showCorrectAnswersAt",
      resource,
    ),
  };
};

const parseChoice = (payload: unknown): QuizChoice => {
  const resource = "quiz choice";
  if (!isRecord(payload)) return invalidResponse(resource);
  return {
    _id: readString(payload, "_id", resource),
    text: readString(payload, "text", resource),
  };
};

const parseQuestion = (payload: unknown): QuizRunnerQuestion => {
  const resource = "quiz question";
  if (!isRecord(payload)) return invalidResponse(resource);

  const base = {
    _id: readString(payload, "_id", resource),
    quizId: readString(payload, "quizId", resource),
    title: readString(payload, "title", resource),
    prompt: readString(payload, "prompt", resource),
    points: readNumber(payload, "points", resource),
  };

  switch (payload.type) {
    case "MULTIPLE_CHOICE": {
      if (!Array.isArray(payload.choices)) return invalidResponse(resource);
      return {
        ...base,
        type: payload.type,
        choices: payload.choices.map(parseChoice),
      };
    }
    case "TRUE_FALSE":
    case "FILL_IN_BLANK":
      return { ...base, type: payload.type };
    default:
      return invalidResponse(resource);
  }
};

const parseAnswer = (payload: unknown): AttemptAnswer => {
  const resource = "quiz answer";
  if (!isRecord(payload)) return invalidResponse(resource);
  const questionId = readString(payload, "questionId", resource);

  if (typeof payload.selectedChoiceId === "string") {
    return { questionId, selectedChoiceId: payload.selectedChoiceId };
  }
  if (typeof payload.booleanAnswer === "boolean") {
    return { questionId, booleanAnswer: payload.booleanAnswer };
  }
  if (typeof payload.textAnswer === "string") {
    return { questionId, textAnswer: payload.textAnswer };
  }
  return invalidResponse(resource);
};

const parseQuestionResult = (payload: unknown): QuizQuestionResult => {
  const resource = "quiz question result";
  if (!isRecord(payload)) return invalidResponse(resource);

  const answer = payload.answer;
  const correctAnswer = payload.correctAnswer;
  return {
    questionId: readString(payload, "questionId", resource),
    correct: readBoolean(payload, "correct", resource),
    awardedPoints: readNumber(payload, "awardedPoints", resource),
    possiblePoints: readNumber(payload, "possiblePoints", resource),
    answer: answer === null ? null : parseAnswer(answer),
    ...(correctAnswer === undefined
      ? {}
      : { correctAnswer: parseAnswer(correctAnswer) }),
  };
};

export const parseAttempt = (payload: unknown): QuizAttempt => {
  const resource = "quiz attempt";
  if (!isRecord(payload)) return invalidResponse(resource);
  if (
    payload.status !== "IN_PROGRESS" &&
    payload.status !== "SUBMITTED" &&
    payload.status !== "EXPIRED"
  ) {
    return invalidResponse(resource);
  }
  if (!Array.isArray(payload.answers) || !Array.isArray(payload.questionResults)) {
    return invalidResponse(resource);
  }

  return {
    _id: readString(payload, "_id", resource),
    quizId: readString(payload, "quizId", resource),
    studentId: readString(payload, "studentId", resource),
    attemptNumber: readNumber(payload, "attemptNumber", resource),
    status: payload.status,
    startedAt: readString(payload, "startedAt", resource),
    submittedAt: readNullableString(payload, "submittedAt", resource),
    answers: payload.answers.map(parseAnswer),
    score: readNullableNumber(payload, "score", resource),
    possiblePoints: readNumber(payload, "possiblePoints", resource),
    questionResults: payload.questionResults.map(parseQuestionResult),
  };
};

const parseEligibility = (payload: unknown): QuizEligibility => {
  const resource = "quiz eligibility";
  if (!isRecord(payload)) return invalidResponse(resource);
  return {
    canStart: readBoolean(payload, "canStart", resource),
    reason: readNullableString(payload, "reason", resource),
    attemptsUsed: readNumber(payload, "attemptsUsed", resource),
    attemptsRemaining: readNumber(payload, "attemptsRemaining", resource),
  };
};

const parseTakePayload = (payload: unknown): QuizTakePayload => {
  const resource = "take quiz response";
  if (!isRecord(payload) || !Array.isArray(payload.questions)) {
    return invalidResponse(resource);
  }
  return {
    quiz: parseQuiz(payload.quiz),
    questions: payload.questions.map(parseQuestion),
    eligibility: parseEligibility(payload.eligibility),
    activeAttempt:
      payload.activeAttempt === null ? null : parseAttempt(payload.activeAttempt),
  };
};

const encodePath = (value: string) => encodeURIComponent(value);
const jsonRequest = (method: "POST" | "PUT", body: unknown): RequestInit => ({
  method,
  body: JSON.stringify(body),
});

export const createAttemptService = (): AttemptService => ({
  getTakeQuiz: async (courseId, quizId) =>
    parseTakePayload(
      await apiJson(
        `/courses/${encodePath(courseId)}/quizzes/${encodePath(quizId)}/take`,
      ),
    ),

  startAttempt: async ({ courseId, quizId, accessCode }) =>
    parseAttempt(
      await apiJson(
        `/courses/${encodePath(courseId)}/quizzes/${encodePath(quizId)}/attempts`,
        jsonRequest("POST", accessCode === undefined ? {} : { accessCode }),
      ),
    ),

  saveAttemptAnswers: async (attemptId, answers) =>
    parseAttempt(
      await apiJson(
        `/quiz-attempts/${encodePath(attemptId)}/answers`,
        jsonRequest("PUT", { answers }),
      ),
    ),

  submitAttempt: async (attemptId, answers) =>
    parseAttempt(
      await apiJson(
        `/quiz-attempts/${encodePath(attemptId)}/submit`,
        jsonRequest("POST", { answers }),
      ),
    ),

  getLatestAttempt: async (quizId) => {
    const payload = await apiJson(
      `/quizzes/${encodePath(quizId)}/attempts/latest`,
    );
    return payload === null ? null : parseAttempt(payload);
  },

  getAttempts: async (quizId) => {
    const payload = await apiJson(`/quizzes/${encodePath(quizId)}/attempts`);
    if (!Array.isArray(payload)) {
      throw new Error("The server returned an invalid attempt history.");
    }
    return payload.map(parseAttempt);
  },

  previewQuiz: async (quizId, answers) =>
    parseAttempt(
      await apiJson(
        `/quizzes/${encodePath(quizId)}/preview`,
        jsonRequest("POST", { answers }),
      ),
    ),
});
