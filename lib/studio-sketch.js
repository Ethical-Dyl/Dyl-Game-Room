'use strict';
const C = require('./core');
const {inks, widths, curve, maxStrokes, maxPoints} = require('../public/studio-data');

const prompts = [
  ['snowman', 'A snowman who booked a beach vacation'],
  ['tree', 'A Christmas tree trying ice skating for the first time'],
  ['mug', 'A marshmallow taking a hot cocoa bath'],
  ['gift', 'A present making a break for the door'],
  ['penguin', 'A penguin in a sweater three sizes too big'],
  ['cat', 'A cat caught in the Christmas lights'],
  ['cookie', 'A gingerbread kid doing a cartwheel'],
  ['snowman', 'A snowman trying to look cool for the family photo'],
  ['gift', 'A Christmas present running late to its own party']
];

// The two rehearsal guests draw the current subject in their own colors and poses.
function guestDrawing(subject, variant) {
  const strokes = [], accent = variant ? 2 : 1;
  const line = (ink, ...xy) => strokes.push([ink, xy]);
  function oval(ink, x, y, w, h) {
    const points = [];
    for (let i = 0; i <= 20; i++) {
      const a = i * Math.PI / 10;
      points.push(Math.round(x + Math.cos(a) * w), Math.round(y + Math.sin(a) * h));
    }
    line(ink, ...points);
  }
  if (subject === 'snowman') {
    oval(4, 145, 125, 44, 40); oval(4, 145, 70, 30, 27);
    line(0, 117, 64, 171, 64); line(0, 122, 65, 126, 74, 137, 74, 141, 65, 146, 65, 151, 74, 162, 74, 168, 65);
    line(3, 146, 77, 160, 78, 146, 81); line(accent, 118, 90, 167, 94, 161, 103, 150, 100, 155, 119, 145, 117, 140, 99, 119, 97);
    line(0, 105, 122, 84, 104, 76, variant ? 84 : 105); line(0, 187, 118, 213, 91, 223, 94);
    oval(3, 230, 42, 14, 14); line(3, 208, 42, 200, 41); line(3, 230, 19, 231, 12);
  } else if (subject === 'tree') {
    line(2, 151, 22, 122, 66, 136, 62, 103, 108, 125, 104, 91, 141, 187, 141, 170, 109, 187, 111, 161, 70, 176, 73, 151, 22);
    line(0, 125, 142, 123, 162, 101, 161, 96, 154); line(0, 155, 141, 166, 161, 188, 157, 193, 147);
    line(4, 89, 167, 128, 169, 133, 162); line(4, 159, 169, 191, 164, 198, 155);
    line(3, 114, 99, 132, 105, 154, 102, 169, 94); oval(accent, 148, 70, 5, 5); oval(1, 123, 120, 5, 5);
  } else if (subject === 'mug') {
    oval(0, 139, 91, 52, 14); line(accent, 87, 91, 94, 143, 108, 158, 164, 158, 179, 142, 191, 91);
    line(accent, 190, 99, 210, 94, 219, 103, 217, 119, 201, 132, 183, 131);
    line(0, 122, 91, 120, 66, 129, 60, 148, 61, 155, 70, 155, 92); oval(0, 130, 75, 1, 1); oval(0, 145, 75, 1, 1);
    line(1, 132, 83, 138, 86, 143, 82); line(4, 102, 71, 98, 58, 105, 47, 101, 36);
    line(4, 168, 76, 176, 64, 170, 53, 175, 43); oval(3, 138, 126, 8, 8);
  } else if (subject === 'penguin') {
    oval(0,150,63,41,38); oval(0,137,52,2,4); oval(0,163,52,2,4);
    line(3,139,66,150,63,163,66,149,78,139,66);
    oval(3,128,163,18,6); oval(3,172,163,18,6);
    line(accent,93,83,46,121,70,144,93,121,87,163,216,161,207,117,233,141,253,116,206,82,93,83);
    line(2,99,106,118,126,132,104,148,127,166,103,184,126,202,104);
    line(1,107,141,194,141); line(1,100,150,208,150);
  } else if (subject === 'cat') {
    line(0,96,83,85,23,125,52,172,51,210,21,204,84,209,141,142,147,88,136,96,83);
    for (const x of [122,173]) oval(0,x,82,3,5);
    line(6,142,93,152,93,147,99,142,93); line(0,138,102,141,110,147,102,152,110,157,102);
    line(2,92,95,56,138,213,115,241,151,84,171,77,139,191,96,237,116);
    for (let i=0;i<7;i++) oval(1+i%6,89+i*20,165-i,5,7);
    for (let i=0;i<5;i++) oval(1+(i+2)%6,98+i*24,139-i*9,4,7);
  } else if (subject === 'cookie') {
    oval(3,109,123,30,31); oval(0,96,121,2,2); oval(0,110,135,2,2);
    line(1,109,109,129,104,123,127);
    line(3,135,111,105,73,84,42,108,36,142,73,171,25,198,29,173,74,219,65,242,83,169,103,175,155,146,158,135,111);
    oval(accent,148,96,4,4); oval(1,159,87,4,4);
    line(4,64,163,203,163); line(4,78,89,59,100,56,126);
    line(4,92,171,166,171);
  } else {
    line(accent, 108, 80, 181, 70, 190, 121, 118, 132, 108, 80);
    line(2, 104, 75, 185, 64, 188, 77, 106, 89, 104, 75); line(2, 140, 73, 150, 128, 158, 126, 148, 72);
    line(2, 145, 69, 122, 55, 120, 47, 131, 46, 145, 69, 154, 44, 165, 43, 164, 53, 145, 69);
    line(0, 129, 132, 111, 151, 87, 145, 80, 151); line(0, 168, 127, 188, 138, 182, 156, 198, 153);
    line(4, 68, 90, 95, 88); line(4, 57, 105, 92, 102); line(4, 80, 116, 99, 113);
  }
  if (variant) {
    for (const [,coords] of strokes) for (let i = 0; i < coords.length; i += 2)
      coords[i] = 300 - coords[i];
    for (const [x,y] of [[40,58],[254,114],[68,157]]) {
      line(3,x-7,y,x+7,y); line(3,x,y-7,x,y+7);
    }
  }
  return strokes;
}

