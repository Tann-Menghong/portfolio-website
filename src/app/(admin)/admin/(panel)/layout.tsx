import type { ReactNode } from "react";
import { artVars } from "@/admin/art-vars";
import { Shell } from "@/admin/shell";
import { requireOwner } from "@/server/auth";
import { countUnread } from "@/server/admin";
import { getContext } from "@/server/context";
import { LogoTile } from "@/site/frame/frame";

export default async function PanelLayout({ children }: { children: ReactNode }) {
  const owner = await requireOwner();
  const [ctx, unread] = await Promise.all([getContext(), countUnread()]);
  return (
    <Shell
      name={ctx.site.identity.name}
      email={owner.email}
      unread={unread}
      tile={
        <span className="size-9 shrink-0 overflow-hidden rounded-control" style={artVars(ctx.site.theme)}>
          <LogoTile ctx={ctx} />
        </span>
      }
    >
      {children}
    </Shell>
  );
}
