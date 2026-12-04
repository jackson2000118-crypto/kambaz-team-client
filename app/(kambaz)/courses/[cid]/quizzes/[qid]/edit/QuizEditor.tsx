"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { assignmentGroups, getQuiz, listQuestions, quizError, quizTypes, updateQuiz, type Quiz } from "../../client";
import { buttonClass, inputClass, primaryButtonClass } from "../../quizDisplay";

type Tab = "details" | "questions";

const toLocalDate = (value: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const toSavedDate = (form: FormData, name: string, original: string | null) => {
  const value = String(form.get(name) ?? "");
  if (value === toLocalDate(original)) return original;
  return value ? new Date(value).toISOString() : null;
};

export default function QuizEditor({ courseId, quizId, initialTab }: {
  courseId: string; quizId: string; initialTab: Tab;
}) {
  const [quiz, setQuiz] = useState<Quiz>();
  const [error, setError] = useState("");
  const listPath = `/courses/${encodeURIComponent(courseId)}/quizzes`;

  useEffect(() => {
    let active = true;
    getQuiz(courseId, quizId).then(
      (result) => { if (active) setQuiz(result); },
      (cause) => { if (active) setError(quizError(cause, "Unable to load quiz settings.")); },
    );
    return () => { active = false; };
  }, [courseId, quizId]);

  if (error || (quiz && !quiz.canManage)) {
    return <>
      <Link href={listPath}>All quizzes</Link>
      <p role="alert" className="mt-3 text-red-800">{error || "Faculty course access is required to edit this quiz."}</p>
    </>;
  }
  if (!quiz) return <p role="status">Loading quiz settings…</p>;
  return <QuizEditorForm quiz={quiz} listPath={listPath} initialTab={initialTab} />;
}

function QuizEditorForm({ quiz, listPath, initialTab }: { quiz: Quiz; listPath: string; initialTab: Tab }) {
  const router = useRouter();
  const [tab, setTab] = useState(initialTab);
  const [description, setDescription] = useState(quiz.description);
  const [multipleAttempts, setMultipleAttempts] = useState(quiz.multipleAttempts);
  const [showCorrectAnswers, setShowCorrectAnswers] = useState(quiz.showCorrectAnswers);
  const [hasTimeLimit, setHasTimeLimit] = useState(quiz.timeLimitMinutes !== null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { nativeEvent } = event;
    const submitter = (nativeEvent as SubmitEvent).submitter;
    const publish = submitter instanceof HTMLButtonElement && submitter.value === "publish";
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    try {
      await updateQuiz(quiz.courseId, quiz._id, {
        title: String(form.get("title")),
        description,
        quizType: form.get("quizType") as Quiz["quizType"],
        assignmentGroup: form.get("assignmentGroup") as Quiz["assignmentGroup"],
        timeLimitMinutes: hasTimeLimit ? Number(form.get("timeLimitMinutes")) : null,
        multipleAttempts,
        maxAttempts: multipleAttempts ? Number(form.get("maxAttempts")) : quiz.maxAttempts,
        accessCode: String(form.get("accessCode")).trim() || null,
        shuffleAnswers: form.has("shuffleAnswers"),
        oneQuestionAtATime: form.has("oneQuestionAtATime"),
        lockQuestionsAfterAnswering: form.has("lockQuestionsAfterAnswering"),
        webcamRequired: form.has("webcamRequired"),
        showCorrectAnswers,
        showCorrectAnswersAt: toSavedDate(form, "showCorrectAnswersAt", quiz.showCorrectAnswersAt),
        dueAt: toSavedDate(form, "dueAt", quiz.dueAt),
        availableFrom: toSavedDate(form, "availableFrom", quiz.availableFrom),
        availableUntil: toSavedDate(form, "availableUntil", quiz.availableUntil),
        ...(publish ? { published: true } : {}),
      });
      router.push(publish ? listPath : `${listPath}/${quiz._id}`);
    } catch (cause) {
      setError(quizError(cause, "Unable to save quiz settings."));
      setSaving(false);
    }
  }

  return (
    <section className="max-w-4xl">
      <Link href={listPath} className="text-sm text-red-800 hover:underline">All quizzes</Link>
      <h1 className="mt-3 text-2xl font-semibold">Edit Quiz</h1>
      <nav aria-label="Quiz editor" className="mt-4 flex gap-4 border-b border-neutral-300">
        {(["details", "questions"] as const).map((name) => (
          <button key={name} type="button" aria-current={tab === name ? "page" : undefined}
            className={`border-b-2 px-3 py-2 text-sm font-semibold capitalize ${tab === name ? "border-red-700 text-red-800" : "border-transparent text-neutral-600"}`}
            onClick={() => setTab(name)}>{name}</button>
        ))}
      </nav>

      {tab === "questions" && <QuizQuestions quizId={quiz._id} />}

      <form className="mt-5" onSubmit={save} hidden={tab !== "details"}>
        <fieldset disabled={saving} className="grid gap-5">
          <Field label="Title">
            <input name="title" className={inputClass} defaultValue={quiz.title} required />
          </Field>
          <div>
            <span id="description-label" className="font-medium">Description</span>
            <div aria-labelledby="description-label" aria-describedby="description-help" role="textbox"
              aria-multiline="true" tabIndex={saving ? -1 : 0} contentEditable={!saving} suppressContentEditableWarning
              className={`${inputClass} mt-1 min-h-32 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6`}
              onInput={(event) => setDescription(event.currentTarget.innerHTML)}
              dangerouslySetInnerHTML={{ __html: quiz.description }} />
            <p id="description-help" className="mt-1 text-sm text-neutral-600">Use Ctrl+B, Ctrl+I, or Ctrl+U to format the description. On Mac, use Command.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Quiz Type">
              <select name="quizType" className={inputClass} defaultValue={quiz.quizType}>
                {quizTypes.map((type) => <option key={type}>{type}</option>)}
              </select>
            </Field>
            <Field label="Assignment Group">
              <select name="assignmentGroup" className={inputClass} defaultValue={quiz.assignmentGroup}>
                {assignmentGroups.map((group) => <option key={group}>{group}</option>)}
              </select>
            </Field>
            <div className="grid content-start gap-1">
              <span className="font-medium">Points</span>
              <span className="px-1 py-2">{quiz.totalPoints}</span>
            </div>
          </div>

          <div className="grid gap-4 rounded border border-neutral-200 p-4 sm:grid-cols-2">
            <div className="grid content-start gap-3">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={hasTimeLimit} onChange={(event) => setHasTimeLimit(event.target.checked)} />
                Time limit
              </label>
              <Field label="Minutes" hidden={!hasTimeLimit}>
                <input name="timeLimitMinutes" type="number" min={1} required disabled={!hasTimeLimit} className={inputClass}
                  defaultValue={quiz.timeLimitMinutes ?? 20} />
              </Field>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={multipleAttempts} onChange={(event) => setMultipleAttempts(event.target.checked)} />
                Allow multiple attempts
              </label>
              <Field label="Allowed attempts" hidden={!multipleAttempts}>
                <input name="maxAttempts" type="number" min={1} required disabled={!multipleAttempts} className={inputClass} defaultValue={quiz.maxAttempts} />
              </Field>
              <Field label="Access code">
                <input name="accessCode" className={inputClass} defaultValue={quiz.accessCode ?? ""} />
              </Field>
            </div>
            <div className="grid content-start gap-3">
              <Check name="shuffleAnswers" label="Shuffle answers" checked={quiz.shuffleAnswers} />
              <Check name="oneQuestionAtATime" label="One question at a time" checked={quiz.oneQuestionAtATime} />
              <Check name="lockQuestionsAfterAnswering" label="Lock questions after answering" checked={quiz.lockQuestionsAfterAnswering} />
              <Check name="webcamRequired" label="Webcam required" checked={quiz.webcamRequired} />
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={showCorrectAnswers} onChange={(event) => setShowCorrectAnswers(event.target.checked)} />
                Show correct answers
              </label>
              <Field label="Show answers from (optional)" hidden={!showCorrectAnswers}>
                <input name="showCorrectAnswersAt" type="datetime-local" className={inputClass}
                  defaultValue={toLocalDate(quiz.showCorrectAnswersAt)} />
              </Field>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {([
              ["dueAt", "Due"], ["availableFrom", "Available From"], ["availableUntil", "Available Until"],
            ] as const).map(([name, label]) => (
              <Field key={name} label={label}>
                <input name={name} type="datetime-local" className={inputClass} defaultValue={toLocalDate(quiz[name])} />
              </Field>
            ))}
          </div>
          {error && <p role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-red-800">{error}</p>}
          <footer className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 pt-4">
            <Link href={listPath} className={buttonClass}>Cancel</Link>
            <button type="submit" value="save" className={primaryButtonClass}>{saving ? "Saving…" : "Save"}</button>
            {!quiz.published && <button type="submit" value="publish" className={buttonClass}>Save and Publish</button>}
          </footer>
        </fieldset>
      </form>
    </section>
  );
}

function Field({ label, children, hidden = false }: { label: string; children: ReactNode; hidden?: boolean }) {
  return <label className={hidden ? "hidden" : "grid gap-1"}><span className="font-medium">{label}</span>{children}</label>;
}

function Check({ name, label, checked }: { name: string; label: string; checked: boolean }) {
  return <label className="flex items-center gap-2">
    <input type="checkbox" name={name} defaultChecked={checked} /> {label}
  </label>;
}

function QuizQuestions({ quizId }: { quizId: string }) {
  const [questions, setQuestions] = useState<Awaited<ReturnType<typeof listQuestions>>>();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    listQuestions(quizId).then(
      (result) => { if (active) setQuestions(result); },
      (cause) => { if (active) setError(quizError(cause, "Unable to load questions.")); },
    );
    return () => { active = false; };
  }, [quizId]);

  if (error) return <p role="alert" className="mt-4 text-red-800">{error}</p>;
  if (!questions) return <p role="status" className="mt-4">Loading questions…</p>;
  return (
    <div className="mt-4">
      <p className="mb-3 text-sm text-neutral-600">{questions.reduce((sum, question) => sum + question.points, 0)} total points</p>
      {!questions.length && <p>No questions yet.</p>}
      <ul className="divide-y divide-neutral-200">
        {questions.map((question) => (
          <li key={question._id} className="flex justify-between gap-4 py-3">
            <span>{question.title}</span><span className="shrink-0">{question.points} pts</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
