"use server";

import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { postHref } from "@/lib/content/cards";
import { postDraft, type PostDraft } from "@/lib/content/entries";
import { newId } from "@/lib/id";
import { slugify } from "@/lib/text";
import { asOwner, Problem, type Result } from "@/server/auth";
import { claimSlug, freeSlug, keepOldAddress, reclaimAddress, refreshSite } from "@/server/publish";
import { cleanRich } from "@/server/rich";

async function findPost(id: string) {
  const db = await getDb();
  const [post] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  if (!post) throw new Problem("This post no longer exists. It may have been deleted in another tab.");
  return post;
}

/** Creates the post when `id` is null. `base` guards against overwriting a newer copy. */
export async function savePost(input: {
  id: string | null;
  draft: PostDraft;
  base: number;
  force?: boolean;
}): Promise<Result<{ id: string; slug: string; at: number }>> {
  return asOwner(async () => {
    const draft = postDraft.parse(input.draft);
    if (!draft.title) throw new Problem("Give the post a title.");
    const db = await getDb();
    const current = input.id ? await findPost(input.id) : null;
    if (current && current.updatedAt.getTime() > input.base && !input.force) {
      throw new Problem("This post was changed in another tab or on another device since you opened it.", "conflict");
    }
    const wanted = slugify(draft.slug);
    const slug = wanted ? await claimSlug(posts, wanted, input.id) : await freeSlug(posts, slugify(draft.title), input.id);
    const now = new Date();
    const values = {
      ...draft,
      slug,
      body: cleanRich(draft.body),
      publishedAt: new Date(draft.publishedAt),
      sample: false,
      updatedAt: now,
    };

    if (current) {
      await db.update(posts).set(values).where(eq(posts.id, current.id));
      if (slug !== current.slug) await keepOldAddress(postHref(current.slug), postHref(slug));
      refreshSite();
      return { id: current.id, slug, at: now.getTime() };
    }
    const id = newId();
    await db.insert(posts).values({ ...values, id, createdAt: now });
    await reclaimAddress(postHref(slug));
    refreshSite();
    return { id, slug, at: now.getTime() };
  });
}

export async function setPostStatus(id: string, status: "draft" | "published"): Promise<Result> {
  return asOwner(async () => {
    const post = await findPost(id);
    const db = await getDb();
    const now = new Date();
    await db
      .update(posts)
      .set({
        status: status === "published" ? "published" : "draft",
        // Publishing a draft dates it today, unless it's scheduled for later.
        ...(status === "published" && post.status === "draft" && post.publishedAt < now ? { publishedAt: now } : {}),
        updatedAt: now,
      })
      .where(eq(posts.id, id));
    refreshSite();
    return null;
  });
}

export async function duplicatePost(id: string): Promise<Result<{ id: string }>> {
  return asOwner(async () => {
    const post = await findPost(id);
    const db = await getDb();
    const now = new Date();
    const copy = {
      ...post,
      id: newId(),
      title: `${post.title} (copy)`,
      slug: await freeSlug(posts, `${post.slug}-copy`),
      status: "draft" as const,
      sample: false,
      publishedAt: now,
      createdAt: now,
      updatedAt: now,
    };
    await db.insert(posts).values(copy);
    refreshSite();
    return { id: copy.id };
  });
}

export async function deletePost(id: string): Promise<Result> {
  return asOwner(async () => {
    const db = await getDb();
    await db.delete(posts).where(eq(posts.id, id));
    refreshSite();
    return null;
  });
}
