export default function QuestionPrompt({ html }: { html: string }) {
  // The API sanitizes live and historical prompts before returning them.
  return (
    <div
      className="mt-1 break-words text-neutral-800 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
