import { apiJson, apiRequest } from "@/app/(kambaz)/api/http";

export const questionTypes = {
  "multiple-choice": "Multiple Choice",
  "true-false": "True / False",
  "fill-in-the-blank": "Fill in the Blank",
};

export type QuestionType = keyof typeof questionTypes;
export type Option = { id: string; text: string };

export type AnswerSettings =
  | { type: "multiple-choice"; options: Option[]; correctOptionId: string }
  | { type: "true-false"; correctAnswer: boolean }
  | { type: "fill-in-the-blank"; acceptedAnswers: string[]; ignoreCase: boolean };

export type QuestionDraft = AnswerSettings & {
  title: string;
  prompt: string;
  points: number;
};

export type Question = QuestionDraft & { _id: string; quizId: string };

const questionsPath = (quizId: string) =>
  `/quizzes/${encodeURIComponent(quizId)}/questions`;
const questionPath = (quizId: string, id: string) =>
  `${questionsPath(quizId)}/${encodeURIComponent(id)}`;

export async function loadQuestions(quizId: string, signal: AbortSignal) {
  const questions = await apiJson(questionsPath(quizId), { signal });
  return questions as Question[];
}

export async function createQuestion(quizId: string, draft: QuestionDraft) {
  const question = await apiJson(questionsPath(quizId), {
    method: "POST",
    body: JSON.stringify(draft),
  });
  return question as Question;
}

export async function updateQuestion(quizId: string, id: string, draft: QuestionDraft) {
  const question = await apiJson(questionPath(quizId, id), {
    method: "PUT",
    body: JSON.stringify(draft),
  });
  return question as Question;
}

export async function deleteQuestion(quizId: string, id: string) {
  await apiRequest(questionPath(quizId, id), { method: "DELETE" });
}
