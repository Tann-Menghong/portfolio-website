import type { CSSProperties } from "react";
import { countTags, postHref, projectHref, type PostCard, type ProjectCard } from "@/lib/content/cards";
import type { SectionProps } from "@/lib/content/sections";
import { fillIn } from "@/lib/text";
import { editable, filterWords, itemWords, words, type RenderContext } from "../context";
import { ListFilter } from "../islands/list-filter";
import { Arrow, Icon, LockMark, Tick } from "../ui/icon";
import { ButtonLink, Cover, cx, DateText, Lines, SmartLink, Tags, TextLink } from "../ui/parts";
import { Empty, SectionHead, type SectionViewProps } from "./shared";

export function chooseProjects(props: SectionProps<"projects">, all: ProjectCard[]): ProjectCard[] {
  let list = all;
  if (props.source === "featured") list = all.filter((p) => p.featured);
  if (props.source === "tag") list = all.filter((p) => !props.tag || p.tags.includes(props.tag));
  if (props.source === "chosen") list = props.chosen.flatMap((id) => all.find((p) => p.id === id) ?? []);
  return props.limit ? list.slice(0, props.limit) : list;
}

export function Projects({ props, ctx, as, id }: SectionViewProps<SectionProps<"projects">>) {
  const projects = chooseProjects(props, ctx.catalog.projects);
  const tags = countTags(projects);
  const listId = `projects-${id}`;
  const sizes = props.layout === "grid" ? `(min-width: 860px) ${Math.round(100 / props.columns)}vw, 100vw` : "(min-width: 860px) 60vw, 100vw";

  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} link={props.link} ctx={ctx} as={as} />
      {props.filter && tags.length > 1 && <ListFilter target={listId} labels={filterWords(ctx)} tags={tags.map((t) => t.tag)} />}
      {projects.length ? (
        <ul
          id={listId}
          className={cx("projects", `projects-${props.layout}`)}
          style={{ "--columns": props.columns } as CSSProperties}
          {...editable(ctx, "source")}
        >
          {projects.map((project, i) => (
            <li key={project.id} data-tags={JSON.stringify(project.tags)}>
              <article className={cx("project", props.layout !== "index" && "card")}>
                <Cover
                  image={project.cover}
                  seed={project.title}
                  ctx={ctx}
                  ratio={props.layout === "index" ? "4/3" : props.ratio}
                  sizes={sizes}
                  eager={as === "h1" && i < 2}
                />
                <div className="project-text">
                  <h3>
                    <SmartLink href={projectHref(project.slug)} className="cover-link">
                      {project.title}
                    </SmartLink>
                    {project.locked && <LockMark label={ctx.site.labels.lockedMark} />}
                  </h3>
                  {props.showSummary && project.summary && <p>{project.summary}</p>}
                  <div className="meta">
                    {props.showTags && <Tags tags={project.tags} />}
                    {props.showYear && project.year && <span className="year">{project.year}</span>}
                  </div>
                </div>
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>{ctx.site.labels.noProjects}</Empty>
      )}
    </>
  );
}

function PostRow({ post, ctx, excerpt }: { post: PostCard; ctx: RenderContext; excerpt: boolean }) {
  const { labels, seo } = ctx.site;
  return (
    <article className="post-row">
      <DateText iso={post.date} seo={seo} />
      <div>
        <h3>
          <SmartLink href={postHref(post.slug)} className="cover-link">
            {post.title}
          </SmartLink>
        </h3>
        {excerpt && post.excerpt && <p>{post.excerpt}</p>}
      </div>
      <span className="read-time">{fillIn(labels.readTime, { n: post.minutes })}</span>
      <Arrow />
    </article>
  );
}

function PostTile({ post, ctx, excerpt }: { post: PostCard; ctx: RenderContext; excerpt: boolean }) {
  const { labels, seo } = ctx.site;
  return (
    <article className="post-card card">
      <Cover image={post.cover} seed={post.title} ctx={ctx} ratio="16/10" sizes="(min-width: 860px) 33vw, 100vw" />
      <div className="project-text">
        <h3>
          <SmartLink href={postHref(post.slug)} className="cover-link">
            {post.title}
          </SmartLink>
        </h3>
        {excerpt && post.excerpt && <p>{post.excerpt}</p>}
        <div className="meta">
          <DateText iso={post.date} seo={seo} />
          <span>{fillIn(labels.readTime, { n: post.minutes })}</span>
        </div>
      </div>
    </article>
  );
}

export function PostList({ posts, ctx, layout, excerpt }: { posts: PostCard[]; ctx: RenderContext; layout: "list" | "cards"; excerpt: boolean }) {
  const Item = layout === "cards" ? PostTile : PostRow;
  return (
    <ul className={cx("posts", `posts-${layout}`)}>
      {posts.map((post) => (
        <li key={post.id}>
          <Item post={post} ctx={ctx} excerpt={excerpt} />
        </li>
      ))}
    </ul>
  );
}

export function choosePosts(props: SectionProps<"posts">, all: PostCard[]): PostCard[] {
  const matching = all.filter((post) => !props.tag || post.tags.includes(props.tag));
  return props.limit ? matching.slice(0, props.limit) : matching;
}

export function Posts({ props, ctx, as }: SectionViewProps<SectionProps<"posts">>) {
  const posts = choosePosts(props, ctx.catalog.posts);
  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} link={props.link} ctx={ctx} as={as} />
      {posts.length ? (
        <PostList posts={posts} ctx={ctx} layout={props.layout} excerpt={props.showExcerpt} />
      ) : (
        <Empty>{ctx.site.labels.noPosts}</Empty>
      )}
    </>
  );
}

