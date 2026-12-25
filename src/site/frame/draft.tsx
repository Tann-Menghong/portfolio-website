import type { ReactNode } from "react";
import type { RenderContext } from "../context";
import { SiteFrame } from "./frame";
import { ThemeStyles } from "./styles";

/** A project or post exactly as visitors would see it, before they can. */
export function DraftFrame({ ctx, live, children }: { ctx: RenderContext; live: boolean; children: ReactNode }) {
  return (
    <>
      <ThemeStyles theme={ctx.site.theme} />
      {!live && <p className="draft-note">Only you can see this until you publish it.</p>}
      <SiteFrame ctx={ctx}>{children}</SiteFrame>
    </>
  );
}
