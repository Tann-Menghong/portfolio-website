/** Where a visitor's light or dark choice is remembered. */
export const MODE_KEY = "portfolio-mode";
/** Which announcement a visitor has closed. A new one shows again. */
export const NOTICE_KEY = "portfolio-notice";

/** Set once someone has entered a page's password. The key itself is in a cookie no script can read. */
export const KNOWN_COOKIE = "portfolio_known";

const read = (key: string, use: string) => `try{var v=localStorage.getItem("${key}");${use}}catch(e){}`;

/** Runs before the first paint, so what a visitor chose earlier never flashes the other way. */
export function rememberScript({ mode, notice, locks }: { mode: boolean; notice: boolean; locks: boolean }): string | null {
  const root = "document.documentElement.dataset";
  const parts = [
    mode && read(MODE_KEY, `if(v==="dark"||v==="light")${root}.mode=v`),
    notice && read(NOTICE_KEY, `if(v)${root}.notice=v`),
    // Whoever has been let in before, or runs the site, doesn't see the box for the password at all.
    locks && `if(/(^|; )(${KNOWN_COOKIE}|portfolio_owner)=1/.test(document.cookie))${root}.known=""`,
  ].filter(Boolean);
  return parts.length ? parts.join(";") : null;
}

export function recall(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    // Private windows may refuse storage.
    return null;
  }
}

export function remember(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The choice still applies to this page.
  }
}
