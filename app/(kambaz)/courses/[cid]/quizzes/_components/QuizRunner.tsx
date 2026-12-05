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
  QuizRunnerQuestion,
  QuizRunnerQuiz,
  QuizTakePayload,
} from "../_types";

type RunnerState = {
  payload: QuizTakePayload | null;
  latestAttempt: QuizAttempt | null;
  attemptHistory: QuizAttempt[];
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
  attemptHistory: [],
  loading: true,
  error: null,
};

const hasAnswer = (answer: AttemptAnswer | undefined) => {
  if (answer === undefined) return false;
  if ("textAnswer" in answer) return answer.textAnswer.trim() !== "";
  return true;
};

const answerText = (
  question: QuizRunnerQuestion | undefined,
  answer: AttemptAnswer | null | undefined,
) => {
  if (answer === null || answer === undefined) return "No answer submitted";
  if ("selectedChoiceId" in answer) {
    if (question?.type !== "MULTIPLE_CHOICE") return "Selected answer unavailable";
    return (
      question.choices.find((choice) => choice._id === answer.selectedChoiceId)
        ?.text ?? "Selected answer unavailable"
    );
  }
  if ("booleanAnswer" in answer) {
    return answer.booleanAnswer ? "True" : "False";
  }
  return answer.textAnswer.trim() || "No answer submitted";
};

const formatDateTime = (value: string | null) =>
  value === null
    ? "Not set"
    : new Intl.DateTimeFormat("en-US", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value));

const formatDuration = (attempt: QuizAttempt) => {
  if (attempt.submittedAt === null) return "In progress";
  const milliseconds = Math.max(
    new Date(attempt.submittedAt).getTime() -
      new Date(attempt.startedAt).getTime(),
    0,
  );
  const totalMinutes = Math.floor(milliseconds / 60_000);
  const seconds = Math.floor((milliseconds % 60_000) / 1000);
  return totalMinutes > 0
    ? `${totalMinutes} min ${seconds} sec`
    : `${seconds} sec`;
};

const availabilityText = (quiz: QuizRunnerQuiz) => {
  if (quiz.availableFrom === null && quiz.availableUntil === null) {
    return "Always available";
  }
  if (quiz.availableFrom === null) {
    return `Until ${formatDateTime(quiz.availableUntil)}`;
  }
  if (quiz.availableUntil === null) {
    return `From ${formatDateTime(quiz.availableFrom)}`;
  }
  return `${formatDateTime(quiz.availableFrom)} – ${formatDateTime(
    quiz.availableUntil,
  )}`;
};

