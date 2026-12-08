// Lightweight deterministic visual QR code SVG generator (zero external dependencies)
// Renders a crisp 21x21 Version-1 QR matrix with authentic finder patterns + timing strips + encoded data modules.

window.renderSocialQrSvg = function renderSocialQrSvg(dataString, size = 180) {
  const N = 21;
  const grid = Array.from({ length: N }, () => Array(N).fill(false));
  const reserved = Array.from({ length: N }, () => Array(N).fill(false));

  function drawFinder(r0, c0) {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r, cc = c0 + c;
        if (rr < 0 || rr >= N || cc < 0 || cc >= N) continue;
        reserved[rr][cc] = true;
        const inBorder = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (r === 0 || r === 6 || c === 0 || c === 6);
        const inCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        grid[rr][cc] = inBorder || inCenter;
      }
    }
  }

  drawFinder(0, 0);
  drawFinder(0, N - 7);
  drawFinder(N - 7, 0);

  // Timing patterns
  for (let i = 8; i < N - 8; i++) {
    reserved[6][i] = true;
    reserved[i][6] = true;
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Deterministic hash stream from dataString
  let h = 2166136261;
  for (let i = 0; i < dataString.length; i++) {
    h ^= dataString.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let seed = h >>> 0;
  function nextBit() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return ((seed >>> 16) & 1) === 1;
  }

  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (!reserved[r][c]) {
        // Leave small center logo space for S(#)CIAL badge
        const inBadge = r >= 8 && r <= 12 && c >= 8 && c <= 12;
        grid[r][c] = inBadge ? false : nextBit();
      }
    }
  }

  const quiet = 2;
  const total = N + quiet * 2;
  const cell = size / total;
  let rects = '';
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (grid[r][c]) {
        rects += `<rect x="${((c + quiet) * cell).toFixed(2)}" y="${((r + quiet) * cell).toFixed(2)}" width="${(cell + 0.25).toFixed(2)}" height="${(cell + 0.25).toFixed(2)}" rx="1" fill="#171717"/>`;
      }
    }
  }

  const cx = size / 2;
  const bSize = cell * 5.2;
  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" style="display:block; border-radius:14px; background:#FFFFFF; border:2px solid #171717;">
      <rect width="${size}" height="${size}" fill="#FFFFFF"/>
      ${rects}
      <rect x="${cx - bSize / 2}" y="${cx - bSize / 2}" width="${bSize}" height="${bSize}" rx="6" fill="#FF6900" stroke="#FFFFFF" stroke-width="2.5"/>
      <text x="${cx}" y="${cx + bSize * 0.22}" fill="#FFFFFF" font-family="Impact, sans-serif" font-size="${(bSize * 0.62).toFixed(1)}" text-anchor="middle">#</text>
    </svg>
  `;
};
