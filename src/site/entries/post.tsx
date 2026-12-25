import type { Post } from "@/db/schema";
import type { PostCard } from "@/lib/content/cards";
import { fillIn } from "@/lib/text";
import type { RenderContext } from "../context";
import { PostList } from "../sections/work";
import { DateText, Prose, Tags } from "../ui/parts";
import { BackLink, EntryCover } from "./project";

type Shown = Pick<Post, "title" | "excerpt" | "cover" | "tags" | "publishedAt">;

export function PostView({
  post,
  html,
  minutes,
  ctx,
  listHref,
  more,
}: {
  post: Shown;
  /** The body, ready for display (see renderRich). */
  html: string;
  minutes: number;
  ctx: RenderContext;
  listHref: string | null;
  more: PostCard[];
}) {
  const { labels, seo } = ctx.site;
  return (
    <article className="entry post">
      <BackLink href={listHref} label={labels.allPosts} />
      <header className="entry-head">
        <h1 className="display">{post.title}</h1>
        {post.excerpt && <p className="lead">{post.excerpt}</p>}
        <div className="meta">
          <DateText iso={post.publishedAt.toISOString()} language={seo.language} style="long" />
          <span>{fillIn(labels.readTime, { n: minutes })}</span>
          <Tags tags={post.tags} limit={6} />
        </div>
      </header>
      {post.cover && <EntryCover image={post.cover} seed={post.title} ctx={ctx} />}
      <div className="post-body">
        <Prose html={html} />
      </div>
      {more.length > 0 && (
        <section className="more-posts">
          <h2>{labels.morePosts}</h2>
          <PostList posts={more} ctx={ctx} layout="list" excerpt={false} />
        </section>
      )}
    </article>
  );
}
