import type { Quiz } from "./client";

export const buttonClass = "inline-flex items-center justify-center gap-2 rounded border border-neutral-300 bg-white px-3 py-2 text-sm font-medium text-neutral-800 no-underline hover:bg-neutral-100 disabled:opacity-50";
export const primaryButtonClass = "inline-flex items-center justify-center gap-2 rounded bg-red-700 px-3 py-2 text-sm font-medium text-white no-underline hover:bg-red-800 disabled:opacity-50";
export const inputClass = "rounded border border-neutral-300 bg-white px-3 py-2";

export function formatQuizDate(date: string | null) {
  return date ? new Date(date).toLocaleString(undefined, {
    month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
  }) : "—";
}

export function quizAvailability(quiz: Quiz, now: number) {
  if (!quiz.published) return "Unpublished";
  if (quiz.availableUntil && Date.parse(quiz.availableUntil) < now) return "Closed";
  if (quiz.availableFrom && Date.parse(quiz.availableFrom) > now) {
    return `Not available until ${formatQuizDate(quiz.availableFrom)}`;
  }
  return "Available";
}
