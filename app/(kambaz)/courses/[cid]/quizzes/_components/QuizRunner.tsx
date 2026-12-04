"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import QuestionRenderer from "./QuestionRenderer";
import useQuizTimer, { formatQuizTime } from "../_hooks/useQuizTimer";
import { createAttemptService } from "../_services/attempts";
import { useAccountContext } from "../../../../account/AccountContext";
import type {
  AttemptAnswer,
  QuizAttempt,
  QuizTakePayload,
} from "../_types";

type RunnerState = {
  payload: QuizTakePayload | null;
  latestAttempt: QuizAttempt | null;
  loading: boolean;
  error: string | null;
};

type QuizRunnerProps =
  | {
      courseId: string;
      quizId: string;
      mode: "student";
      editQuestionsHref?: never;
    }
  | {
      courseId: string;
      quizId: string;
      mode: "preview";
      editQuestionsHref: string;
    };

type SubmissionReason = "manual" | "time-expired";

const initialState: RunnerState = {
  payload: null,
  latestAttempt: null,
  loading: true,
  error: null,
};

export default function QuizRunner(props: QuizRunnerProps) {
  const { courseId, quizId, mode } = props;
  const { currentUser } = useAccountContext();
  const attemptService = useMemo(
    () => (currentUser ? createAttemptService() : null),
    [currentUser],
  );
  const [runnerState, setRunnerState] = useState(initialState);
  const [activeAttempt, setActiveAttempt] = useState<QuizAttempt | null>(null);
  const [answers, setAnswers] = useState<Record<string, AttemptAnswer>>({});
  const [result, setResult] = useState<QuizAttempt | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submissionNotice, setSubmissionNotice] = useState<string | null>(null);
  const [accessCode, setAccessCode] = useState("");
  const [previewStartedAt, setPreviewStartedAt] = useState(() =>
    new Date().toISOString(),
  );
  const submissionInFlight = useRef(false);

  useEffect(() => {
    if (!attemptService) return;
    let cancelled = false;

    Promise.all([
      attemptService.getTakeQuiz(courseId, quizId),
      mode === "student"
        ? attemptService.getLatestAttempt(quizId)
        : Promise.resolve(null),
    ])
      .then(([payload, latestAttempt]) => {
        if (!cancelled) {
          setRunnerState({ payload, latestAttempt, loading: false, error: null });
          setActiveAttempt(payload.activeAttempt);
          setAnswers(
            Object.fromEntries(
              (payload.activeAttempt?.answers ?? []).map((answer) => [
                answer.questionId,
                answer,
              ]),
            ),
          );
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setRunnerState({
            payload: null,
            latestAttempt: null,
            loading: false,
            error: error instanceof Error ? error.message : "Unable to load quiz.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [attemptService, courseId, mode, quizId]);

  const answerList = useMemo(() => Object.values(answers), [answers]);
  const activeAttemptId = activeAttempt?._id;

  useEffect(() => {
    if (!attemptService || !activeAttemptId || mode !== "student") return;

    const timer = window.setTimeout(() => {
      attemptService
        .saveAttemptAnswers(activeAttemptId, Object.values(answers))
        .catch((error: unknown) => {
          setActionError(
            error instanceof Error ? error.message : "Unable to save answers.",
          );
        });
    }, 200);

    return () => window.clearTimeout(timer);
  }, [activeAttemptId, answers, attemptService, mode]);

  const updateAnswer = (answer: AttemptAnswer) => {
    setAnswers((current) => ({
      ...current,
      [answer.questionId]: answer,
    }));
  };

  const start = async () => {
    if (!attemptService) return;
    setActionError(null);
    setSubmissionNotice(null);

    try {
      const attempt = await attemptService.startAttempt({
        courseId,
        quizId,
        ...(runnerState.payload?.quiz.accessCodeRequired
          ? { accessCode }
          : {}),
      });
      setActiveAttempt(attempt);
      setResult(null);
      setAnswers(
        Object.fromEntries(
          attempt.answers.map((answer) => [answer.questionId, answer]),
        ),
      );
    } catch (error: unknown) {
      setActionError(
        error instanceof Error ? error.message : "Unable to start quiz.",
      );
    }
  };

  const submit = useCallback(async (reason: SubmissionReason) => {
    if (
      !runnerState.payload ||
      !attemptService ||
      submissionInFlight.current
    ) {
      return;
    }

    submissionInFlight.current = true;
    setActionError(null);
    setSubmitting(true);

    try {
      const submitted =
        mode === "preview"
          ? await attemptService.previewQuiz(quizId, answerList)
          : activeAttempt
            ? await attemptService.submitAttempt(activeAttempt._id, answerList)
            : null;

      if (submitted) {
        setSubmissionNotice(
          reason === "time-expired"
            ? "Time expired. Your answers were submitted automatically."
            : null,
        );
        setResult(submitted);
        setActiveAttempt(null);
        if (mode === "student") {
          const payload = await attemptService.getTakeQuiz(courseId, quizId);
          setRunnerState({
            payload,
            latestAttempt: submitted,
            loading: false,
            error: null,
          });
        }
      }
    } catch (error: unknown) {
      setActionError(
        error instanceof Error ? error.message : "Unable to submit quiz.",
      );
    } finally {
      submissionInFlight.current = false;
      setSubmitting(false);
    }
  }, [
    activeAttempt,
    answerList,
    attemptService,
    courseId,
    mode,
    quizId,
    runnerState.payload,
  ]);

  const handleTimerExpire = useCallback(() => {
    void submit("time-expired");
  }, [submit]);

  const isRunning = mode === "preview" || activeAttempt !== null;
  const timerStartedAt =
    mode === "preview" ? previewStartedAt : (activeAttempt?.startedAt ?? null);
  const timerState = useQuizTimer({
    durationMinutes: runnerState.payload?.quiz.timeLimitMinutes ?? null,
    startedAt: timerStartedAt,
    running: isRunning && result === null,
    onExpire: handleTimerExpire,
  });

  const restartPreview = () => {
    setAnswers({});
    setResult(null);
    setActionError(null);
    setSubmissionNotice(null);
    setPreviewStartedAt(new Date().toISOString());
  };

  if (!currentUser) {
    return (
      <div className="rounded border border-yellow-300 bg-yellow-50 p-4 text-yellow-900">
        Sign in before starting a quiz.
      </div>
    );
  }

  if (mode === "student" && currentUser.role !== "STUDENT") {
    return (
      <div className="rounded border border-yellow-300 bg-yellow-50 p-4 text-yellow-900">
        Student access is required to record a quiz attempt.
      </div>
    );
  }

  if (
    mode === "preview" &&
    currentUser.role !== "FACULTY" &&
    currentUser.role !== "ADMIN"
  ) {
    return (
      <div className="rounded border border-yellow-300 bg-yellow-50 p-4 text-yellow-900">
        Faculty access is required to preview a quiz.
      </div>
    );
  }

  if (runnerState.loading) {
    return <p className="p-4 text-neutral-600">Loading quiz…</p>;
  }

  if (runnerState.error || !runnerState.payload) {
    return (
      <div className="rounded border border-red-300 bg-red-50 p-4 text-red-800">
        {runnerState.error ?? "Unable to load quiz."}
      </div>
    );
  }

  const { quiz, questions, eligibility } = runnerState.payload;
  const visibleResult = result ?? runnerState.latestAttempt;

  return (
    <section id="wd-quiz-runner" className="mx-auto max-w-4xl">
      <header className="mb-5 border-b border-neutral-300 pb-4">
        <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-red-700">
          {mode === "preview" ? "Faculty Preview" : "Student Quiz"}
        </p>
        <h1 className="text-3xl font-bold">{quiz.title}</h1>
        {quiz.description && (
          <div className="mt-2 text-neutral-600 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
            dangerouslySetInnerHTML={{ __html: quiz.description }} />
        )}
        <div className="mt-3 flex flex-wrap gap-4 text-sm text-neutral-700">
          <span>{questions.length} questions</span>
          <span>{quiz.timeLimitMinutes ?? "No"} minute limit</span>
          {timerState.kind === "running" && (
            <span role="timer">
              Time remaining: {formatQuizTime(timerState.secondsRemaining)}
            </span>
          )}
          {timerState.kind === "expired" && <span>Time expired</span>}
          {mode === "student" ? (
            <span>{eligibility.attemptsRemaining} attempts remaining</span>
          ) : (
            <span>Preview submissions are not saved</span>
          )}
          {activeAttempt && <span>Attempt {activeAttempt.attemptNumber} in progress</span>}
        </div>
      </header>

      {actionError && (
        <div className="mb-4 rounded border border-red-300 bg-red-50 p-3 text-red-800">
          {actionError}
        </div>
      )}

      {submissionNotice && (
        <div className="mb-4 rounded border border-blue-300 bg-blue-50 p-3 text-blue-900">
          {submissionNotice}
        </div>
      )}

      {!isRunning && !result && (
        <div className="rounded border border-neutral-300 bg-neutral-50 p-4">
          {visibleResult && (
            <p className="mb-3">
              Last score: <strong>{visibleResult.score}</strong> /{" "}
              {visibleResult.possiblePoints}
            </p>
          )}
          {quiz.accessCodeRequired && (
            <label className="mb-3 block max-w-sm">
              <span className="mb-1 block text-sm font-medium">
                Access code
              </span>
              <input
                type="password"
                value={accessCode}
                onChange={(event) => setAccessCode(event.target.value)}
                autoComplete="off"
                className="w-full rounded border border-neutral-300 px-3 py-2 focus:border-red-600 focus:outline-none"
              />
            </label>
          )}
          <button
            type="button"
            onClick={start}
            disabled={
              !eligibility.canStart ||
              (quiz.accessCodeRequired && accessCode.trim() === "")
            }
            className="rounded bg-red-600 px-4 py-2 font-medium text-white disabled:cursor-not-allowed disabled:bg-neutral-400"
          >
            Take Quiz
          </button>
          {!eligibility.canStart && eligibility.reason && (
            <p className="mt-2 text-sm text-red-700">{eligibility.reason}</p>
          )}
        </div>
      )}

      {isRunning && !result && (
        <div className="space-y-5">
          {questions.map((question, index) => (
            <article
              key={question._id}
              className="rounded border border-neutral-300 bg-white p-5 shadow-sm"
            >
              <div className="mb-3 flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold">
                    {index + 1}. {question.title}
                  </h2>
                  <p className="mt-1 text-neutral-700">{question.prompt}</p>
                </div>
                <span className="shrink-0 text-sm font-medium">
                  {question.points} pts
                </span>
              </div>
              <QuestionRenderer
                question={question}
                answer={answers[question._id]}
                onChange={updateAnswer}
              />
            </article>
          ))}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void submit("manual")}
              disabled={submitting || (mode === "student" && !activeAttempt)}
              className="rounded bg-red-600 px-5 py-2 font-medium text-white disabled:bg-neutral-400"
            >
              {submitting ? "Submitting…" : "Submit Quiz"}
            </button>
          </div>
        </div>
      )}

      {result && (
        <div className="rounded border border-neutral-300 bg-white p-5 shadow-sm">
          <h2 className="text-2xl font-bold">
            {mode === "preview" ? "Preview Result" : "Quiz Result"}
          </h2>
          <p className="mt-2 text-lg">
            Score: <strong>{result.score}</strong> / {result.possiblePoints}
          </p>
          <ul className="mt-4 space-y-2">
            {result.questionResults.map((questionResult, index) => (
              <li
                key={questionResult.questionId}
                className={`rounded border p-3 ${
                  questionResult.correct
                    ? "border-green-300 bg-green-50 text-green-900"
                    : "border-red-300 bg-red-50 text-red-900"
                }`}
              >
                Question {index + 1}: {questionResult.correct ? "Correct" : "Incorrect"}{" "}
                ({questionResult.awardedPoints}/{questionResult.possiblePoints})
              </li>
            ))}
          </ul>
          {mode === "student" && eligibility.canStart && (
            <button
              type="button"
              onClick={start}
              className="mt-5 rounded bg-red-600 px-4 py-2 font-medium text-white"
            >
              Take Quiz Again
            </button>
          )}
          {mode === "student" && !eligibility.canStart && eligibility.reason && (
            <p className="mt-4 text-sm text-red-700">{eligibility.reason}</p>
          )}
          {mode === "preview" && (
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={restartPreview}
                className="rounded border border-red-600 px-4 py-2 font-medium text-red-700"
              >
                Preview Again
              </button>
              <Link
                href={props.editQuestionsHref}
                className="rounded bg-red-600 px-4 py-2 font-medium text-white no-underline"
              >
                Edit Quiz
              </Link>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
