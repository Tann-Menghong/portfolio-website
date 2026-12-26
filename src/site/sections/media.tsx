import type { CSSProperties } from "react";
import type { SectionProps } from "@/lib/content/sections";
import { embedFor, embedHost, mapFor } from "@/lib/embeds";
import { fillIn } from "@/lib/text";
import { Pattern } from "../art/art";
import { arrows, editable, itemWords, words } from "../context";
import { AskFirst } from "../islands/ask-first";
import { Carousel } from "../islands/carousel";
import { CompareSlider } from "../islands/compare";
import { Lightbox } from "../islands/lightbox";
import { cx, Picture, SmartLink } from "../ui/parts";
import { SectionHead, type SectionViewProps } from "./shared";

export function Gallery({ props, ctx, as }: SectionViewProps<SectionProps<"gallery">>) {
  // Empty slots only make sense while editing, where they show how the layout will look.
  const images = props.images.filter((entry) => entry.image || ctx.preview);
  const items = images.map((entry, i) => (
    <li key={entry.id} {...editable(ctx, "images", entry.id)}>
      <figure>
        {entry.image ? (
          <a href={entry.image.src} data-lightbox data-caption={entry.caption}>
            <Picture image={entry.image} sizes={`(min-width: 860px) ${Math.round(100 / props.columns)}vw, 50vw`} />
          </a>
        ) : (
          <div className="cover" style={{ "--ratio": i % 3 === 1 ? "3/4" : "4/3" } as CSSProperties}>
            <Pattern seed={entry.id} style={ctx.site.theme.art} pairs={ctx.pairs} />
          </div>
        )}
        {entry.caption && <figcaption {...itemWords(ctx, "caption")}>{entry.caption}</figcaption>}
      </figure>
    </li>
  ));
  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} ctx={ctx} as={as} />
      <Lightbox labels={arrows(ctx)} disabled={ctx.preview}>
        {props.layout === "strip" ? (
          <Carousel className="gallery-strip" labels={arrows(ctx)}>
            {items}
          </Carousel>
        ) : (
          <ul className={cx("gallery", `gallery-${props.layout}`)} style={{ "--columns": props.columns } as CSSProperties}>
            {items}
          </ul>
        )}
      </Lightbox>
    </>
  );
}

export function Video({ props, ctx, as }: SectionViewProps<SectionProps<"video">>) {
  const embed = embedFor(props.url);
  return (
    <>
      <SectionHead heading={props.heading} ctx={ctx} as={as} />
      <figure className="video" {...editable(ctx, "url")}>
        <div className="cover" style={{ "--ratio": props.ratio } as CSSProperties}>
          {embed?.kind === "file" ? (
            <video src={embed.src} controls preload="metadata" playsInline />
          ) : embed ? (
            <iframe
              src={embed.src}
              title={props.caption || props.heading || "Embedded content"}
              loading="lazy"
              allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <Pattern seed={props.heading || "video"} style={ctx.site.theme.art} pairs={ctx.pairs} />
          )}
        </div>
        {props.caption && <figcaption {...words(ctx, "caption")}>{props.caption}</figcaption>}
      </figure>
    </>
  );
}

export function PictureSection({ props, ctx }: SectionViewProps<SectionProps<"picture">>) {
  const { image, ratio, bleed, href } = props;
  const shown = image ? (
    <Picture image={image} sizes={bleed ? "100vw" : "(min-width: 1400px) 1300px, 100vw"} />
  ) : (
    <div className="cover">
      <Pattern seed="picture" style={ctx.site.theme.art} pairs={ctx.pairs} />
    </div>
  );
  return (
    <Lightbox labels={arrows(ctx)} disabled={ctx.preview}>
      <figure
        className={cx("picture", bleed && "picture-bleed", ratio !== "auto" && "picture-cut")}
        style={{ "--ratio": ratio === "auto" ? (image ? undefined : "16/9") : ratio } as CSSProperties}
        {...editable(ctx, "image")}
      >
        {href ? (
          <SmartLink href={href}>{shown}</SmartLink>
        ) : image ? (
          <a href={image.src} data-lightbox data-caption={props.caption}>
            {shown}
          </a>
        ) : (
          shown
        )}
        {props.caption && <figcaption {...words(ctx, "caption")}>{props.caption}</figcaption>}
      </figure>
    </Lightbox>
  );
}

export function Compare({ props, ctx, as }: SectionViewProps<SectionProps<"compare">>) {
  const { before, after } = props;
  const side = (image: typeof before, seed: string) =>
    image ? <Picture image={image} sizes="(min-width: 1400px) 1300px, 100vw" /> : <Pattern seed={seed} style={ctx.site.theme.art} pairs={ctx.pairs} />;
  const [width, height] = [after?.width ?? before?.width ?? 16, after?.height ?? before?.height ?? 9];
  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} ctx={ctx} as={as} />
      <figure className="compare-figure">
        <CompareSlider
          before={side(before, "before")}
          after={side(after, "after")}
          beforeLabel={props.beforeLabel}
          afterLabel={props.afterLabel}
          start={props.start}
          ratio={`${width}/${height}`}
          {...editable(ctx, "before")}
        />
        {props.caption && <figcaption {...words(ctx, "caption")}>{props.caption}</figcaption>}
      </figure>
    </>
  );
}

export function EmbedSection({ props, ctx, as }: SectionViewProps<SectionProps<"embed">>) {
  const embed = chooseEmbed(props);
  const frame = embed && (
    <iframe
      src={embed.src}
      title={props.caption || props.heading || props.place || embedHost(embed)}
      loading="lazy"
      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
      referrerPolicy="strict-origin-when-cross-origin"
    />
  );
  const art = <Pattern seed={props.heading || "embed"} style={ctx.site.theme.art} pairs={ctx.pairs} />;
  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} ctx={ctx} as={as} />
      <figure className="embed" style={{ "--height": `${props.height}px` } as CSSProperties} {...editable(ctx, props.source === "map" ? "place" : "url")}>
        <div className="cover">
          {!embed ? (
            art
          ) : props.ask ? (
            <AskFirst label={fillIn(ctx.site.labels.showEmbed, { site: embedHost(embed) })} art={art}>
              {frame}
            </AskFirst>
          ) : (
            frame
          )}
        </div>
        {props.caption && <figcaption {...words(ctx, "caption")}>{props.caption}</figcaption>}
      </figure>
    </>
  );
}

export const chooseEmbed = (props: SectionProps<"embed">) => (props.source === "map" ? mapFor(props.place) : embedFor(props.url));
