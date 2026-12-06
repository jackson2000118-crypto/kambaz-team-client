import QuizEditor from "./QuizEditor";

export default async function EditQuizPage({
  params, searchParams,
}: {
  params: Promise<{ cid: string; qid: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { cid, qid } = await params;
  const { tab } = await searchParams;
  return <QuizEditor key={`${cid}/${qid}/${tab}`} courseId={cid} quizId={qid}
    initialTab={tab === "questions" ? "questions" : "details"} />;
}
