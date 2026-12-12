'use strict';
const ShowData = {
  games: {
    'peppermint-spin': {
      title: 'Peppermint Spin', format: 'Spin & solve', art: 'wheel-stage',
      hook: 'Spin the wheel, uncover the letters, and beat the room to the holiday phrase.',
      rules: 'Play two wheel puzzles and a shared bonus puzzle. Each consonant earns its wedge value per tile. Vowels cost $250. Skip Turn passes the wheel. Meltdown also wipes out your puzzle cash. Solve to bank at least $1,000. Other players can try one solve per turn.'
    },
    'aurora-quiz': {
      title: 'Aurora Quiz', format: 'Clue board & live buzzers', art: 'quiz-stage',
      hook: 'Pick a category, race to the buzzer, and wager on one last clue.',
      rules: 'When the buzzer turns green, tap it or press Space within 3 seconds. Start typing within 5 seconds to get 20 more to finish. A correct response wins the clue value and the board. A miss costs that value and reopens the buzzer. Find the Star Wager to bet on a solo clue with 8 seconds to start typing. In the Aurora Finale, everyone wagers privately before the clue and gets 30 seconds to answer.'
    }
  },
  wedges: [500, 'MELTDOWN', 650, 350, 800, 450, 'SKIP TURN', 900, 400, 1000, 550, 700],
  alphabet: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', vowels: 'AEIOU', bonus: 'WINTER'
};
if (typeof module !== 'undefined' && module.exports) module.exports = ShowData;
else window.ShowData = ShowData;
