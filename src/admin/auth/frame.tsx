import type { CSSProperties, ReactNode } from "react";

/** Form on one side, the site's own artwork on the other. Phones get the artwork as a band above the form. */
export function AuthFrame({ children, art, artStyle }: { children: ReactNode; art: ReactNode; artStyle?: CSSProperties }) {
  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[minmax(26rem,5fr)_7fr] lg:grid-rows-1">
      <div className="order-2 grid content-start bg-panel px-6 py-10 sm:px-12 lg:order-1 lg:content-center">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </div>
      <div className="order-1 grid items-center overflow-hidden transition-colors duration-300 lg:order-2" style={artStyle}>
        {art}
      </div>
    </main>
  );
}
