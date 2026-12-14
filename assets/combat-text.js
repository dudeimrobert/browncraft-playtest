const FONT = 'Georgia, serif';
const OUTLINE = 6;
const PAD_X = 13;
const PAD_Y = 10;
const MAX_LINE = 570;

function splitLines(words, width) {
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? line + ' ' + word : word;
    if (line && width(candidate) > MAX_LINE) {
      lines.push(line);
      line = word;
    } else line = candidate;
  }
  if (line) lines.push(line);
  return lines;
}

/** Measure the outlined ink before sizing its texture, not after drawing. */
export function createCombatTextBitmap(canvas, text, color) {
  const label = String(text).trim().replace(/\s+/g, ' ');
  if (!label) return null;
  const numeric = /^[+−-]?\d[\d,.]*%?$/.test(label);
  const fontSize = numeric ? 64 : 52;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const settings = () => {
    ctx.font = `700 ${fontSize}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
  };
  settings();
  const extents = line => {
    const m = ctx.measureText(line);
    return {
      halfWidth: Math.max(m.width / 2, m.actualBoundingBoxLeft || 0, m.actualBoundingBoxRight || 0),
      ascent: m.actualBoundingBoxAscent || .75 * fontSize,
      descent: Math.max(m.actualBoundingBoxDescent || 0, .16 * fontSize)
    };
  };
  const lines = numeric ? [label] : splitLines(label.split(' '), line => 2 * extents(line).halfWidth);
  const metrics = lines.map(extents);
  const halfWidth = Math.max(...metrics.map(m => m.halfWidth));
  const ascent = Math.max(...metrics.map(m => m.ascent));
  const descent = Math.max(...metrics.map(m => m.descent));
  const lineHeight = Math.ceil(Math.max(fontSize * 1.06, ascent + descent));
  canvas.width = Math.ceil(Math.min(MAX_LINE, 2 * halfWidth) + PAD_X * 2);
  canvas.height = Math.ceil(ascent + descent + PAD_Y * 2 + (lines.length - 1) * lineHeight);
  settings(); // Canvas dimensions reset state.
  ctx.lineWidth = OUTLINE;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(6,7,6,.94)';
  ctx.fillStyle = color;
  const contentWidth = canvas.width - PAD_X * 2;
  for (let i = 0; i < lines.length; i++) {
    const y = PAD_Y + ascent + lineHeight * i;
    // Only constrain an exceptionally long single token.
    const squeeze = Math.min(1, contentWidth / (metrics[i].halfWidth * 2 || 1));
    ctx.save();
    ctx.translate(canvas.width / 2, 0);
    ctx.scale(squeeze, 1);
    ctx.strokeText(lines[i], 0, y);
    ctx.fillText(lines[i], 0, y);
    ctx.restore();
  }
  const displayScale = numeric ? .40 : .36;
  return { width: canvas.width * displayScale, height: canvas.height * displayScale, lines };
}

const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

/** Projected sprite dimensions are CSS pixels, independent of camera zoom and device pixel ratio. */
export function containCombatText(anchor, center, size, viewport) {
  const { width, height } = viewport;
  if (width < 24 || height < 24 || anchor.z < -1 || anchor.z > 1
      || Math.abs(anchor.x) > 1.05 || Math.abs(anchor.y) > 1.05) return null;
  const pad = 8;
  const maxWidth = Math.min(224, width - 2 * pad);
  const maxHeight = Math.min(74, height - 2 * pad);
  const fit = Math.min(1, maxWidth / size.width, maxHeight / size.height);
  const w = size.width * fit, h = size.height * fit;
  const mx = (w + 2 * pad) / width, my = (h + 2 * pad) / height;
  return { x: clamp(center.x, -1 + mx, 1 - mx), y: clamp(center.y, -1 + my, 1 - my), w, h };
}
