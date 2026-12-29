"use client";

import { Lock, PenLine, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { Fragment, useState } from "react";
import { LockDialog } from "@/admin/fields/lock";
import { Button, IconButton } from "@/admin/ui/button";
import { Empty, Panel } from "@/admin/ui/layout";
import { useConfirm } from "@/admin/ui/overlay";
import { useRun } from "@/admin/use-run";
import { deleteLock } from "@/server/actions/locks";

type LockRow = { id: string; name: string; /** Pages and projects that ask for it. */ uses: { title: string; href: string }[] };

export function PasswordSettings({ locks }: { locks: LockRow[] }) {
  const [open, setOpen] = useState<LockRow | "new" | null>(null);
  const { busy, run } = useRun();
  const confirm = useConfirm();
  const add = (
    <Button variant={locks.length ? "secondary" : "primary"} icon={Plus} onClick={() => setOpen("new")}>
      New password
    </Button>
  );

  return (
    <div className="grid gap-5">
      <Panel title="Passwords for pages and projects" action={locks.length > 0 && add}>
        <p className="max-w-prose text-dim">
          Show something only to the people you give a password to. You choose which one a page asks for in the editor, under Page, and for a project in its form. When
          several share one, visitors enter it once and stay in for a month.
        </p>
        {locks.length ? (
          <ul className="mt-4 divide-y border-t">
            {locks.map((lock) => (
              <li key={lock.id} className="flex min-h-16 items-center gap-3 py-2.5">
                <Lock size={17} className="shrink-0 text-dim" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{lock.name}</p>
                  <p className="text-sm text-dim">
                    {lock.uses.length
                      ? lock.uses.map((use, i) => (
                          <Fragment key={use.href}>
                            {i > 0 && ", "}
                            <Link href={use.href} className="underline decoration-line-strong underline-offset-2 hover:text-ink">
                              {use.title}
                            </Link>
                          </Fragment>
                        ))
                      : "Nothing asks for it yet"}
                  </p>
                </div>
                <div className="flex shrink-0">
                  <IconButton icon={PenLine} label={`Change ${lock.name}`} onClick={() => setOpen(lock)} />
                  <IconButton
                    icon={Trash2}
                    label={`Delete ${lock.name}`}
                    tone="danger"
                    disabled={busy || lock.uses.length > 0}
                    title={lock.uses.length ? "Something still asks for it" : `Delete ${lock.name}`}
                    onClick={async () => {
                      const sure = await confirm({ title: `Delete “${lock.name}”?`, body: "Nothing asks for this password.", action: "Delete password", danger: true });
                      if (sure) run(() => deleteLock(lock.id), "Password deleted.");
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="No passwords yet" action={add} />
        )}
      </Panel>
      <Panel title="What a password hides">
        <p className="max-w-prose text-dim">
          Without it, visitors see a page’s name, and of a project the name, summary and cover. The rest never reaches their browser, and search engines are told to skip it. Pictures
          and files do have an address of their own, so someone you let in could pass that on.
        </p>
      </Panel>
      {open && <LockDialog lock={open === "new" ? undefined : open} onClose={() => setOpen(null)} />}
    </div>
  );
}
