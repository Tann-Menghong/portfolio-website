import type { Metadata } from "next";
import { PostList } from "@/admin/posts/post-list";
import { listPosts } from "@/server/admin";
import { requireOwner } from "@/server/auth";

export const metadata: Metadata = { title: "Posts" };

export default async function PostsPage({ searchParams }: PageProps<"/admin/posts">) {
  await requireOwner();
  const [posts, query] = await Promise.all([listPosts(), searchParams]);
  return <PostList posts={posts} startNew={"new" in query} />;
}
