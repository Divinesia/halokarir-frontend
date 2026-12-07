export const BLOG_COVER_WIDTH = 1600;
export const BLOG_COVER_HEIGHT = 900;
const clamp01 = n => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0.5));

// Coordinates in output pixels: preview and export use the same transform.
export function getBlogCoverLayout(sourceWidth, sourceHeight, { mode = 'crop', zoom = 1, x = 0.5, y = 0.5, outputWidth = BLOG_COVER_WIDTH, outputHeight = BLOG_COVER_HEIGHT } = {}) {
  if (!Number.isFinite(sourceWidth) || !Number.isFinite(sourceHeight) || sourceWidth <= 0 || sourceHeight <= 0) throw new Error('Invalid image dimensions');
  const fit = mode === 'fit';
  const factor = fit ? Math.min : Math.max;
  const scale = factor(outputWidth / sourceWidth, outputHeight / sourceHeight) * (fit ? 1 : Math.max(1, Math.min(3, Number.isFinite(zoom) ? zoom : 1)));
  const width = sourceWidth * scale;
  const height = sourceHeight * scale;
  const overflowX = Math.max(0, width - outputWidth);
  const overflowY = Math.max(0, height - outputHeight);
  return {
    x: fit ? (outputWidth - width) / 2 : -overflowX * clamp01(x),
    y: fit ? (outputHeight - height) / 2 : -overflowY * clamp01(y),
    width, height, overflowX, overflowY,
  };
}
