import { Problem } from "@/server/auth";
import { ownerRoute } from "@/server/api";
import { listMedia, MAX_UPLOAD, storeUpload } from "@/server/media";

export const dynamic = "force-dynamic";

export const GET = ownerRoute(async () => Response.json({ items: await listMedia(), limit: MAX_UPLOAD }));

/** Uploads go through a route rather than a server action so several can run at once. */
export const POST = ownerRoute(async (request) => {
  const file = (await request.formData()).get("file");
  if (!(file instanceof File)) throw new Problem("No file arrived. Please try again.");
  return Response.json(await storeUpload(file), { status: 201 });
});
