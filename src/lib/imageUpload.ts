export const MAX_IMAGE_MB = 4;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Failed to read the selected image."));
    reader.readAsDataURL(file);
  });
}

/**
 * Validate an image file and turn it into a data URL suitable for storing
 * as the product's main image. Large raster images are downscaled to
 * max 1200px wide + JPEG quality 0.8 (same approach as the Media page),
 * SVG files are kept as-is.
 */
export async function fileToImageDataUrl(file: File): Promise<string> {
  const isSvg = file.type === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg");
  const isImage = file.type.startsWith("image/") || isSvg;
  if (!isImage) {
    throw new Error("Please select an image file (JPG, PNG, WebP, GIF or SVG).");
  }
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
    throw new Error(`"${file.name}" is too large. Max ${MAX_IMAGE_MB}MB.`);
  }

  const dataUrl = await readAsDataUrl(file);
  if (isSvg) return dataUrl;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("That image file could not be read. Please try another image."));
    i.src = dataUrl;
  });

  const scale = Math.min(1, 1200 / img.width);
  if (scale === 1 && file.type === "image/jpeg" && file.size <= 1024 * 1024) {
    return dataUrl;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return dataUrl;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.8);
}

export function isImageUrl(value: string): boolean {
  return value.startsWith("http") || value.startsWith("data:") || value.startsWith("blob:");
}
