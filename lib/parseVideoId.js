const RX =
  /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})/i;

/** @param {string} input */
export function parseVideoId(input) {
  const trimmed = String(input).trim();
  const m = trimmed.match(RX);
  if (m) return m[1];

  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  return null;
}
