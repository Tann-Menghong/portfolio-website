import type { SectionProps } from "@/lib/content/sections";
import { NameBand, NamePoster, Pattern } from "../art/art";
import { editable, words } from "../context";
import { Availability, ButtonLink, cx, Lines, Picture, Socials, TextLink } from "../ui/parts";
import type { SectionViewProps } from "./shared";

export function Hero({ props, ctx, as: Heading, look }: SectionViewProps<SectionProps<"hero">>) {
  const { identity, theme } = ctx.site;
  const photo = props.image ?? (props.layout === "portrait" ? identity.photo : null);
  const hasArt = props.layout !== "statement";
  const letters = props.artText.trim() || identity.name;
  // Enough to fill a tall screen below the name.
  const spareRows = look.height === "auto" ? 0 : 10;

  return (
    <div className={cx("hero", `hero-${props.layout}`)}>
      <div className="hero-text">
        {props.showStatus && <Availability identity={identity} />}
        <Heading className="display" {...(props.heading ? words : editable)(ctx, "heading")}>
          {props.heading || identity.name}
        </Heading>
        {props.text && (
          <div className="lead" {...words(ctx, "text")}>
            <Lines text={props.text} />
          </div>
        )}
        {(props.primary.label || props.secondary.label) && (
          <div className="actions">
            <ButtonLink link={props.primary} {...editable(ctx, "primary")} edit={words(ctx, "primary.label")} />
            <TextLink link={props.secondary} {...editable(ctx, "secondary")} edit={words(ctx, "secondary.label")} />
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
              <Pattern seed={letters} style={theme.art} pairs={ctx.pairs} />
            )
          ) : props.art === "pattern" ? (
            <Pattern seed={letters} style={theme.art} pairs={ctx.pairs} />
          ) : props.layout === "banner" ? (
            <NameBand name={letters} pairs={ctx.pairs} spareRows={spareRows} />
          ) : (
            <NamePoster name={letters} pairs={ctx.pairs} spareRows={spareRows} />
          )}
        </div>
      )}
    </div>
  );
}
