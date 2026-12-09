const COMPACT_ITEM_HEIGHT = 52;
const COMPACT_FIXED_SPACE = 220;
const COMPACT_MIN_ITEMS = 4;
const COMPACT_MAX_ITEMS = 18;

export function calculateCompactVisibleItems(viewportHeight) {
  const height = Number(viewportHeight);
  if (!Number.isFinite(height) || height <= 0) return 9;

  const availableSlots = Math.floor((height - COMPACT_FIXED_SPACE) / COMPACT_ITEM_HEIGHT);
  return Math.min(COMPACT_MAX_ITEMS, Math.max(COMPACT_MIN_ITEMS, availableSlots));
}
