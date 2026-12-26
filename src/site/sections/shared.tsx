import type { ReactNode } from "react";
import type { LinkValue, SectionStyle } from "@/lib/content/values";
import { editable, words, type RenderContext } from "../context";
import { Lines, TextLink } from "../ui/parts";

/** The first section on a page carries its h1; every later section heading is an h2. */
export type HeadingTag = "h1" | "h2";

export type SectionViewProps<P> = { props: P; ctx: RenderContext; as: HeadingTag; id: string; look: SectionStyle };

export function SectionHead({
  heading,
  intro = "",
  link,
  ctx,
  as: Heading,
  introField = "intro",
  children,
}: {
  heading: string;
  intro?: string;
  link?: LinkValue;
  ctx: RenderContext;
  as: HeadingTag;
  introField?: string;
  children?: ReactNode;
}) {
  const hasLink = Boolean(link?.label && link.href);
  if (!heading && !intro && !hasLink && !children) return null;
  return (
    <header className="section-head">
      <div>
        {heading && (
          <Heading className="title" {...words(ctx, "heading")}>
            {heading}
          </Heading>
        )}
        {intro && (
          <div className="lead" {...words(ctx, introField)}>
            <Lines text={intro} />
          </div>
        )}
      </div>
      {link && hasLink && <TextLink link={link} {...editable(ctx, "link")} edit={words(ctx, "link.label")} />}
      {children}
    </header>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}
