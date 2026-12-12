'use strict';
const modes = {
  trivia: {
    name: 'Family Trivia',
    short: 'Trivia',
    color: 'berry',
    number: '01',
    glyph: '✷',
    theme: 'The family archives',
    description: 'Who knows your family best? Answer 21 questions written by the people in this room.',
    rules:
        'Each correct answer earns one point. You can change your pick until everyone has answered or 15 seconds are up. Then the room sees the answer for five seconds.'
  },
  stocking: {
    name: 'Stocking Switcheroo',
    short: 'Switcheroo',
    color: 'blue',
    number: '02',
    glyph: '◆',
    theme: 'By the fire',
    description: 'Follow the golden star as the stockings swing and trade places.',
    rules:
        'Watch the star drop into a stocking. Track it through the shuffle, then tap that stocking. Five rounds get faster. Win up to nine stars.'
  },
  hivemind: {
    name: 'Hivemind',
    short: 'Hivemind',
    color: 'gold',
    number: '03',
    theme: 'The holiday hive',
    description: 'Think like the family. The more people who give your answer, the better.',
    rules: 'Send one short answer to each of five prompts. Every match helps. A solo answer earns nothing.'
  },
  ballpark: {
    name: 'Ballpark',
    short: 'Ballpark',
    color: 'blue',
    number: '04',
    theme: 'The weighing station',
    description: 'Guess five holiday numbers. Get close to score, or take the bonus for closest.',
    rules: 'Enter a whole number. Closer guesses earn more. Closest gets 250 extra, and the fifth round counts double.'
  },
  'fib-finder': {
    name: 'Fib Finder',
    short: 'Fib Finder',
    color: 'plum',
    number: '05',
    theme: 'The fox’s casebook',
    description: 'Write a convincing bluff, then find the truth at your table. Fool a relative for extra points.',
    rules: 'Pick the truth for 1,000 points. Each vote for your bluff pays 500, shared if bluffs match. New tables each round. Round four counts double.'
  }
};
const deer = [
  ['Comet', '☄', 'teal'], ['Holly', '❧', 'green'], ['Pip', '✿', 'pink'], ['Blitz', 'ϟ', 'gold'],
  ['Frost', '❄', 'blue'], ['Star', '★', 'red']
];
const challengeNames = {
  silent: 'Silent Night',
  estimate: 'Ornament Estimate',
  lineup: 'Reindeer Lineup'
};
const practicePlayoffs = {
  silent: {players:2, rules:'Start a hidden stopwatch. Count silently to twelve and tap Stop. Closest to twelve seconds wins.'},
  estimate: {players:4, rules:'Look closely at the tree and guess the number of ornaments. Closest guess opens earlier.'},
  lineup: {players:6, rules:'Study six reindeer, then rebuild their order. Each correctly ordered pair earns one point.'}
};
const practiceQuestions = [
  ['What do you traditionally hang by the fireplace?', 'Stockings', 'Skates', 'Mittens', 'Garlands'],
  [
    'In The Nutcracker, what is the Prince first disguised as?', 'A nutcracker', 'A bell', 'A snowman',
    'A candle'
  ],
  ['Which plant is often associated with a holiday kiss?', 'Mistletoe', 'Rosemary', 'Holly', 'Ivy'],
  ['How many sides does a typical snow crystal have?', 'Six', 'Four', 'Five', 'Eight'],
  [
    'What do you pull apart at the table to find a paper crown?', 'A Christmas cracker', 'A bauble',
    'A stocking', 'A candy cane'
  ],
  ['What color are the berries on traditional holly?', 'Red', 'Blue', 'Gold', 'White'],
  ['Which spice gives gingerbread its name?', 'Ginger', 'Cinnamon', 'Nutmeg', 'Clove'],
  [
    'In the song, what did my true love give on the first day?', 'A partridge', 'A turtle dove',
    'A gold ring', 'A calling bird'
  ],
  ['How many rings feature in The Twelve Days of Christmas?', 'Five', 'Three', 'Six', 'Eight'],
  ['What is the name of the red-nosed reindeer?', 'Rudolph', 'Comet', 'Prancer', 'Vixen'],
  ['What is a Yule log cake shaped like?', 'A fallen tree trunk', 'A lantern', 'A wreath', 'A sleigh'],
  [
    'Which item is commonly made from stripes of red and white sugar?', 'Candy cane', 'Ginger snap',
    'Fruitcake', 'Marshmallow'
  ],
  ['What does a snow globe usually contain around its scene?', 'Liquid', 'Sand', 'Wax', 'Flour'],
  ['Which ballet features the Sugar Plum Fairy?', 'The Nutcracker', 'Swan Lake', 'Giselle', 'Coppélia'],
  ['What do carolers usually do together?', 'Sing', 'Skate', 'Wrap gifts', 'Ring doorbells in silence'],
  ['Which decoration is a ring of evergreen branches?', 'A wreath', 'A stocking', 'Tinsel', 'A ribbon'],
  ['What is often placed on top of a Christmas tree?', 'A star', 'A boot', 'A mitten', 'A drum'],
  [
    'What does a traditional advent calendar count down to?', 'Christmas', 'New Year’s Eve',
    'The solstice', 'Boxing Day'
  ],
  [
    'Which treat is usually built with icing for mortar?', 'Gingerbread house', 'Yule log', 'Sugar plum',
    'Fruitcake'
  ],
  ['What do sleigh bells do when shaken?', 'Jingle', 'Whistle', 'Hiss', 'Buzz'],
  ['What month contains Christmas Day?', 'December', 'November', 'January', 'February']
];
const botNames = [
  'Holly', 'Jasper', 'Noel', 'Juniper', 'Cleo', 'Robin', 'Wren', 'Arthur', 'Mabel', 'Theo', 'Ember',
  'Pearl', 'Ivy', 'Jules', 'Cora', 'Beau', 'Fern', 'Alma', 'Kit'
];
const data = {
  modes,
  deer,
  challengeNames,
  practicePlayoffs,
  practiceQuestions,
  botNames
};
if (typeof module !== 'undefined' && module.exports)
  module.exports = data;
else
  globalThis.GiftData = {modes, deer, challengeNames, practicePlayoffs};
