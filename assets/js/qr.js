/*
 * Mock QR renderer. Draws a QR-looking SVG that is deterministic per payload
 * (same payload → same pattern). It is a visual stand-in for the camera feed,
 * not a scannable QR code.
 */
(function () {
  'use strict';

  function hash(str) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    return h1 >>> 0;
  }

  function rng(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function matrix(payload, n) {
    const grid = Array.from({ length: n }, () => new Array(n).fill(0));
    const reserved = Array.from({ length: n }, () => new Array(n).fill(false));

    function finder(r0, c0) {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = r0 + r, cc = c0 + c;
          if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
          reserved[rr][cc] = true;
          const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
          grid[rr][cc] = (r >= 0 && r <= 6 && c >= 0 && c <= 6 && ring !== 2) ? 1 : 0;
        }
      }
    }
    finder(0, 0); finder(0, n - 7); finder(n - 7, 0);

    // alignment pattern
    const a = n - 9;
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        reserved[a + r][a + c] = true;
        const ring = Math.max(Math.abs(r), Math.abs(c));
        grid[a + r][a + c] = ring === 1 ? 0 : 1;
      }
    }
    // timing patterns
    for (let i = 8; i < n - 8; i++) {
      reserved[6][i] = reserved[i][6] = true;
      grid[6][i] = grid[i][6] = i % 2 === 0 ? 1 : 0;
    }

    const rand = rng(hash(payload));
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (!reserved[r][c]) grid[r][c] = rand() < 0.48 ? 1 : 0;
      }
    }
    return grid;
  }

  function svg(payload, opts) {
    opts = opts || {};
    const n = opts.size || 25;
    const q = opts.quiet == null ? 2 : opts.quiet;
    const fg = opts.fg || '#0b0d12';
    const bg = opts.bg || '#ffffff';
    const grid = matrix(String(payload), n);
    let d = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c]) d += 'M' + (c + q) + ' ' + (r + q) + 'h1v1h-1z';
      }
    }
    const v = n + q * 2;
    return '<svg class="qr-svg" viewBox="0 0 ' + v + ' ' + v + '" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="' + v + '" height="' + v + '" fill="' + bg + '"/>' +
      '<path d="' + d + '" fill="' + fg + '"/></svg>';
  }

  window.MockQR = { svg: svg };
})();
