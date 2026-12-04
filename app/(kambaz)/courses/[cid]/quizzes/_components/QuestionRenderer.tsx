import type { AttemptAnswer, QuizRunnerQuestion } from "../_types";

export default function QuestionRenderer({
  question,
  answer,
  disabled = false,
  onChange,
}: {
  question: QuizRunnerQuestion;
  answer: AttemptAnswer | undefined;
  disabled?: boolean;
  onChange: (answer: AttemptAnswer) => void;
}) {
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="sr-only">{question.title}</legend>

      {question.type === "MULTIPLE_CHOICE" &&
        question.choices?.map((choice) => (
          <label
            key={choice._id}
            className="flex cursor-pointer items-center gap-3 rounded border border-neutral-300 p-3 hover:bg-neutral-50"
          >
            <input
              type="radio"
              name={question._id}
              value={choice._id}
              checked={
                answer !== undefined &&
                "selectedChoiceId" in answer &&
                answer.selectedChoiceId === choice._id
              }
              onChange={() =>
                onChange({
                  questionId: question._id,
                  selectedChoiceId: choice._id,
                })
              }
            />
            <span>{choice.text}</span>
          </label>
        ))}

      {question.type === "TRUE_FALSE" &&
        [true, false].map((value) => (
          <label
            key={String(value)}
            className="flex cursor-pointer items-center gap-3 rounded border border-neutral-300 p-3 hover:bg-neutral-50"
          >
            <input
              type="radio"
              name={question._id}
              checked={
                answer !== undefined &&
                "booleanAnswer" in answer &&
                answer.booleanAnswer === value
              }
              onChange={() =>
                onChange({ questionId: question._id, booleanAnswer: value })
              }
            />
            <span>{value ? "True" : "False"}</span>
          </label>
        ))}

      {question.type === "FILL_IN_BLANK" && (
        <label className="block">
          <span className="sr-only">Answer for {question.title}</span>
          <input
            type="text"
            value={
              answer !== undefined && "textAnswer" in answer
                ? answer.textAnswer
                : ""
            }
            onChange={(event) =>
              onChange({
                questionId: question._id,
                textAnswer: event.target.value,
              })
            }
            placeholder="Enter your answer"
            className="w-full rounded border border-neutral-300 px-3 py-2 focus:border-red-600 focus:outline-none"
          />
        </label>
      )}
    </fieldset>
  );
}
