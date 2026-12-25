import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { postHref } from "@/lib/content/cards";
import { slugFrom, stripHtml, truncate } from "@/lib/text";
import { getListPaths, getPostBySlug, getSite, morePosts, readingMinutes } from "@/server/content";
import { getContext } from "@/server/context";
import { describe, jsonLd, personLd, shareImage, siteUrl } from "@/server/metadata";
import { movedTo } from "@/server/publish";
import { renderRich } from "@/server/rich";
import { PostView } from "@/site/entries/post";
import { EditShortcut } from "@/site/islands/visit";

export const revalidate = 600;
export const generateStaticParams = () => [];

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [site, post] = await Promise.all([getSite(), getPostBySlug(slugFrom((await params).slug))]);
  if (!post) return { title: site.labels.notFoundTitle };
  return describe(site, {
    path: postHref(post.slug),
    title: post.title,
    description: post.excerpt || truncate(stripHtml(post.body), 200),
    seo: post.seo,
    image: post.cover,
    article: { published: post.publishedAt, modified: post.updatedAt, tags: post.tags },
  });
}

export default async function PostPage({ params }: Props) {
  const slug = slugFrom((await params).slug);
  const [ctx, post, lists] = await Promise.all([getContext(), getPostBySlug(slug), getListPaths()]);
  if (!post) {
    const moved = await movedTo(postHref(slug));
    if (moved) redirect(moved);
    notFound();
  }
  const base = siteUrl(ctx.site);

  return (
    <>
      <PostView
        post={post}
        html={renderRich(post.body)}
        minutes={readingMinutes(post.body)}
        ctx={ctx}
        listHref={lists.posts}
        more={morePosts(ctx.catalog.posts, post)}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@type": "BlogPosting",
          headline: post.title,
          description: post.excerpt || undefined,
          url: `${base}${postHref(post.slug)}`,
          image: new URL(shareImage(ctx.site, post.seo.image, post.cover, ctx.site.seo.image), base).href,
          datePublished: post.publishedAt.toISOString(),
          dateModified: post.updatedAt.toISOString(),
          keywords: post.tags.join(", ") || undefined,
          author: personLd(ctx.site),
        })}
      />
      <EditShortcut href={`/admin/posts/${post.id}`} />
    </>
  );
}
