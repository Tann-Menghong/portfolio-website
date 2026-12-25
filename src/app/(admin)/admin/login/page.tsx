import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { artVars, mainPalette } from "@/admin/art-vars";
import { AuthFrame } from "@/admin/auth/frame";
import { LoginForm } from "@/admin/auth/login-form";
import { artPairs } from "@/lib/theme/css";
import { getOwner, hasOwner } from "@/server/auth";
import { getSite } from "@/server/content";
import { NamePoster } from "@/site/art/art";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  if (!(await hasOwner())) redirect("/admin/setup");
  if (await getOwner()) redirect("/admin");
  const { next } = await searchParams;
  const { identity, theme } = await getSite();
  const poster = { name: identity.name, pairs: artPairs(theme) };
  return (
    <AuthFrame
      artStyle={{ background: mainPalette(theme).bg, ...artVars(theme) }}
      art={
        <>
          <NamePoster {...poster} className="mx-auto w-[78%] max-w-[44rem] max-lg:hidden" />
          <NamePoster {...poster} wide className="lg:hidden" />
        </>
      }
    >
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-2 text-dim">
        To edit{" "}
        <Link href="/" prefetch={false} className="text-ink underline decoration-line-strong underline-offset-4">
          {identity.name}’s site
        </Link>
        .
      </p>
      <LoginForm next={typeof next === "string" ? next : ""} />
    </AuthFrame>
  );
}