export function Services({ props, ctx, as }: SectionViewProps<SectionProps<"services">>) {
  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} ctx={ctx} as={as} />
      <ul className={cx("services", `services-${props.layout}`)} style={{ "--columns": props.columns } as CSSProperties}>
        {props.items.map((item) => (
          <li key={item.id} className={cx("service", props.layout === "cards" && "card")} {...editable(ctx, "items", item.id)}>
            {item.icon && (
              <span className="service-icon">
                <Icon name={item.icon} />
              </span>
            )}
            <h3 {...itemWords(ctx, "title")}>{item.title}</h3>
            <div className="service-text">
              {item.text && (
                <div {...itemWords(ctx, "text")}>
                  <Lines text={item.text} />
                </div>
              )}
              <TextLink link={item.link} edit={itemWords(ctx, "link.label")} />
            </div>
            {item.price && (
              <p className="price" {...itemWords(ctx, "price")}>
                {item.price}
              </p>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

export function Steps({ props, ctx, as }: SectionViewProps<SectionProps<"steps">>) {
  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} ctx={ctx} as={as} />
      <ol className={cx("steps", `steps-${props.layout}`, props.numbered && "steps-numbered")}>
        {props.items.map((item) => (
          <li key={item.id} {...editable(ctx, "items", item.id)}>
            <div className="step-name">
              <h3 {...itemWords(ctx, "title")}>{item.title}</h3>
              {item.note && (
                <p className="step-note" {...itemWords(ctx, "note")}>
                  {item.note}
                </p>
              )}
            </div>
            {item.text && (
              <div className="step-text" {...itemWords(ctx, "text")}>
                <Lines text={item.text} />
              </div>
            )}
          </li>
        ))}
      </ol>
    </>
  );
}

export function Pricing({ props, ctx, as, look: { tone } }: SectionViewProps<SectionProps<"pricing">>) {
  return (
    <>
      <SectionHead heading={props.heading} intro={props.intro} ctx={ctx} as={as} />
      <ul className="packages" style={{ "--count": props.items.length } as CSSProperties}>
        {props.items.map((item) => {
          const includes = item.includes.split("\n").filter((line) => line.trim());
          return (
            <li
              key={item.id}
              className={cx("package", "boxed", item.featured && "package-featured")}
              // On a band of accent color, standing out means the opposite.
              data-tone={item.featured ? (tone === "accent" || tone === "custom" ? "plain" : "accent") : undefined}
              {...editable(ctx, "items", item.id)}
            >
              {item.featured && item.badge && (
                <p className="badge" {...itemWords(ctx, "badge")}>
                  {item.badge}
                </p>
              )}
              <h3 {...itemWords(ctx, "name")}>{item.name}</h3>
              {item.price && (
                <p className="package-price">
                  <strong {...itemWords(ctx, "price")}>{item.price}</strong> {item.unit && <span {...itemWords(ctx, "unit")}>{item.unit}</span>}
                </p>
              )}
              {item.text && (
                <div className="package-text" {...itemWords(ctx, "text")}>
                  <Lines text={item.text} />
                </div>
              )}
              {includes.length > 0 && (
                <ul className="includes" {...itemWords(ctx, "includes")}>
                  {includes.map((line, i) => (
                    <li key={i}>
                      <Tick />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              )}
              <ButtonLink link={item.link} edit={itemWords(ctx, "link.label")} />
            </li>
          );
        })}
      </ul>
      {props.note && (
        <p className="small-print" {...words(ctx, "note")}>
          {props.note}
        </p>
      )}
    </>
  );
}
