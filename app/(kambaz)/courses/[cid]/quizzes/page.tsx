"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FaBan, FaCircleCheck, FaEllipsisVertical, FaListCheck, FaPlus } from "react-icons/fa6";
import * as client from "./client";
import { buttonClass, formatQuizDate, primaryButtonClass, quizAvailability } from "./quizDisplay";

const sortOptions = [
  ["title", "Name"],
  ["dueAt", "Due date"],
  ["availableFrom", "Available date"],
] as const;

type SortField = (typeof sortOptions)[number][0];

export default function QuizzesPage() {
  const { cid } = useParams<{ cid: string }>();
  return <QuizList key={cid} courseId={cid} />;
}

function QuizList({ courseId }: { courseId: string }) {
  const router = useRouter();
  const [course, setCourse] = useState<Awaited<ReturnType<typeof client.listQuizzes>>>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortField>("title");
  const [now] = useState(() => Date.now());
  const listPath = `/courses/${encodeURIComponent(courseId)}/quizzes`;

  useEffect(() => {
    let active = true;
    client.listQuizzes(courseId).then(
      (result) => { if (active) setCourse(result); },
      (cause) => { if (active) setError(client.quizError(cause, "Unable to load quizzes.")); },
    );
    return () => { active = false; };
  }, [courseId]);

  async function addQuiz() {
    setBusy(true);
    setError("");
    try {
      const quiz = await client.createQuiz(courseId);
      router.push(`${listPath}/${quiz._id}/edit`);
    } catch (cause) {
      setError(client.quizError(cause, "Unable to create the quiz."));
      setBusy(false);
    }
  }

  async function changeQuiz(quiz: client.Quiz, action: "publish" | "delete") {
    if (action === "delete" && !window.confirm(`Delete “${quiz.title}” and its questions and attempts?`)) return;
    setBusy(true);
    setMenu(null);
    setError("");
    try {
      if (action === "publish") {
        const updated = await client.updateQuiz(courseId, quiz._id, { published: !quiz.published });
        setCourse((previous) => previous && {
          ...previous, quizzes: previous.quizzes.map((item) => item._id === quiz._id ? updated : item),
        });
      } else {
        await client.deleteQuiz(courseId, quiz._id);
        setCourse((previous) => previous && {
          ...previous, quizzes: previous.quizzes.filter((item) => item._id !== quiz._id),
        });
      }
    } catch (cause) {
      setError(client.quizError(cause, "Unable to update the quiz list."));
    } finally {
      setBusy(false);
    }
  }

  const quizzes = [...(course?.quizzes ?? [])].sort((left, right) => {
    const leftValue = left[sortBy] ?? "\uffff";
    const rightValue = right[sortBy] ?? "\uffff";
    return leftValue.localeCompare(rightValue) || left.title.localeCompare(right.title);
  });

  return (
    <section id="wd-quizzes">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Quizzes</h1>
        {course?.canManage && (
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm">
              Sort by
              <select className={buttonClass} value={sortBy} onChange={(event) => setSortBy(event.target.value as SortField)}>
                {sortOptions.map(([field, label]) => <option key={field} value={field}>{label}</option>)}
              </select>
            </label>
            <button type="button" className={primaryButtonClass} onClick={addQuiz} disabled={busy}>
              <FaPlus aria-hidden /> Quiz
            </button>
          </div>
        )}
      </header>
      {error && <p role="alert" className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-red-800">{error}</p>}
      {!course && !error && <p role="status" className="text-neutral-600">Loading quizzes…</p>}
      {course && (
        <div className="rounded border border-neutral-300">
          <h2 className="border-b border-neutral-300 bg-neutral-100 px-4 py-3 font-semibold">Course quizzes</h2>
          {!quizzes.length && (
            <p className="px-4 py-6 text-neutral-600">
              {course.canManage ? "No quizzes yet. Click + Quiz to create one." : "There are no published quizzes."}
            </p>
          )}
          <ul className="divide-y divide-neutral-200">
            {quizzes.map((quiz) => (
              <li key={quiz._id} className="flex items-start gap-3 px-4 py-4">
                <FaListCheck aria-hidden className="mt-1 shrink-0 text-neutral-600" />
                <div className="min-w-0 flex-1">
                  <Link className="break-words font-semibold text-red-800 hover:underline" href={`${listPath}/${quiz._id}`}>
                    {quiz.title}
                  </Link>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-neutral-600">
                    <span>{quizAvailability(quiz, now)}</span>
                    {quiz.dueAt && <span>Due {formatQuizDate(quiz.dueAt)}</span>}
                    <span>{quiz.totalPoints} pts</span>
                    <span>{quiz.questionCount} {quiz.questionCount === 1 ? "question" : "questions"}</span>
                    {quiz.latestAttempt?.score != null && (
                      <span>Latest score {quiz.latestAttempt.score}/{quiz.latestAttempt.possiblePoints}</span>
                    )}
                  </div>
                </div>
                {course.canManage && (
                  <div className="relative flex items-center gap-2">
                    <button type="button" className="rounded border border-neutral-300 p-2" disabled={busy}
                      aria-label={`${quiz.published ? "Unpublish" : "Publish"} ${quiz.title}`}
                      title={quiz.published ? "Unpublish" : "Publish"}
                      onClick={() => changeQuiz(quiz, "publish")}>
                      {quiz.published ? <FaCircleCheck className="text-green-700" aria-hidden /> : <FaBan className="text-neutral-600" aria-hidden />}
                    </button>
                    <button type="button" className="rounded border border-neutral-300 p-2" disabled={busy}
                      aria-label={`Actions for ${quiz.title}`} aria-expanded={menu === quiz._id}
                      onClick={() => setMenu(menu === quiz._id ? null : quiz._id)}>
                      <FaEllipsisVertical aria-hidden />
                    </button>
                    {menu === quiz._id && (
                      <div className="absolute top-10 right-0 z-10 grid min-w-32 rounded border border-neutral-300 bg-white p-1 text-sm shadow-sm"
                        onKeyDown={(event) => { if (event.key === "Escape") setMenu(null); }}>
                        <Link href={`${listPath}/${quiz._id}`} className="px-3 py-2 text-neutral-800 hover:bg-neutral-100">Edit</Link>
                        <button type="button" className="px-3 py-2 text-left hover:bg-neutral-100" onClick={() => changeQuiz(quiz, "publish")}>
                          {quiz.published ? "Unpublish" : "Publish"}
                        </button>
                        <button type="button" className="px-3 py-2 text-left text-red-800 hover:bg-red-50" onClick={() => changeQuiz(quiz, "delete")}>Delete</button>
                        <div className="grid border-t border-neutral-200 pt-1">
                          {sortOptions.map(([field, label]) => (
                            <button key={field} type="button" aria-pressed={sortBy === field}
                              className="px-3 py-2 text-left hover:bg-neutral-100"
                              onClick={() => { setSortBy(field); setMenu(null); }}>
                              Sort by {label.toLowerCase()}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
