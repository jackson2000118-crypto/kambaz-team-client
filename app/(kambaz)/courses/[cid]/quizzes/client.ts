import { apiJson, apiRequest, ApiError } from "../../../api/http";
import type { QuizRunnerQuiz } from "./_types";

export const quizTypes = ["Graded Quiz", "Practice Quiz", "Graded Survey", "Ungraded Survey"] as const;
export const assignmentGroups = ["Quizzes", "Exams", "Assignments", "Project"] as const;

export type Quiz = QuizRunnerQuiz & {
  quizType: typeof quizTypes[number];
  assignmentGroup: typeof assignmentGroups[number];
  webcamRequired: boolean;
  showCorrectAnswersAt: string | null;
  accessCode?: string | null;
  totalPoints: number;
  questionCount: number;
  canManage: boolean;
  latestAttempt: {
    score: number | null;
    possiblePoints: number;
    submittedAt: string | null;
    attemptNumber: number;
  } | null;
};

type QuizChanges = Partial<Omit<Quiz, "_id" | "courseId" | "totalPoints" | "questionCount" | "canManage" | "latestAttempt">>;

const courseQuizzesPath = (courseId: string) => `/courses/${encodeURIComponent(courseId)}/quizzes`;
const quizPath = (courseId: string, quizId: string) => `${courseQuizzesPath(courseId)}/${encodeURIComponent(quizId)}`;

export async function listQuizzes(courseId: string) {
  const quizzes = await apiJson(courseQuizzesPath(courseId));
  return quizzes as { canManage: boolean; quizzes: Quiz[] };
}

export async function getQuiz(courseId: string, quizId: string) {
  const quiz = await apiJson(quizPath(courseId, quizId));
  return quiz as Quiz;
}

export async function createQuiz(courseId: string) {
  const quiz = await apiJson(courseQuizzesPath(courseId), {
    method: "POST",
    body: JSON.stringify({}),
  });
  return quiz as Quiz;
}

export async function updateQuiz(courseId: string, quizId: string, changes: QuizChanges) {
  const quiz = await apiJson(quizPath(courseId, quizId), {
    method: "PUT",
    body: JSON.stringify(changes),
  });
  return quiz as Quiz;
}

export async function deleteQuiz(courseId: string, quizId: string) {
  await apiRequest(quizPath(courseId, quizId), { method: "DELETE" });
}

export async function listQuestions(quizId: string) {
  const questions = await apiJson(`/quizzes/${encodeURIComponent(quizId)}/questions`);
  return questions as { _id: string; title: string; points: number }[];
}

export function quizError(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}
