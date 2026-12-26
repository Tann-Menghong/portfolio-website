import { ownerRoute } from "@/server/api";
import { messagesAsCsv } from "@/server/forms";

export const dynamic = "force-dynamic";

/** Messages as a spreadsheet, for the same mailbox and form as the page they are downloaded from. */
export const GET = ownerRoute(async (request) => {
  const query = new URL(request.url).searchParams;
  const day = new Date().toISOString().slice(0, 10);
  return new Response(await messagesAsCsv(query.get("box") === "archived", query.get("form") ?? ""), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="messages-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