function validate(strokes) {
  C.requireRule(Array.isArray(strokes) && strokes.length <= maxStrokes, 'This sketch has too many strokes.');
  let points = 0;
  for (const stroke of strokes) {
    C.requireRule(Array.isArray(stroke) && (stroke.length === 2 || stroke.length === 3), 'Send a complete pencil stroke.');
    const [ink, xy, size = 1] = stroke;
    C.requireRule(Number.isInteger(size) && widths[size], 'Choose a brush size.');
    C.requireRule(Number.isInteger(ink) && inks[ink] && Array.isArray(xy) && xy.length >= 2 && xy.length % 2 === 0,
      'Choose a pencil and draw on the paper.');
    points += xy.length / 2;
    C.requireRule(points <= maxPoints && xy.every((v, i) => Number.isInteger(v) && v >= 0 && v <= (i % 2 ? 200 : 300)),
      'The sketch must fit on the paper.');
  }
}
function svg(strokes) {
  const lines = strokes.map(([ink, xy, size = 1]) => {
    const color = inks[ink][1], width = widths[size];
    if (xy.length === 2) return `<circle cx="${xy[0]}" cy="${xy[1]}" r="${width/2}" fill="${color}"/>`;
    const shape = xy.length === 4 ? `polyline points="${xy.join(' ')}"` : `path d="${curve(xy)}"`;
    return `<${shape} stroke="${color}" stroke-width="${width}"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><rect width="300" height="200" fill="#fffaf0"/><g fill="none" stroke-linejoin="round" stroke-linecap="round">${lines.join('')}</g></svg>`;
}

// Ported from Doot's drawvote aggregate and shared scoring. See public/doot-LICENSE.txt.
function points(votes, total, finalRound) {
  const share = total ? Math.round(1000 * votes / total) : 0;
  const sweep = total > 1 && votes === total ? 500 : 0;
  // In a 20-person gallery a single vote must beat an entry with no votes.
  return (share + sweep) * (finalRound ? 2 : 1);
}
module.exports = {prompts, guestDrawing, validate, svg, points};
