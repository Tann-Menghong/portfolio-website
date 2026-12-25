import type { SectionProps } from "@/lib/content/sections";
import { NameBand, NamePoster, Pattern } from "../art/art";
import { editable, type RenderContext } from "../context";
import { Availability, ButtonLink, cx, Lines, Picture, Socials, TextLink } from "../ui/parts";
import type { HeadingTag } from "./shared";

export function Hero({ props, ctx, as: Heading }: { props: SectionProps<"hero">; ctx: RenderContext; as: HeadingTag }) {
  const { identity, theme } = ctx.site;
  const photo = props.image ?? (props.layout === "portrait" ? identity.photo : null);
  const hasArt = props.layout !== "statement";
  const words = props.artText.trim() || identity.name;

  return (
    <div className={cx("hero", `hero-${props.layout}`)}>
      <div className="hero-text">
        {props.showStatus && <Availability identity={identity} />}
        <Heading className="display" {...editable(ctx, "heading")}>
          {props.heading || identity.name}
        </Heading>
        {props.text && (
          <div className="lead" {...editable(ctx, "text")}>
            <Lines text={props.text} />
          </div>
        )}
        {(props.primary.label || props.secondary.label) && (
          <div className="actions">
            <ButtonLink link={props.primary} {...editable(ctx, "primary")} />
            <TextLink link={props.secondary} {...editable(ctx, "secondary")} />
          </div>
        )}
        {props.showSocials && <Socials identity={identity} />}
      </div>
      {hasArt && (
        <div className="hero-art" {...editable(ctx, props.layout === "portrait" ? "image" : "art")}>
          {props.layout === "portrait" || props.art === "image" ? (
            photo ? (
              <Picture image={photo} eager sizes={props.layout === "banner" ? "100vw" : "(min-width: 860px) 50vw, 100vw"} />
            ) : (
              <Pattern seed={words} style={theme.art} pairs={ctx.pairs} />
            )
          ) : props.art === "pattern" ? (
            <Pattern seed={words} style={theme.art} pairs={ctx.pairs} />
          ) : props.layout === "banner" ? (
            <NameBand name={words} pairs={ctx.pairs} />
          ) : (
            <NamePoster name={words} pairs={ctx.pairs} />
          )}
        </div>
      )}
    </div>
  );
}
