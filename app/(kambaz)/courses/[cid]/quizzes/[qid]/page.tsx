"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { getQuiz, quizError, type Quiz } from "../client";
import { buttonClass, formatQuizDate, primaryButtonClass, quizAvailability } from "../quizDisplay";

const yesNo = (value: boolean) => value ? "Yes" : "No";

export default function QuizDetailsPage() {
  const { cid, qid } = useParams<{ cid: string; qid: string }>();
  return <QuizDetails key={`${cid}/${qid}`} courseId={cid} quizId={qid} />;
}

function QuizDetails({ courseId, quizId }: { courseId: string; quizId: string }) {
  const [quiz, setQuiz] = useState<Quiz>();
  const [error, setError] = useState("");
  const [now] = useState(() => Date.now());
  const listPath = `/courses/${encodeURIComponent(courseId)}/quizzes`;
  const quizPath = `${listPath}/${encodeURIComponent(quizId)}`;

  useEffect(() => {
    let active = true;
    getQuiz(courseId, quizId).then(
      (result) => { if (active) setQuiz(result); },
      (cause) => { if (active) setError(quizError(cause, "Unable to load quiz details.")); },
    );
    return () => { active = false; };
  }, [courseId, quizId]);

  if (error) return <><Link href={listPath}>All quizzes</Link><p role="alert" className="mt-3 text-red-800">{error}</p></>;
  if (!quiz) return <p role="status">Loading quiz…</p>;

  const availability = quizAvailability(quiz, now);
  const attemptLimit = quiz.multipleAttempts ? quiz.maxAttempts : 1;
  const attemptsUsed = quiz.latestAttempt?.attemptNumber ?? 0;
  const settings = [
    ["Quiz Type", quiz.quizType],
    ["Points", quiz.totalPoints],
    ["Questions", quiz.questionCount],
    ["Assignment Group", quiz.assignmentGroup],
    ["Shuffle Answers", yesNo(quiz.shuffleAnswers)],
    ["Time Limit", quiz.timeLimitMinutes === null ? "No limit" : `${quiz.timeLimitMinutes} minutes`],
    ["Multiple Attempts", yesNo(quiz.multipleAttempts)],
    ["Allowed Attempts", attemptLimit],
    ["Show Correct Answers", quiz.showCorrectAnswers && quiz.showCorrectAnswersAt
      ? `From ${formatQuizDate(quiz.showCorrectAnswersAt)}` : yesNo(quiz.showCorrectAnswers)],
    ["Access Code", quiz.accessCode ?? "—"],
    ["One Question at a Time", yesNo(quiz.oneQuestionAtATime)],
    ["Webcam Required", yesNo(quiz.webcamRequired)],
    ["Lock Questions After Answering", yesNo(quiz.lockQuestionsAfterAnswering)],
  ];
  const dates = [
    ["Due", formatQuizDate(quiz.dueAt)],
    ["Available From", formatQuizDate(quiz.availableFrom)],
    ["Available Until", formatQuizDate(quiz.availableUntil)],
  ];

  return (
    <section className="max-w-4xl">
      <Link href={listPath} className="text-sm text-red-800 hover:underline">All quizzes</Link>
      <header className="mt-3 flex flex-wrap items-start justify-between gap-3 border-b border-neutral-200 pb-4">
        <div>
          <h1 className="text-2xl font-semibold">{quiz.title}</h1>
          <p className="mt-1 text-sm text-neutral-600">{availability}</p>
        </div>
        {quiz.canManage && (
          <div className="flex gap-2">
            <Link className={buttonClass} href={`${quizPath}/preview`}>Preview</Link>
            <Link className={primaryButtonClass} href={`${quizPath}/edit`}>Edit</Link>
          </div>
        )}
      </header>
      {quiz.description && (
        <div className="my-4 leading-relaxed [&_a]:text-red-800 [&_a]:underline [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
          dangerouslySetInnerHTML={{ __html: quiz.description }} />
      )}
      <dl className="my-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-[14rem_1fr]">
        {(quiz.canManage ? [...settings, ...dates] : [...settings.slice(1, 3), ...dates]).map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="font-medium text-neutral-700">{label}</dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>
      {!quiz.canManage && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {availability === "Available" && attemptsUsed < attemptLimit && (
            <Link href={`${quizPath}/take`} className={primaryButtonClass}>Take Quiz</Link>
          )}
          {quiz.latestAttempt?.score != null && (
            <>
              <Link href={`${quizPath}/take`} className={buttonClass}>View Results</Link>
              <span className="text-sm text-neutral-700">Latest score {quiz.latestAttempt.score}/{quiz.latestAttempt.possiblePoints}</span>
            </>
          )}
          {quiz.accessCodeRequired && <span className="text-sm text-neutral-600">Access code required</span>}
        </div>
      )}
    </section>
  );
}