const attemptViewState = ({
  quiz,
  questions,
  attempt,
}: {
  quiz: QuizRunnerQuiz;
  questions: QuizRunnerQuestion[];
  attempt: QuizAttempt | null;
}) => {
  const restoredAnswers: Record<string, AttemptAnswer> = Object.fromEntries(
    (attempt?.answers ?? []).map((answer) => [answer.questionId, answer]),
  );
  const firstUnansweredIndex = questions.findIndex(
    (question) => !hasAnswer(restoredAnswers[question._id]),
  );
  const currentQuestionIndex =
    firstUnansweredIndex === -1
      ? Math.max(questions.length - 1, 0)
      : firstUnansweredIndex;
  const lockedQuestionIds = new Set<string>();

  if (quiz.lockQuestionsAfterAnswering) {
    questions.forEach((question, index) => {
      if (!hasAnswer(restoredAnswers[question._id])) return;
      if (!quiz.oneQuestionAtATime || index < currentQuestionIndex) {
        lockedQuestionIds.add(question._id);
      }
    });
  }

  return { restoredAnswers, currentQuestionIndex, lockedQuestionIds };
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
  const [webcamAcknowledged, setWebcamAcknowledged] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [lockedQuestionIds, setLockedQuestionIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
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
      mode === "student"
        ? attemptService.getAttempts(quizId)
        : Promise.resolve([]),
    ])
      .then(([payload, latestAttempt, attemptHistory]) => {
        if (!cancelled) {
          const viewState = attemptViewState({
            quiz: payload.quiz,
            questions: payload.questions,
            attempt: payload.activeAttempt,
          });
          setRunnerState({
            payload,
            latestAttempt,
            attemptHistory,
            loading: false,
            error: null,
          });
          setActiveAttempt(payload.activeAttempt);
          setAnswers(viewState.restoredAnswers);
          setCurrentQuestionIndex(viewState.currentQuestionIndex);
          setLockedQuestionIds(viewState.lockedQuestionIds);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setRunnerState({
            payload: null,
            latestAttempt: null,
            attemptHistory: [],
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
    if (lockedQuestionIds.has(answer.questionId)) return;
    setAnswers((current) => ({
      ...current,
      [answer.questionId]: answer,
    }));
  };

  const commitAnswer = (answer: AttemptAnswer) => {
    const quiz = runnerState.payload?.quiz;
    if (
      !quiz?.lockQuestionsAfterAnswering ||
      quiz.oneQuestionAtATime ||
      !hasAnswer(answer)
    ) {
      return;
    }
    setLockedQuestionIds((current) =>
      new Set(current).add(answer.questionId),
    );
  };

  const start = async () => {
    if (!attemptService || !runnerState.payload) return;
    if (
      runnerState.payload.quiz.webcamRequired &&
      !webcamAcknowledged
    ) {
      setActionError("Acknowledge the webcam requirement before starting.");
      return;
    }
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
      const viewState = attemptViewState({
        quiz: runnerState.payload.quiz,
        questions: runnerState.payload.questions,
        attempt,
      });
      setActiveAttempt(attempt);
      setResult(null);
      setAnswers(viewState.restoredAnswers);
      setCurrentQuestionIndex(viewState.currentQuestionIndex);
      setLockedQuestionIds(viewState.lockedQuestionIds);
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
            attemptHistory: [
              submitted,
              ...runnerState.attemptHistory.filter(
                (attempt) => attempt._id !== submitted._id,
              ),
            ],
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
    runnerState.attemptHistory,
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
    setCurrentQuestionIndex(0);
    setLockedQuestionIds(new Set());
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
  const reviewAttempt =
    result ?? (!isRunning ? runnerState.latestAttempt : null);
  const totalPoints = questions.reduce(
    (sum, question) => sum + question.points,
    0,
  );
  const keptScore = runnerState.attemptHistory.reduce(
    (best, attempt) => Math.max(best, attempt.score ?? 0),
    reviewAttempt?.score ?? 0,
  );
  const answeredCount = questions.filter((question) =>
    hasAnswer(answers[question._id]),
  ).length;
  const unansweredCount = questions.length - answeredCount;
  const currentQuestion = questions[currentQuestionIndex];
  const displayedQuestions = quiz.oneQuestionAtATime
    ? currentQuestion
      ? [{ question: currentQuestion, index: currentQuestionIndex }]
      : []
    : questions.map((question, index) => ({ question, index }));

  const moveToQuestion = (nextIndex: number) => {
    if (
      quiz.lockQuestionsAfterAnswering &&
      currentQuestion &&
      hasAnswer(answers[currentQuestion._id])
    ) {
      setLockedQuestionIds((current) =>
        new Set(current).add(currentQuestion._id),
      );
    }
    setCurrentQuestionIndex(
      Math.min(Math.max(nextIndex, 0), Math.max(questions.length - 1, 0)),
    );
  };

  const requestManualSubmit = () => {
    const warning =
      unansweredCount > 0
        ? `${unansweredCount} question${unansweredCount === 1 ? " is" : "s are"} unanswered. Submit anyway? Submitted answers cannot be changed.`
        : "Submit this quiz? Submitted answers cannot be changed.";
    if (window.confirm(warning)) void submit("manual");
  };

  return (
    <section id="wd-quiz-runner" className="mx-auto max-w-4xl">
      <header className="mb-5 border-b border-neutral-300 pb-4">
        <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-red-700">
          {mode === "preview" ? "Faculty Preview" : "Student Quiz"}
        </p>
        <h1 className="text-3xl font-bold">{quiz.title}</h1>
        <p className="mt-2 text-neutral-600">{quiz.description}</p>
        <dl className="mt-4 grid gap-x-6 gap-y-2 border-y border-neutral-200 py-3 text-sm text-neutral-700 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="font-semibold text-neutral-900">Due</dt>
            <dd>{formatDateTime(quiz.dueAt)}</dd>
          </div>
          <div>
            <dt className="font-semibold text-neutral-900">Points</dt>
            <dd>{totalPoints}</dd>
          </div>
          <div>
            <dt className="font-semibold text-neutral-900">Questions</dt>
            <dd>{questions.length}</dd>
          </div>
          <div>
            <dt className="font-semibold text-neutral-900">Available</dt>
            <dd>{availabilityText(quiz)}</dd>
          </div>
        </dl>
        <div className="mt-3 flex flex-wrap gap-4 text-sm text-neutral-700">
          <span>
            {quiz.timeLimitMinutes === null
              ? "No time limit"
              : `${quiz.timeLimitMinutes} minute limit`}
          </span>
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
          {isRunning && !result && (
            <span>
              Answered {answeredCount} of {questions.length}
            </span>
          )}
          {isRunning && !result && quiz.oneQuestionAtATime && currentQuestion && (
            <span>
              Question {currentQuestionIndex + 1} of {questions.length}
            </span>
          )}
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

      {!isRunning && !reviewAttempt && (
        <div className="rounded border border-neutral-300 bg-neutral-50 p-4">
          {quiz.webcamRequired && (
            <label className="mb-3 flex max-w-xl items-start gap-3 rounded border border-neutral-300 bg-white p-3">
              <input
                type="checkbox"
                checked={webcamAcknowledged}
                onChange={(event) =>
                  setWebcamAcknowledged(event.target.checked)
                }
                className="mt-1 h-4 w-4 accent-red-600"
              />
              <span>
                <span className="block font-medium">Webcam required</span>
                <span className="mt-1 block text-sm text-neutral-600">
                  I understand that this quiz requires a webcam.
                </span>
              </span>
            </label>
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
              (quiz.webcamRequired && !webcamAcknowledged) ||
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
          {displayedQuestions.map(({ question, index }) => (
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
                disabled={lockedQuestionIds.has(question._id)}
                onChange={updateAnswer}
                onCommit={commitAnswer}
              />
              {lockedQuestionIds.has(question._id) && (
                <p className="mt-3 text-sm font-medium text-neutral-600">
                  This answer is locked and cannot be changed.
                </p>
              )}
            </article>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              {quiz.oneQuestionAtATime && currentQuestionIndex > 0 && (
                <button
                  type="button"
                  onClick={() => moveToQuestion(currentQuestionIndex - 1)}
                  className="rounded border border-neutral-400 px-4 py-2 font-medium text-neutral-800"
                >
                  Previous Question
                </button>
              )}
            </div>
            <div>
              {quiz.oneQuestionAtATime &&
              currentQuestionIndex < questions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => moveToQuestion(currentQuestionIndex + 1)}
                  className="rounded bg-red-600 px-5 py-2 font-medium text-white"
                >
                  Next Question
                </button>
              ) : (
                <button
                  type="button"
                  onClick={requestManualSubmit}
                  disabled={submitting || (mode === "student" && !activeAttempt)}
                  className="rounded bg-red-600 px-5 py-2 font-medium text-white disabled:bg-neutral-400"
                >
                  {submitting ? "Submitting…" : "Submit Quiz"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {reviewAttempt && (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <div>
            <section className="rounded border border-neutral-300 bg-white p-5 shadow-sm">
              <h2 className="text-2xl font-bold">
                {mode === "preview" ? "Preview Result" : "Quiz Result"}
              </h2>
              <p className="mt-2 text-lg">
                Score: <strong>{reviewAttempt.score}</strong> /{" "}
                {reviewAttempt.possiblePoints}
              </p>
              {reviewAttempt.submittedAt && (
                <p className="mt-1 text-sm text-neutral-600">
                  Submitted {formatDateTime(reviewAttempt.submittedAt)}
                </p>
              )}
            </section>

            {mode === "student" && runnerState.attemptHistory.length > 0 && (
              <section className="mt-6">
                <h2 className="text-2xl font-bold">Attempt History</h2>
                <div className="mt-3 overflow-x-auto border-y border-neutral-300">
                  <table className="w-full min-w-[34rem] text-left">
                    <thead className="border-b border-neutral-300 text-sm text-neutral-700">
                      <tr>
                        <th className="px-3 py-3 font-semibold">Status</th>
                        <th className="px-3 py-3 font-semibold">Attempt</th>
                        <th className="px-3 py-3 font-semibold">Time</th>
                        <th className="px-3 py-3 font-semibold">Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {runnerState.attemptHistory.map((attempt, index) => (
                        <tr key={attempt._id} className="border-b border-neutral-200 last:border-0">
                          <td className="px-3 py-3 font-medium">
                            {index === 0 ? "Latest" : "Previous"}
                          </td>
                          <td className="px-3 py-3">Attempt {attempt.attemptNumber}</td>
                          <td className="px-3 py-3">{formatDuration(attempt)}</td>
                          <td className="px-3 py-3">
                            {attempt.score} / {attempt.possiblePoints}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {!quiz.showCorrectAnswers && (
              <div className="mt-6 rounded border border-orange-300 bg-orange-50 p-4 text-orange-900">
                Correct answers are not available for this quiz.
              </div>
            )}

            <section className="mt-6 space-y-6" aria-label="Question review">
              {reviewAttempt.questionResults.map((questionResult, index) => {
              const question = questions.find(
                (item) => item._id === questionResult.questionId,
              );
              if (!question) return null;
              return (
                <article
                  key={questionResult.questionId}
                  className="overflow-hidden rounded border border-neutral-300 bg-white shadow-sm"
                >
                  <header className="flex items-center justify-between gap-4 border-b border-neutral-300 bg-neutral-100 px-5 py-4">
                    <h3 className="text-lg font-bold">Question {index + 1}</h3>
                    <span className="font-semibold text-neutral-700">
                      {questionResult.awardedPoints} /{" "}
                      {questionResult.possiblePoints} pts
                    </span>
                  </header>
                  <div className="p-5">
                    <h4 className="font-semibold text-neutral-900">{question.title}</h4>
                    <p className="mt-2 text-neutral-800">{question.prompt}</p>
                    <div className="mt-5">
                      <QuestionRenderer
                        question={question}
                        answer={questionResult.answer ?? undefined}
                        disabled
                        onChange={() => undefined}
                        onCommit={() => undefined}
                      />
                    </div>
                    <div
                      className={`mt-5 rounded border p-3 text-sm ${
                        questionResult.correct
                          ? "border-green-300 bg-green-50 text-green-900"
                          : "border-red-300 bg-red-50 text-red-900"
                      }`}
                    >
                      <p className="font-semibold">
                        {questionResult.correct ? "Correct" : "Incorrect"}
                      </p>
                      <p className="mt-1">
                        Your answer: {answerText(question, questionResult.answer)}
                      </p>
                      {quiz.showCorrectAnswers && questionResult.correctAnswer && (
                        <p className="mt-1">
                          Correct answer:{" "}
                          {answerText(question, questionResult.correctAnswer)}
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
              })}
            </section>

            <div className="mt-6">
              {mode === "student" &&
                eligibility.canStart &&
                quiz.webcamRequired && (
                  <label className="mb-3 flex max-w-xl items-start gap-3 rounded border border-neutral-300 bg-neutral-50 p-3">
                    <input
                      type="checkbox"
                      checked={webcamAcknowledged}
                      onChange={(event) =>
                        setWebcamAcknowledged(event.target.checked)
                      }
                      className="mt-1 h-4 w-4 accent-red-600"
                    />
                    <span className="text-sm">
                      I understand that this quiz requires a webcam.
                    </span>
                  </label>
                )}
              {mode === "student" && eligibility.canStart && (
                <button
                  type="button"
                  onClick={start}
                  disabled={quiz.webcamRequired && !webcamAcknowledged}
                  className="rounded bg-red-600 px-4 py-2 font-medium text-white disabled:cursor-not-allowed disabled:bg-neutral-400"
                >
                  Take Quiz Again
                </button>
              )}
              {mode === "student" && !eligibility.canStart && eligibility.reason && (
                <p className="text-sm font-medium text-red-700">{eligibility.reason}</p>
              )}
              {mode === "preview" && (
                <div className="flex flex-wrap gap-3">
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
          </div>

          <aside className="rounded border border-neutral-300 bg-white p-5 shadow-sm lg:sticky lg:top-4">
            <h2 className="border-b border-neutral-300 pb-3 text-xl font-bold">
              Submission Details
            </h2>
            <dl className="divide-y divide-neutral-200">
              <div className="py-3">
                <dt className="text-sm font-semibold text-neutral-700">Time</dt>
                <dd className="mt-1">{formatDuration(reviewAttempt)}</dd>
              </div>
              <div className="py-3">
                <dt className="text-sm font-semibold text-neutral-700">
                  Current Score
                </dt>
                <dd className="mt-1">
                  {reviewAttempt.score} / {reviewAttempt.possiblePoints}
                </dd>
              </div>
              <div className="py-3">
                <dt className="text-sm font-semibold text-neutral-700">
                  Kept Score
                </dt>
                <dd className="mt-1">
                  {keptScore} / {reviewAttempt.possiblePoints}
                </dd>
              </div>
              <div className="py-3">
                <dt className="text-sm font-semibold text-neutral-700">
                  Submitted
                </dt>
                <dd className="mt-1">{formatDateTime(reviewAttempt.submittedAt)}</dd>
              </div>
            </dl>
          </aside>
        </div>
      )}
    </section>
  );
}
