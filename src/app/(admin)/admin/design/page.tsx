import { redirect } from "next/navigation";
import { listPages } from "@/server/admin";
import { requireOwner } from "@/server/auth";

/** The design is edited next to a live page, so this opens the home page with the design panel showing. */
export default async function DesignPage() {
  await requireOwner();
  const [home] = await listPages();
  redirect(home ? `/admin/editor/${home.id}?panel=design` : "/admin/pages");
}
