"use client";

import { useEffect } from "react";

/** Shown inside the site's own header and footer when one page fails to load. */
export default function SiteError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <div className="missing">
      <div className="missing-text">
        <h1 className="display">This page didn&apos;t load</h1>
        <p className="lead">Something went wrong on our side. Trying again usually helps.</p>
        <button type="button" className="btn" onClick={() => retry()}>
          Try again
        </button>
      </div>
    </div>
  );
}
