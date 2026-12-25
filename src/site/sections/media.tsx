import type { CSSProperties } from "react";
import type { SectionProps } from "@/lib/content/sections";
import { embedFor } from "@/lib/embeds";
import { Pattern } from "../art/art";
import { editable } from "../context";
import { Carousel } from "../islands/carousel";
import { Lightbox } from "../islands/lightbox";
import { cx, Picture } from "../ui/parts";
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
        {entry.caption && <figcaption>{entry.caption}</figcaption>}
      </figure>
    </li>
  ));
  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} ctx={ctx} as={as} />
      <Lightbox close={ctx.site.labels.close} disabled={ctx.preview}>
        {props.layout === "strip" ? (
          <Carousel className="gallery-strip">{items}</Carousel>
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
        {props.caption && <figcaption>{props.caption}</figcaption>}
      </figure>
    </>
  );
}
