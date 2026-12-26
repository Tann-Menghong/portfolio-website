import type { HeaderConfig, Site } from "@/lib/content/site";
import { dayIn } from "@/lib/text";
import { editable, words, type RenderContext } from "../context";
import { CloseNotice } from "../islands/close-notice";
import { Arrow } from "../ui/icon";
import { SmartLink } from "../ui/parts";

/** Whether there is an announcement today. It stays up through its last day. */
export function hasNotice({ header, seo }: Pick<Site, "header" | "seo">): boolean {
  return Boolean(header.noticeText.trim()) && (!header.noticeUntil || dayIn(seo.timeZone) <= header.noticeUntil);
}

/** Changes with the words, so a new announcement shows to people who closed the last one. */
function fingerprint({ noticeText, noticeHref }: HeaderConfig): string {
  let hash = 5381;
  for (const char of `${noticeText.trim()} ${noticeHref}`) hash = (Math.imul(hash, 33) ^ char.codePointAt(0)!) >>> 0;
  return hash.toString(36);
}

/** A slim bar above the header. */
export function Notice({ ctx }: { ctx: RenderContext }) {
  if (!hasNotice(ctx.site)) return null;
  const { header, labels } = ctx.site;
  const id = fingerprint(header);
  return (
    <aside className="notice" data-tone={header.noticeTone} aria-label={labels.notice} data-part={ctx.preview ? "header" : undefined} {...editable(ctx, "noticeText")}>
      {/* The editor always shows it, also to an owner who has closed it on the site. */}
      {header.noticeClose && !ctx.preview && <style>{`[data-notice="${id}"] .notice{display:none}[data-notice="${id}"] .site{--notice:0px}`}</style>}
      <p>
        {header.noticeHref ? (
          <SmartLink href={header.noticeHref}>
            <span {...words(ctx, "noticeText")}>{header.noticeText}</span> <Arrow />
          </SmartLink>
        ) : (
          <span {...words(ctx, "noticeText")}>{header.noticeText}</span>
        )}
      </p>
      {header.noticeClose && <CloseNotice id={id} label={labels.close} />}
    </aside>
  );
}
