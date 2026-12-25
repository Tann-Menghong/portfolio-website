import type { CSSProperties, ReactNode } from "react";

/** Form on one side, the site's own artwork on the other. */
export function AuthFrame({ children, art, artStyle }: { children: ReactNode; art: ReactNode; artStyle?: CSSProperties }) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[minmax(26rem,5fr)_7fr]">
      <div className="order-2 grid content-center bg-panel px-6 py-10 sm:px-12 lg:order-1">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </div>
      <div className="order-1 grid min-h-56 items-center overflow-hidden transition-colors duration-300 lg:order-2" style={artStyle}>
        {art}
      </div>
    </main>
  );
}
