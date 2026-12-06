import QuizRunner from "../../_components/QuizRunner";

export default async function PreviewQuizPage({
  params,
}: {
  params: Promise<{ cid: string; qid: string }>;
}) {
  const { cid, qid } = await params;

  return (
    <QuizRunner
      courseId={cid}
      quizId={qid}
      mode="preview"
      editQuestionsHref={`/courses/${cid}/quizzes/${qid}/edit?tab=questions`}
    />
  );
}
