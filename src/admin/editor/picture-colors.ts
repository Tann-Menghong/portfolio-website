import { colorsFromPicture, type Palettes } from "@/lib/theme/palettes";

/** Reads a picture at thumbnail size, which is plenty to find its main colors. */
export async function colorsOf(src: string): Promise<Palettes | null> {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas");
  const size = 72;
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0, size, size);
  return colorsFromPicture(context.getImageData(0, 0, size, size).data);
}
