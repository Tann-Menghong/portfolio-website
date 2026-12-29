"use client";

import { startTransition, useActionState, useEffect, useId, useRef, type ReactNode } from "react";
import type { Labels } from "@/lib/content/site";
import { decoded } from "@/lib/text";
import { open, type Lockable, type Opened } from "@/server/actions/unlock";
import { KNOWN_COOKIE } from "../remember";

const isKnown = () => new RegExp(`(^|; )(${KNOWN_COOKIE}|portfolio_owner)=1`).test(document.cookie);

/**
 * Stands in for a page until its password has been entered. What the page holds isn't
 * hidden here: it is not on this page at all, and only arrives once the server agrees.
 */
export function Locked({ kind, id, labels, before, after }: { kind: Lockable; id: string; labels: Labels; before: ReactNode; after?: ReactNode }) {
  const [state, submit, pending] = useActionState<Opened, FormData>(open, null);
  const form = useRef<HTMLFormElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const typed = useRef(false);
  const problemId = useId();
  const content = state && "content" in state ? state.content : null;
  const problem = state && "problem" in state ? state.problem : "ask";

  // Someone who has been here before is let in without asking again.
  useEffect(() => {
    const box = form.current;
    if (box && isKnown()) startTransition(() => submit(new FormData(box)));
  }, [submit]);

  useEffect(() => {
    if (problem !== "ask") field.current?.focus();
  }, [state, problem]);

  const opened = content !== null;
  useEffect(() => {
    if (!opened) return;
    document.documentElement.dataset.known = "";
    if (typed.current) document.getElementById("content")?.focus();
    const target = location.hash && document.getElementById(decoded(location.hash.slice(1)));
    if (target) target.scrollIntoView();
  }, [opened]);

  if (opened) return content;

  const says = { ask: "", wrong: labels.wrongPassword, limited: labels.unlockLimited, failed: labels.unlockFailed }[problem];
  return (
    <article className="entry locked" data-asks={state ? "" : undefined}>
      {before}
      <noscript>
        <style>{".locked-form { display: none }"}</style>
        <p>{labels.unlockScript}</p>
      </noscript>
      <form
        ref={form}
        className="form locked-form"
        // Not the action itself, which a browser could then use without scripts: it answers with content only this page can show.
        action={(data) => {
          typed.current = true;
          submit(data);
        }}
      >
        <input type="hidden" name="kind" value={kind} />
        <input type="hidden" name="id" value={id} />
        <p className="wide">{labels.locked}</p>
        <label>
          <span>{labels.password}</span>
          <input ref={field} type="password" name="password" required maxLength={200} autoComplete="off" aria-invalid={says ? true : undefined} aria-describedby={problemId} />
        </label>
        <button type="submit" className="btn" disabled={pending}>
          {pending ? labels.unlocking : labels.unlock}
        </button>
        <p id={problemId} className="form-problem wide" role="alert">
          {!pending && says}
        </p>
      </form>
      {after}
    </article>
  );
}
