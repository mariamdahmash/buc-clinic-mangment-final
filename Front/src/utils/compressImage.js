// ضغط صورة في المتصفح قبل رفعها: بترجع data URL بحجم صغير يناسب التخزين في الحقل النصي
export async function compressImage(file, { maxSide = 256, quality = 0.82, fallbackQuality = 0.62 } = {}) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  let dataUrl = canvas.toDataURL("image/webp", quality);
  if (dataUrl.length > 200_000) dataUrl = canvas.toDataURL("image/webp", fallbackQuality);
  return dataUrl;
}
