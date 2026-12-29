"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import type { Labels } from "@/lib/content/site";
import { askable, inputName, labelOf, optionsOf, type AnswerProblem, type Question } from "@/lib/forms";
import { safeHref } from "@/lib/text";
import { sendForm, type FormState } from "@/server/actions/contact";

type Props = {
  /** The id of its section, which is where the server looks up the questions. */
  id: string;
  questions: Question[];
  button: string;
  thanks: string;
  labels: Labels;
  preview?: boolean;
};

const INPUTS = {
  name: { autoComplete: "name" },
  email: { type: "email", autoComplete: "email" },
  text: {},
  phone: { type: "tel", autoComplete: "tel" },
  // Not the browser's own kind of field, which refuses "example.com".
  url: { inputMode: "url", autoComplete: "url", autoCapitalize: "none" },
  number: { type: "number", step: "any" },
  date: { type: "date" },
} as const;

/** A form with questions of the owner's own. */
export function QuestionForm({ id, questions, button, thanks, labels, preview }: Props) {
  const [state, action, pending] = useActionState<FormState, FormData>(sendForm, { status: "idle" });
  const form = useRef<HTMLFormElement>(null);
  const notice = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state.status === "idle") return;
    const first = form.current?.querySelector<HTMLElement>("[data-problem] :is(input, select, textarea)");
    (first ?? notice.current)?.focus();
  }, [state]);

  if (state.status === "sent") {
    return (
      <p ref={notice} className="form-sent" role="status" tabIndex={-1}>
        {thanks || labels.formSent}
      </p>
    );
  }

  const problem = { idle: "", check: labels.formCheck, limited: labels.formLimited, failed: labels.formFailed }[state.status];
  return (
    <form ref={form} className="form" action={preview ? undefined : action} onSubmit={preview ? (e) => e.preventDefault() : undefined}>
      {problem && (
        <p ref={notice} className="form-problem" role="alert" tabIndex={-1}>
          {problem}
        </p>
      )}
      <input type="hidden" name="form" value={id} />
      {(preview ? questions : askable(questions)).map((item) => (
        <Asked key={item.id} item={item} labels={labels} values={state.values?.[item.id]} problem={state.problems?.[item.id]} preview={preview} />
      ))}
      <div className="trap" aria-hidden="true">
        <label>
          Leave this empty
          <input name="company-website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <button type="submit" className="btn" disabled={pending}>
        <span {...(preview ? { "data-field": "button", "data-words": "button" } : {})}>{pending ? labels.formSending : button}</span>
      </button>
    </form>
  );
}

function Asked({ item, labels, values, problem, preview }: { item: Question; labels: Labels; values?: string[]; problem?: AnswerProblem; preview?: boolean }) {
  const ids = useId();
  const { kind, required, help } = item;
  const mark = { "data-problem": problem, ...(preview ? { "data-field": "questions", "data-item": item.id } : {}) };
  const words = (path: string) => (preview ? { "data-words": path } : {});
  // Without words of its own, a question goes by its kind, which can't be edited on the page.
  const text = <span {...(item.label.trim() ? words("label") : {})}>{labelOf(item)}</span>;

  if (kind === "title") {
    return (
      <div className="wide form-title" {...mark}>
        <h3>{text}</h3>
        {help && <p {...words("help")}>{help}</p>}
      </div>
    );
  }

  const label = (
    <>
      {text}
      {!required && <small> ({labels.formOptional})</small>}
    </>
  );
  const about = [help && `${ids}help`, problem && `${ids}problem`].filter(Boolean).join(" ") || undefined;
  const notes = (
    <>
      {help && (
        <p id={`${ids}help`} className="field-help" {...words("help")}>
          {help}
        </p>
      )}
      {problem && (
        <p id={`${ids}problem`} className="field-problem">
          {problem === "missing" ? labels.formRequired : labels.formInvalid}
        </p>
      )}
    </>
  );
  const name = inputName(item);
  const invalid = problem ? true : undefined;
  const className = item.half && kind !== "long" ? "field" : "field wide";

  if (kind === "agree") {
    const href = safeHref(item.link.href);
    return (
      <div className={className} {...mark}>
        <label className="option">
          <input type="checkbox" name={name} value="yes" required={required} defaultChecked={Boolean(values?.length)} aria-describedby={about} aria-invalid={invalid} />
          <span>
            {label}
            {item.link.label && href && (
              <>
                {" "}
                <a href={href} target="_blank" rel="noopener">
                  {item.link.label}
                </a>
              </>
            )}
          </span>
        </label>
        {notes}
      </div>
    );
  }

  if (kind === "radio" || kind === "checks") {
    return (
      <fieldset
        className={className}
        {...(kind === "radio" && { role: "radiogroup", "aria-invalid": invalid, "aria-required": required })}
        aria-describedby={about}
        {...mark}
      >
        <legend>{label}</legend>
        {notes}
        {optionsOf(item).map((option) => (
          <label key={option} className="option">
            <input
              type={kind === "radio" ? "radio" : "checkbox"}
              name={name}
              value={option}
              required={kind === "radio" && required}
              defaultChecked={values?.includes(option)}
              aria-invalid={kind === "checks" ? invalid : undefined}
            />
            <span>{option}</span>
          </label>
        ))}
      </fieldset>
    );
  }

  const control = { id: `${ids}input`, name, required, defaultValue: values?.[0], "aria-describedby": about, "aria-invalid": invalid };
  return (
    <div className={className} {...mark}>
      <label htmlFor={`${ids}input`}>{label}</label>
      {notes}
      {kind === "long" ? (
        <textarea rows={6} maxLength={8000} {...control} />
      ) : kind === "select" ? (
        <span className="select">
          {/* A menu only takes its starting value when it's new. */}
          <select key={values?.[0]} {...control} defaultValue={values?.[0] ?? ""}>
            <option value="" disabled={required}>
              {labels.formChoose}
            </option>
            {optionsOf(item).map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </span>
      ) : (
        <input maxLength={500} {...INPUTS[kind]} {...control} />
      )}
    </div>
  );
}
