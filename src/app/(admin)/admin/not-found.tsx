import Link from "next/link";
import { buttonClass } from "@/admin/ui/button";

export default function AdminNotFound() {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-2 px-6 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">That isn’t here</h1>
      <p className="max-w-sm text-dim">It may have been deleted, or the address has a typo.</p>
      <Link href="/admin" className={buttonClass({ variant: "primary" }, "mt-4")}>
        Go to the overview
      </Link>
    </main>
  );
}
