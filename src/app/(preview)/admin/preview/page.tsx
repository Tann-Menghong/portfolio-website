import { Canvas } from "@/admin/editor/canvas";
import { requireOwner } from "@/server/auth";

export default async function CanvasPage() {
  await requireOwner();
  return <Canvas />;
}
