export const MAX_MEDIA_BYTES = 3 * 1024 * 1024;
const imageTypes = new Set(['image/jpeg','image/png','image/webp']);
export function validPublicMediaFile(file) {
  return !!file && imageTypes.has(file.type) && Number.isSafeInteger(file.size) && file.size > 0 && file.size <= MAX_MEDIA_BYTES;
}
