"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { posts } from "@/db/schema";
import { postHref } from "@/lib/content/cards";
import { chosenDate, postDraft, type PostDraft } from "@/lib/content/entries";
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

/** Starts a draft with nothing but a title. */
export async function createPost(name: string): Promise<Result<{ id: string }>> {
  return asOwner(async () => {
    const { title, ...empty } = postDraft.parse({ title: name });
    if (!title) throw new Problem("Give the post a title.");
    const db = await getDb();
    const id = newId();
    const slug = await freeSlug(posts, slugify(title));
    const now = new Date();
    await db.insert(posts).values({ ...empty, id, title, slug, publishedAt: now, createdAt: now, updatedAt: now });
    await reclaimAddress(postHref(slug));
    refreshSite();
    return { id };
  });
}

/** `base` guards against overwriting a newer copy. */
export async function savePost(input: {
  id: string;
  draft: PostDraft;
  base: number;
  force?: boolean;
}): Promise<Result<{ slug: string; at: number; publishedAt: number | null }>> {
  return asOwner(async () => {
    const draft = postDraft.parse(input.draft);
    if (!draft.title) throw new Problem("Give the post a title.");
    const current = await findPost(input.id);
    if (current.updatedAt.getTime() > input.base && !input.force) {
      throw new Problem("This post was changed in another tab or on another device since you opened it.", "conflict");
    }
    const wanted = slugify(draft.slug);
    // An address that only follows the name may be numbered; one that was typed is taken as it is or refused.
    const slug = wanted === slugify(draft.title) ? await freeSlug(posts, wanted, current.id) : await claimSlug(posts, wanted, current.id);
    const now = new Date();
    const publishedAt = draft.publishedAt !== null ? new Date(draft.publishedAt) : draft.status === "published" ? now : current.createdAt;
    const db = await getDb();
    await db
      .update(posts)
      .set({ ...draft, slug, body: cleanRich(draft.body), publishedAt, sample: false, updatedAt: now })
      .where(eq(posts.id, current.id));
    if (slug !== current.slug) await keepOldAddress(postHref(current.slug), postHref(slug));
    refreshSite();
    return { slug, at: now.getTime(), publishedAt: chosenDate({ ...current, status: draft.status, publishedAt }) };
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
        ...(status === "published" && chosenDate(post) === null ? { publishedAt: now } : {}),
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

/** From its own form, deleting also leads back to the list. */
export async function deletePost(id: string, toList = false): Promise<Result> {
  return asOwner(async () => {
    const db = await getDb();
    await db.delete(posts).where(eq(posts.id, id));
    refreshSite();
    if (toList) redirect("/admin/posts");
    return null;
  });
}
