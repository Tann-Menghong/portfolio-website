import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { requireOwner } from "@/server/auth";
import { getListPaths, morePosts, readingMinutes } from "@/server/content";
import { getContext } from "@/server/context";
import { renderRich } from "@/server/rich";
import { PostView } from "@/site/entries/post";
import { DraftFrame } from "@/site/frame/draft";

export default async function PostPreviewPage({ params }: PageProps<"/admin/preview/posts/[id]">) {
  await requireOwner();
  const { id } = await params;
  const db = await getDb();
  const [[post], ctx, lists] = await Promise.all([db.select().from(posts).where(eq(posts.id, id)), getContext(), getListPaths()]);
  if (!post) notFound();
  return (
    <DraftFrame ctx={ctx} live={post.status === "published" && post.publishedAt <= new Date()}>
      <PostView
        post={post}
        html={renderRich(post.body)}
        minutes={readingMinutes(post.body)}
        ctx={ctx}
        listHref={lists.posts}
        more={morePosts(ctx.catalog.posts, post)}
      />
    </DraftFrame>
  );
}
