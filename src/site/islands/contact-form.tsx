"use client";

import { useActionState, useEffect, useRef } from "react";
import type { Labels } from "@/lib/content/site";
import { sendMessage, type ContactState } from "@/server/actions/contact";

export function ContactForm({ labels, askSubject, preview }: { labels: Labels; askSubject: boolean; preview?: boolean }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendMessage, { status: "idle" });
  const notice = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state.status !== "idle") notice.current?.focus();
  }, [state]);

  if (state.status === "sent") {
    return (
      <p ref={notice} className="form-sent" role="status" tabIndex={-1}>
        {labels.formSent}
      </p>
    );
  }

  const problem = { idle: "", missing: labels.formMissing, limited: labels.formLimited, failed: labels.formFailed }[state.status];
  const values = state.values;

  return (
    <form className="form" action={preview ? undefined : action} onSubmit={preview ? (e) => e.preventDefault() : undefined}>
      {problem && (
        <p ref={notice} className="form-problem" role="alert" tabIndex={-1}>
          {problem}
        </p>
      )}
      <label>
        <span>{labels.formName}</span>
        <input name="name" autoComplete="name" required maxLength={120} defaultValue={values?.name} />
      </label>
      <label>
        <span>{labels.formEmail}</span>
        <input name="email" type="email" autoComplete="email" required maxLength={200} defaultValue={values?.email} />
      </label>
      {askSubject && (
        <label className="wide">
          <span>{labels.formSubject}</span>
          <input name="subject" maxLength={200} defaultValue={values?.subject} />
        </label>
      )}
      <label className="wide">
        <span>{labels.formMessage}</span>
        <textarea name="message" rows={6} required maxLength={8000} defaultValue={values?.message} />
      </label>
      <div className="trap" aria-hidden="true">
        <label>
          Leave this empty
          <input name="company-website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <button type="submit" className="btn" disabled={pending}>
        {pending ? labels.formSending : labels.formSend}
      </button>
    </form>
  );
}
