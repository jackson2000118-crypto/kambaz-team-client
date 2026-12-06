import { useEffect, useState, type SubmitEvent } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { FaBold, FaItalic, FaListOl, FaListUl } from "react-icons/fa";
import {
  questionTypes,
  type AnswerSettings,
  type Option,
  type Question,
  type QuestionDraft,
  type QuestionType,
} from "./client";

type FormAnswers = Exclude<AnswerSettings, { type: "fill-in-the-blank" }> | {
  type: "fill-in-the-blank";
  answers: Option[];
  ignoreCase: boolean;
};

const field = "w-full rounded border border-neutral-300 bg-white px-3 py-2";
const smallButton = "rounded border border-neutral-300 bg-white px-3 py-1.5 text-sm disabled:opacity-50";
const toolbarButton = "rounded p-2 aria-pressed:bg-neutral-200 disabled:opacity-50";

function initialAnswers(type: QuestionType, question?: Question): FormAnswers {
  switch (type) {
    case "multiple-choice":
      return {
        type,
        options: question?.type === type ? question.options : [
          { id: "option-a", text: "" },
          { id: "option-b", text: "" },
        ],
        correctOptionId: question?.type === type ? question.correctOptionId : "",
      };
    case "true-false":
      return { type, correctAnswer: question?.type === type ? question.correctAnswer : true };
    case "fill-in-the-blank":
      return {
        type,
        answers: question?.type === type
          ? question.acceptedAnswers.map((text, index) => ({ id: `answer-${index}`, text }))
          : [{ id: "answer-0", text: "" }],
        ignoreCase: question?.type === type ? question.ignoreCase : false,
      };
  }
}

type Props = {
  question?: Question;
  busy: boolean;
  onCancel: () => void;
  onSave: (draft: QuestionDraft) => void;
};

