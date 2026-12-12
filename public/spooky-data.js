'use strict';
const SpookyGames = {
  manor: {
    title: 'Blackout at Mistletoe Manor',
    short: 'Mistletoe Manor',
    format: 'Two 5v5 rooms · one finish line',
    group: 10,
    tile: 0,
    prizes: ['Key +2', 'First out +8', 'Crown +20'],
    hook: 'Race 19 other lanterns through three haunted floors. Escape all three first to win the crown.',
    rules:
        'Collect both keys and reach the door. Keys earn 2 points each. Across both rooms, the first escape earns 8 more, second and third earn 6, fourth through sixth earn 5, and later escapes earn 4. The first crew with three escapes in each match earns 1 each. First to escape all three floors wins the 20-point manor crown. An exact dead heat is settled by a draw. Touch the ghost and you lose your keys and their points and return to the entrance. Cross when it disappears. Amber warns it is returning.',
    control: 'Drag to both keys, then the door. Cross when the ghost vanishes.',
    keyboard: 'Use the arrow keys to walk.',
    rounds: 3,
    seconds: 40,
    unit: 'Floor',
    crownPoints: 20,
    metric: 'points'
  },
  seance: {
    title: 'Séance and Desist',
    short: 'Séance and Desist',
    format: 'Four spirit pinball tables',
    group: 5,
    tile: 1,
    prizes: ['Candle +1', 'Portal +3', 'Gold +5'],
    hook: 'Flick your spirit puck off candle bumpers and into a glowing portal.',
    rules:
        'Swipe in the direction you want to shoot. Hold a swipe to see the first bank. A longer swipe hits harder. Each new candle bumper earns 1 point per shot. Sink the puck in a portal for 3 points, or 5 in the gold portal. All five pucks can knock each other off course.',
    control: 'Swipe toward a portal. Hold to see the bounce, then lift to shoot.',
    keyboard: 'Aim with the arrows and press Space to shoot.',
    rounds: 3,
    seconds: 32,
    unit: 'Table',
    metric: 'points'
  },
  guestbook: {
    title: 'Ghosted Guestbook',
    short: 'Ghosted Guestbook',
    format: 'Ten head-to-head ink duels',
    group: 2,
    tile: 4,
    prizes: ['Ghost +2', 'Gold +4', 'Double +2'],
    hook: 'Lasso drifting ghosts in ink before your rival gets there.',
    rules:
        'Draw a tight closed loop around a ghost and lift your finger at the start. A check at the start of your loop means you can lift for a catch. Each ghost is 2 points and a gold ghost is 4. Catch two with one loop for a 2-point bonus. An inkblot inside the loop spoils the catch. Rivals share one page.',
    control: 'Circle a ghost and lift at the check. Avoid the inkblots.',
    keyboard: 'Move the quill with the arrows. Space stamps a small ring at its tip.',
    rounds: 3,
    seconds: 32,
    unit: 'Page',
    metric: 'points'
  }
};
if (typeof module !== 'undefined' && module.exports)
  module.exports = SpookyGames;
else
  window.SpookyGames = SpookyGames;
