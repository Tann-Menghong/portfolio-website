"use client";

import { Button } from "@/admin/ui/button";

export default function AdminError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="grid min-h-[60vh] place-content-center justify-items-center gap-2 px-6 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">This page didn’t load</h1>
      <p className="max-w-sm text-dim">Something went wrong on the server. Your content is safe. If it keeps happening, the server log has the details.</p>
      <Button variant="primary" onClick={retry} className="mt-4">
        Try again
      </Button>
    </main>
  );
}