export default function QuestionForm({ question, busy, onCancel, onSave }: Props) {
  const [title, setTitle] = useState(question?.title ?? "");
  const [points, setPoints] = useState(String(question?.points ?? 1));
  const [answers, setAnswers] = useState(() => initialAnswers(question?.type ?? "multiple-choice", question));
  const [promptError, setPromptError] = useState("");

  const editor = useEditor({
    extensions: [StarterKit],
    content: question?.prompt ?? "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-label": "Question prompt",
        "aria-multiline": "true",
        class: "min-h-28 px-3 py-2 outline-none [&_ol]:list-decimal [&_ul]:list-disc [&_ol]:pl-6 [&_ul]:pl-6",
      },
    },
  });

  const formatting = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive("bold") ?? false,
      italic: editor?.isActive("italic") ?? false,
      bullets: editor?.isActive("bulletList") ?? false,
      numbering: editor?.isActive("orderedList") ?? false,
    }),
  });

  useEffect(() => {
    editor?.setEditable(!busy, false);
  }, [editor, busy]);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || editor.isEmpty) {
      setPromptError("Enter a question prompt.");
      editor?.commands.focus();
      return;
    }

    setPromptError("");
    const settings: AnswerSettings = answers.type === "fill-in-the-blank"
      ? {
          type: answers.type,
          acceptedAnswers: answers.answers.map(({ text }) => text),
          ignoreCase: answers.ignoreCase,
        }
      : answers;
    onSave({ ...settings, title, points: Number(points), prompt: editor.getHTML() });
  }

  return (
    <form onSubmit={submit} className="rounded border border-neutral-300 bg-neutral-50 p-4">
      <fieldset className="grid gap-4" disabled={busy}>
        <legend className="mb-3 text-lg font-semibold">
          {question ? "Edit Question" : "New Question"}
        </legend>

        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
          <label className="grid gap-1 font-medium">
            Title
            <input required value={title} onChange={(event) => setTitle(event.target.value)} className={field} />
          </label>
          <label className="grid gap-1 font-medium">
            Points
            <input required min="0" step="any" type="number" value={points}
              onChange={(event) => setPoints(event.target.value)} className={field} />
          </label>
        </div>

        <label className="grid gap-1 font-medium">
          Question Type
          <select value={answers.type}
            onChange={(event) => setAnswers(initialAnswers(event.target.value as QuestionType))}
            className={field}>
            {Object.entries(questionTypes).map(([type, name]) => (
              <option key={type} value={type}>{name}</option>
            ))}
          </select>
        </label>

        <div>
          <p className="mb-1 font-medium">Question Prompt</p>
          <div className="rounded border border-neutral-300 bg-white focus-within:ring-2 focus-within:ring-neutral-400">
            <div className="flex gap-1 border-b border-neutral-200 p-1" role="group" aria-label="Text formatting">
              <button type="button" className={toolbarButton} aria-label="Bold" aria-pressed={formatting?.bold}
                disabled={!editor} onClick={() => editor?.chain().focus().toggleBold().run()}><FaBold /></button>
              <button type="button" className={toolbarButton} aria-label="Italic" aria-pressed={formatting?.italic}
                disabled={!editor} onClick={() => editor?.chain().focus().toggleItalic().run()}><FaItalic /></button>
              <button type="button" className={toolbarButton} aria-label="Bulleted list" aria-pressed={formatting?.bullets}
                disabled={!editor} onClick={() => editor?.chain().focus().toggleBulletList().run()}><FaListUl /></button>
              <button type="button" className={toolbarButton} aria-label="Numbered list" aria-pressed={formatting?.numbering}
                disabled={!editor} onClick={() => editor?.chain().focus().toggleOrderedList().run()}><FaListOl /></button>
            </div>
            <EditorContent editor={editor} />
          </div>
          {promptError && <p className="mt-1 text-sm text-red-700" role="alert">{promptError}</p>}
        </div>

        {answers.type === "multiple-choice" && (
          <fieldset className="grid gap-2">
            <legend className="mb-1 font-medium">Answer Options</legend>
            {answers.options.map(({ id, text }, index) => (
              <div key={id} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                <label className="flex items-center gap-1">
                  <input type="radio" name="correct-option" required checked={answers.correctOptionId === id}
                    onChange={() => setAnswers({ ...answers, correctOptionId: id })} />
                  <span aria-hidden="true">Correct</span>
                  <span className="sr-only">Correct answer for option {index + 1}</span>
                </label>
                <input required aria-label={`Option ${index + 1}`} value={text}
                  onChange={(event) => setAnswers({
                    ...answers,
                    options: answers.options.map((option) => option.id === id
                      ? { ...option, text: event.target.value }
                      : option),
                  })} className={`${field} min-w-0 flex-1`} />
                <button type="button" className={smallButton} aria-label={`Remove option ${index + 1}`}
                  disabled={answers.options.length <= 2} onClick={() => setAnswers({
                    ...answers,
                    options: answers.options.filter((option) => option.id !== id),
                    correctOptionId: answers.correctOptionId === id ? "" : answers.correctOptionId,
                  })}>Remove</button>
              </div>
            ))}
            <button type="button" className={`${smallButton} justify-self-start`}
              onClick={() => setAnswers({
                ...answers,
                options: [...answers.options, { id: crypto.randomUUID(), text: "" }],
              })}>Add Option</button>
          </fieldset>
        )}

        {answers.type === "true-false" && (
          <fieldset className="flex gap-4">
            <legend className="mb-2 font-medium">Correct Answer</legend>
            {[true, false].map((value) => (
              <label key={String(value)} className="flex items-center gap-2">
                <input type="radio" name="true-false-answer" checked={answers.correctAnswer === value}
                  onChange={() => setAnswers({ ...answers, correctAnswer: value })} />
                {value ? "True" : "False"}
              </label>
            ))}
          </fieldset>
        )}

        {answers.type === "fill-in-the-blank" && (
          <fieldset className="grid gap-2">
            <legend className="mb-1 font-medium">Accepted Answers</legend>
            {answers.answers.map(({ id, text }, index) => (
              <div key={id} className="flex gap-2">
                <input required aria-label={`Accepted answer ${index + 1}`} value={text}
                  onChange={(event) => setAnswers({
                    ...answers,
                    answers: answers.answers.map((answer) => answer.id === id
                      ? { ...answer, text: event.target.value }
                      : answer),
                  })} className={field} />
                <button type="button" className={smallButton} aria-label={`Remove accepted answer ${index + 1}`}
                  disabled={answers.answers.length <= 1} onClick={() => setAnswers({
                    ...answers, answers: answers.answers.filter((answer) => answer.id !== id),
                  })}>Remove</button>
              </div>
            ))}
            <button type="button" className={`${smallButton} justify-self-start`}
              onClick={() => setAnswers({
                ...answers, answers: [...answers.answers, { id: crypto.randomUUID(), text: "" }],
              })}>Add Accepted Answer</button>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={answers.ignoreCase}
                onChange={(event) => setAnswers({ ...answers, ignoreCase: event.target.checked })} />
              Ignore case
            </label>
          </fieldset>
        )}

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className={smallButton}>Cancel</button>
          <button type="submit" disabled={!editor}
            className="rounded bg-red-700 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
            {busy ? "Saving…" : "Save Question"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
