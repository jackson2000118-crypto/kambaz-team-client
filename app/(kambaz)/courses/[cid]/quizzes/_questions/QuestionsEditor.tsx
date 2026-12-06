"use client";

import { useEffect, useRef, useState } from "react";
import { errorMessage } from "@/app/(kambaz)/api/http";
import {
  createQuestion,
  deleteQuestion,
  loadQuestions,
  questionTypes,
  updateQuestion,
  type Question,
  type QuestionDraft,
} from "./client";
import QuestionPrompt from "../_components/QuestionPrompt";
import QuestionForm from "./QuestionForm";

type ListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; questions: Question[] };

const secondary = "rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm disabled:opacity-50";

type EditorProps = { quizId: string; onTotalPointsChange: (totalPoints: number) => void };

export default function QuestionsEditor(props: EditorProps) {
  return <QuizQuestions key={props.quizId} {...props} />;
}

function QuizQuestions({ quizId, onTotalPointsChange }: EditorProps) {
  const [list, setList] = useState<ListState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [form, setForm] = useState<"new" | Question | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const pending = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    loadQuestions(quizId, controller.signal).then((questions) => {
      if (!controller.signal.aborted) setList({ status: "ready", questions });
    }).catch((error) => {
      if (!controller.signal.aborted) {
        setList({ status: "error", message: errorMessage(error, "Unable to load questions.") });
      }
    });
    return () => controller.abort();
  }, [quizId, attempt]);

  const totalPoints = list.status === "ready"
    ? list.questions.reduce((total, question) => total + question.points, 0)
    : null;

  useEffect(() => {
    if (totalPoints !== null) onTotalPointsChange(totalPoints);
  }, [onTotalPointsChange, totalPoints]);

  if (list.status === "loading") return <p role="status">Loading questions…</p>;
  if (list.status === "error") {
    return (
      <div className="space-y-2">
        <p role="alert" className="text-red-700">{list.message}</p>
        <button type="button" className={secondary} onClick={() => {
          setList({ status: "loading" });
          setAttempt(attempt + 1);
        }}>Retry</button>
      </div>
    );
  }

  const questions = list.questions;

  async function changeQuestions(change: () => Promise<Question[]>, fallback: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setActionError("");
    try {
      const updated = await change();
      setList({ status: "ready", questions: updated });
      setForm(null);
    } catch (error) {
      setActionError(errorMessage(error, fallback));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function save(draft: QuestionDraft) {
    void changeQuestions(async () => {
      if (!form || form === "new") {
        return [...questions, await createQuestion(quizId, draft)];
      }
      const saved = await updateQuestion(quizId, form._id, draft);
      return questions.map((question) => question._id === saved._id ? saved : question);
    }, "Unable to save the question.");
  }

  function remove(question: Question) {
    void changeQuestions(async () => {
      await deleteQuestion(quizId, question._id);
      return questions.filter((item) => item._id !== question._id);
    }, "Unable to delete the question.");
  }

  function openForm(value: typeof form) {
    setActionError("");
    setForm(value);
  }

  return (
    <section aria-label="Quiz questions" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-neutral-600" aria-live="polite">
          {questions.length} {questions.length === 1 ? "question" : "questions"} · {totalPoints} points
        </p>
        <button type="button" disabled={form !== null || busy} onClick={() => openForm("new")}
          className="rounded bg-red-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
          New Question
        </button>
      </div>

      {actionError && <p role="alert" className="text-red-700">{actionError}</p>}


      {questions.length === 0 && !form && <p>No questions yet.</p>}
      {questions.length > 0 && (
        <ul className="divide-y divide-neutral-200 rounded border border-neutral-300">
          {questions.map((question) => (
            <li key={question._id} className="flex flex-wrap items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <h2 className="break-words text-base font-semibold">{question.title}</h2>
                <p className="text-sm text-neutral-600">{questionTypes[question.type]} · {question.points} pts</p>
                <QuestionPrompt html={question.prompt} />
              </div>
              <div className="flex gap-2">
                <button type="button" className={secondary} disabled={form !== null || busy}
                  aria-label={`Edit ${question.title}`} onClick={() => openForm(question)}>Edit</button>
                <button type="button" className={`${secondary} text-red-700`} disabled={form !== null || busy}
                  aria-label={`Delete ${question.title}`} onClick={() => remove(question)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {form && <QuestionForm question={form === "new" ? undefined : form} busy={busy}
        onCancel={() => openForm(null)} onSave={save} />}
    </section>
  );
}
