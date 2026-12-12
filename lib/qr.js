'use strict';
const {qrGrid} = require('../public/qr-grid');
function qrSvg(value) {
  const grid = qrGrid(value), n = grid.length;
  let path = '';
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (grid[y][x]) path += `M${x + 4},${y + 4}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 41 41" shape-rendering="crispEdges"><rect width="41" height="41" fill="white"/><path d="${
      path}" fill="#102d26"/></svg>`;
}
module.exports = {qrSvg};
