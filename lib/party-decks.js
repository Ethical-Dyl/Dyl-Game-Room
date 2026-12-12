'use strict';
// Public examples only. Each deck starts with practice cards, followed by a sample tournament.
// Each entry starts with the display answer, followed by other accepted names.
const hivemind = [
  ['What goes missing halfway through wrapping a present?', 'Scissors|shears', 'Tape|scotch tape', 'Pen|marker', 'Tags|gift tags', 'Patience|my patience'],
  ['Name a drink to warm up with after sledding.', 'Hot chocolate|cocoa|hot cocoa', 'Coffee', 'Tea', 'Cider|apple cider', 'Milk'],
  ['What do you put on top of a Christmas tree?', 'Star', 'Angel', 'Bow|ribbon', 'Hat|Santa hat', 'Lights'],
  ['Name something a snowman wears.', 'Scarf', 'Hat|top hat', 'Mittens|gloves', 'Buttons', 'Boots'],
  ['Which pie disappears first at Christmas dinner?', 'Apple|apple pie', 'Pumpkin|pumpkin pie', 'Pecan|pecan pie', 'Cherry|cherry pie', 'Chocolate|chocolate pie'],

  ['Name a sound that tells you someone is at the front door.', 'Doorbell|bell', 'Knock|knocking', 'Dog barking|barking', 'Footsteps', 'Keys'],
  ['What would you pack for a snowy day on the hill?', 'Sled|toboggan', 'Gloves|mittens', 'Boots', 'Coat|jacket', 'Hat|beanie'],
  ['Name a shape you would cut out of cookie dough.', 'Star', 'Heart', 'Tree', 'Circle|round', 'Snowflake'],
  ['What do you reach for when the lights go out?', 'Flashlight|torch', 'Phone', 'Candle|candles', 'Matches', 'Blanket'],
  ['Name something you might find in a board game box.', 'Dice|die', 'Cards', 'Board', 'Tokens|pieces', 'Instructions|rules']
].map(([question, ...samples]) => ({question, samples}));

const ballpark = [
  // https://www.guinnessworldrecords.com/world-records/largest-nutcracker
  ['How tall was the working nutcracker built in Neuhausen, Germany, in 2008? Round to the nearest foot.', 33, 'feet'],
  // https://www.loc.gov/item/2023812429/
  ['In what year was “The One Horse Open Sleigh” first published?', 1857, 'year'],
  ['How many minutes are there in the twelve days of Christmas?', 17280, 'minutes'],
  // https://www.guinnessworldrecords.com/world-records/77271-tallest-christmas-tree
  ['How many lights went on Seattle’s towering Northgate Christmas tree in 1950?', 3600, 'lights'],
  // https://www.visiticeland.com/article/iceland-in-december/
  ['How many Yule Lads visit Icelandic children before Christmas?', 13, 'Yule Lads'],

  ['A baker fills seven tins with a dozen cookies each. How many cookies did they bake?', 84, 'cookies'],
  ['How many seconds are there in a quarter of an hour?', 900, 'seconds'],
  ['How many squares of every size are on a three-by-three grid?', 14, 'squares'],
  ['How many pieces are in play at the start of a chess game?', 32, 'pieces'],
  ['A paper chain starts with one link and doubles in length eight times. How many links does it have?', 256, 'links']
].map(([question, answer, unit]) => ({question, answer, unit}));

// Extra bluffs supply the rehearsal players and fill short ballots.
const fibs = [
  // https://www.polarbearsinternational.org/news-media/articles/why-polar-bears-have-black-skin/
  ['Under its fur, an adult polar bear has ___ skin.', 'black', 'pink', 'white', 'gray', 'blue', 'brown'],
  // https://www.extension.umd.edu/resource/poinsettias
  ['The bright red parts of a poinsettia are special leaves called ___.', 'bracts', 'crowns', 'sepals', 'fronds', 'florets', 'blades'],
  // https://www.wwf.org.uk/learn/fascinating-facts/emperor-penguins
  ['While keeping it warm, a male emperor penguin balances the egg on his ___.', 'feet', 'tail', 'belly', 'wings', 'nest', 'back'],
  // https://www.history.com/articles/the-origins-of-6-classic-christmas-songs
  ['At its first performance in 1818, “Silent Night” was accompanied by a ___.', 'guitar', 'flute', 'violin', 'harp', 'piano', 'cello'],

  ['A shape with eight sides is called an ___.', 'octagon', 'oval', 'arc', 'ellipse', 'icosahedron', 'angle'],
  ['The musical instrument with a keyboard, pedals and felt-covered hammers is a ___.', 'piano', 'harp', 'flute', 'violin', 'guitar', 'trumpet'],
  ['A group of lions is called a ___.', 'pride', 'parade', 'herd', 'flock', 'school', 'choir'],
  ['The planet famous for its Great Red Spot is ___.', 'Jupiter', 'Mercury', 'Venus', 'Saturn', 'Mars', 'Neptune']
].map(([question, answer, ...samples]) => ({question, answer, samples}));

module.exports = {hivemind, ballpark, 'fib-finder': fibs};
