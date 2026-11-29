export type ImageType = "image/jpeg" | "image/png" | "image/webp";

const startsWith = (
  bytes: Uint8Array,
  signature: number[],
  offset = 0,
): boolean => signature.every((byte, index) => bytes[offset + index] === byte);

// Тип визначаємо за першими байтами, а не за іменем чи заголовком від клієнта
export function detectImageType(bytes: Uint8Array): ImageType | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) {
    return "image/jpeg";
  }

  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return "image/png";
  }

  // WebP: "RIFF", 4 байти розміру, потім "WEBP"
  if (
    startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return "image/webp";
  }

  return null;
}
