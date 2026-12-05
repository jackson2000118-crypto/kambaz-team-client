import type { AttemptAnswer, QuizRunnerQuestion } from "../_types";

export default function QuestionRenderer({
  question,
  answer,
  disabled = false,
  onChange,
  onCommit,
}: {
  question: QuizRunnerQuestion;
  answer: AttemptAnswer | undefined;
  disabled?: boolean;
  onChange: (answer: AttemptAnswer) => void;
  onCommit: (answer: AttemptAnswer) => void;
}) {
  return (
    <fieldset disabled={disabled} className="space-y-3">
      <legend className="sr-only">{question.title}</legend>

      {question.type === "MULTIPLE_CHOICE" &&
        question.choices.map((choice) => (
          <label
            key={choice._id}
            className={`flex items-center gap-3 rounded border border-neutral-300 p-3 ${
              disabled
                ? "cursor-not-allowed bg-neutral-100 text-neutral-500"
                : "cursor-pointer hover:bg-neutral-50"
            }`}
          >
            <input
              type="radio"
              name={question._id}
              value={choice._id}
              readOnly
              checked={
                answer !== undefined &&
                "selectedChoiceId" in answer &&
                answer.selectedChoiceId === choice._id
              }
              onClick={() => {
                const nextAnswer: AttemptAnswer = {
                  questionId: question._id,
                  selectedChoiceId: choice._id,
                };
                onChange(nextAnswer);
                onCommit(nextAnswer);
              }}
            />
            <span>{choice.text}</span>
          </label>
        ))}

      {question.type === "TRUE_FALSE" &&
        [true, false].map((value) => (
          <label
            key={String(value)}
            className={`flex items-center gap-3 rounded border border-neutral-300 p-3 ${
              disabled
                ? "cursor-not-allowed bg-neutral-100 text-neutral-500"
                : "cursor-pointer hover:bg-neutral-50"
            }`}
          >
            <input
              type="radio"
              name={question._id}
              readOnly
              checked={
                answer !== undefined &&
                "booleanAnswer" in answer &&
                answer.booleanAnswer === value
              }
              onClick={() => {
                const nextAnswer: AttemptAnswer = {
                  questionId: question._id,
                  booleanAnswer: value,
                };
                onChange(nextAnswer);
                onCommit(nextAnswer);
              }}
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
            onBlur={() => {
              if (answer !== undefined && "textAnswer" in answer) {
                onCommit(answer);
              }
            }}
            placeholder="Enter your answer"
            className="w-full rounded border border-neutral-300 px-3 py-2 focus:border-red-600 focus:outline-none disabled:cursor-not-allowed disabled:bg-neutral-100 disabled:text-neutral-500"
          />
        </label>
      )}
    </fieldset>
  );
}
