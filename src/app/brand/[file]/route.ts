import sharp from "sharp";
import { getSite } from "@/server/content";
import { iconSvg, shareSvg } from "@/site/art/svg";

export const dynamic = "force-dynamic";

/** Pictures drawn from the owner's name: the favicon, the home screen icon and the share image. */
export async function GET(_: Request, { params }: RouteContext<"/brand/[file]">) {
  const { file } = await params;
  const { identity, theme } = await getSite();
  // Pages link to these with a version in the address, so a new name or palette shows up at once.
  const headers = { "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800" };

  switch (file) {
    case "icon.svg":
      return new Response(iconSvg(identity.name, theme), { headers: { ...headers, "Content-Type": "image/svg+xml" } });
    case "icon.png": {
      const svg = Buffer.from(iconSvg(identity.name, theme, { forRaster: true }));
      const png = await sharp(svg, { density: 260 }).resize(180, 180).png().toBuffer();
      return new Response(new Uint8Array(png), { headers: { ...headers, "Content-Type": "image/png" } });
    }
    case "share.png": {
      const png = await sharp(Buffer.from(shareSvg(identity.name, theme))).png({ palette: true }).toBuffer();
      return new Response(new Uint8Array(png), { headers: { ...headers, "Content-Type": "image/png" } });
    }
    default:
      return new Response("Not found", { status: 404 });
  }
}
