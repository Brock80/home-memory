/**
 * Re-draws a photo on a canvas before upload. The new image has no EXIF data,
 * so location, device and time stamps from the camera are dropped. Also shrinks it.
 */
export async function cleanPhoto(file: File, maxSide = 1400): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.82);
}
