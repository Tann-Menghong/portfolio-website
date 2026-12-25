import { notFound } from "next/navigation";

/** Keeps mistyped admin addresses inside the admin. */
export default function UnknownAdminPage() {
  notFound();
}
