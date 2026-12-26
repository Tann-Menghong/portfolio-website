/** Where a visitor's light or dark choice is remembered. */
export const MODE_KEY = "portfolio-mode";
/** Which announcement a visitor has closed. A new one shows again. */
export const NOTICE_KEY = "portfolio-notice";

const read = (key: string, use: string) => `try{var v=localStorage.getItem("${key}");${use}}catch(e){}`;

/** Runs before the first paint, so what a visitor chose earlier never flashes the other way. */
export function rememberScript({ mode, notice }: { mode: boolean; notice: boolean }): string | null {
  const root = "document.documentElement.dataset";
  const parts = [
    mode && read(MODE_KEY, `if(v==="dark"||v==="light")${root}.mode=v`),
    notice && read(NOTICE_KEY, `if(v)${root}.notice=v`),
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
