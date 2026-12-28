export const DEFAULT_PRODUCT_IMAGE = "/default-img.svg";

export function getSeededProductImage(src: string) {
  try {
    if (new URL(src).hostname !== "placehold.co") return src;
  } catch {
    return src;
  }
  return DEFAULT_PRODUCT_IMAGE;
}
