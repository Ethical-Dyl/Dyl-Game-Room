'use strict';
const StudioData = {
  games: {
    'sketch-spot': {
      title: 'Sketch & Spot', rounds: 3, format: 'Drawing & blind voting',
      hook: 'Draw the same ridiculous Christmas scene. Pick your favorite when the gallery opens.',
      rules: 'Your share of the votes earns points. A clean sweep earns a bonus. The third and final drawing pays double.'
    }
  },
  inks: [['Charcoal', '#22253d'], ['Cranberry', '#e42b4d'], ['Fir', '#008264'],
    ['Gold', '#ed9a0d'], ['Blue', '#2570d9'], ['Plum', '#8947bd'], ['Coral', '#fc7558'], ['Eraser', '#fffaf0']],
  widths: [1.8, 3.6, 8],
  // Use the same rounded path on the drawing pad and the anonymous gallery card.
  curve(xy) {
    let d = `M${xy[0]} ${xy[1]}`;
    for (let i=2; i<xy.length-2; i+=2)
      d += `Q${xy[i]} ${xy[i+1]} ${(xy[i]+xy[i+2])/2} ${(xy[i+1]+xy[i+3])/2}`;
    return d + `L${xy.at(-2)} ${xy.at(-1)}`;
  },
  maxStrokes: 100, maxPoints: 1800
};
if (typeof module !== 'undefined' && module.exports) module.exports = StudioData;
else window.StudioData = StudioData;
