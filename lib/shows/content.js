'use strict';
// Answers and accepted alternatives stay on the laptop until the reveal.
const puzzles = [
  ['Holiday mishap','THE CAT IS IN THE TREE'], ['Holiday kitchen','SAVE ROOM FOR DESSERT'],
  ['Under the tree','THE PRESENT THAT RATTLES'], ['Snow day','A CARROT FOR THE SNOWMAN'],
  ['Family tradition','ONE MORE GROUP PHOTO'], ['Holiday mishap','THE TAPE IS STUCK TO MY SWEATER'],
  ['Things we say','WHO HID THE GOOD SCISSORS'], ['Holiday kitchen','HOT COCOA WITH EXTRA MARSHMALLOWS'],
  ['Family tradition','MATCHING PAJAMAS AT MIDNIGHT'], ['Around the house','A WREATH ON THE FRONT DOOR'],
  ['Holiday mishap','ONE BULB SHORT OF A FULL STRING'], ['Under the tree','SHAKE IT BEFORE YOU OPEN IT'],
  ['Things we say','SAVE THE WRAPPING PAPER'], ['Holiday kitchen','CINNAMON ROLLS IN THE OVEN'],
  ['Snow day','THE GREAT BACKYARD SNOWBALL FIGHT'], ['Family tradition','EVERYONE SQUEEZE ONTO THE COUCH'],
  ['Holiday mishap','SOME ASSEMBLY REQUIRED'], ['Things we say','THAT COOKIE WAS FOR SANTA'],
  ['Holiday kitchen','THE DISAPPEARING PECAN PIE'], ['Around the house','A STOCKING FOR THE DOG']
];
const bonuses = [
  ['In the kitchen','GINGERBREAD HOUSE'], ['Winter wardrobe','FUZZY MITTENS'],
  ['Sweet treat','PEPPERMINT BARK'], ['Holiday decoration','POPCORN GARLAND'],
  ['Under the tree','A WINDUP ROBOT'], ['Winter weather','A FRESH BLANKET OF SNOW'],
  ['Sweet treat','CANDIED PECANS'], ['Family tradition','MIDNIGHT COCOA'],
  ['Winter wardrobe','A PLAID SCARF'], ['Holiday decoration','A VELVET BOW']
];
// Each category has two original clues at each of the three values.
const categories = {
  'Holiday kitchen': [
    [['This red-and-white striped candy usually has a hooked end.','candy cane','candy canes'],['Also a way to raise a glass, this word follows “French” on a breakfast menu.','toast']],
    [['This spice is the dried inner bark that curls into fragrant sticks.','cinnamon'],['This tart red berry is cooked into a sauce or strung with popcorn.','cranberry','cranberries']],
    [['This almond-and-sugar paste is shaped into tiny holiday fruits.','marzipan'],['Its French name means “burnt cream,” and a spoon cracks its sugar lid.','crème brûlée','creme brulee']]
  ],
  'Reel Christmas': [
    [['Kevin McCallister defends his house in this 1990 movie.','Home Alone'],['In this film, Buddy leaves the North Pole to find his father in New York.','Elf']],
    [['This green Dr. Seuss character lives above Whoville.','Grinch','The Grinch'],['This train takes children to the North Pole in a book by Chris Van Allsburg.','The Polar Express','Polar Express']],
    [['George Bailey lives in Bedford Falls in this holiday film.','It’s a Wonderful Life','Its a Wonderful Life'],['Jack Skellington discovers Christmas Town in this stop-motion film.','The Nightmare Before Christmas','Nightmare Before Christmas']]
  ],
  'Winter science': [
    [['A coat of this frozen form of water makes a rink slippery.','ice'],['This instrument measures temperature in degrees.','thermometer','a thermometer']],
    [['A single snow crystal usually displays this many sides or arms.','six','6'],['This force pulls a sled downhill.','gravity','gravitation']],
    [['When ice changes directly into water vapor, it undergoes this process.','sublimation'],['This shortest day of the year in a hemisphere shares its name with a winter astronomical event.','winter solstice','the solstice','solstice']]
  ],
  'Name that place': [
    [['The Eiffel Tower rises over this city.','Paris'],['This country with a maple leaf on its flag lies north of the contiguous United States.','Canada']],
    [['This mountain range separates much of France from Spain.','Pyrenees','the Pyrenees'],['The Brandenburg Gate stands in this German capital.','Berlin']],
    [['Reykjavík is the capital of this island country.','Iceland'],['Lapland extends across several countries, including this one whose capital is Helsinki.','Finland']]
  ],
  'Toy cupboard': [
    [['On a standard six-sided die, this many dots appear on the highest face.','six','6'],['The goal of this strategy game is to checkmate the opposing king.','chess']],
    [['This board game uses the suspects Miss Scarlet and Colonel Mustard.','Clue','Cluedo'],['This pencil-and-paper game ends with three Xs or Os in a row.','tic tac toe','noughts and crosses']],
    [['There are this many small squares on a standard chessboard.','64','sixty four'],['This puzzle has six solid-color faces when solved and is named for a Hungarian inventor.','Rubik’s Cube','Rubiks Cube','Rubik cube']]
  ],
  'Words at play': [
    [['This word means both a tree’s outer layer and the sound a dog makes.','bark'],['This word can mean a wrapped gift or someone who is here.','present']],
    [['Silent becomes this six-letter verb for paying attention when its letters are rearranged.','listen'],['This five-letter word means the same thing as “tiny” and rhymes with “hall.”','small']],
    [['Level and radar are examples of this type of word that reads the same backward.','palindrome','palindromes'],['This word for a short sleep is hidden across the words “an apple.”','nap']]
  ],
  'Festive fiction': [
    [['This boy who never grows up takes Wendy to Neverland.','Peter Pan'],['This author gave Ebenezer Scrooge a Christmas Eve visit from the spirits.','Charles Dickens','Dickens']],
    [['This former business partner visits Scrooge wearing heavy chains.','Jacob Marley','Marley'],['In The Lion, the Witch and the Wardrobe, a wardrobe leads into this land.','Narnia']],
    [['Clara’s toy fights this crowned rodent in The Nutcracker.','Mouse King','the Mouse King','King of the Mice'],['This last name belongs to the sisters Meg, Jo, Beth, and Amy in Little Women.','March','the March family','March family']]
  ],
  'Music box': [
    [['This keyboard instrument’s full-size modern version has 88 keys.','piano','a piano'],['You strike this three-sided metal instrument with a beater.','triangle','a triangle']],
    [['This brass instrument usually has three valves and shares its name with an elephant’s call.','trumpet','a trumpet'],['This instrument rests under the chin and is the highest-pitched member of the standard orchestral string family.','violin','a violin']],
    [['This Russian composer wrote the ballet The Nutcracker.','Pyotr Ilyich Tchaikovsky','Tchaikovsky','Peter Tchaikovsky'],['The name of this tuned percussion instrument with wooden bars begins with X.','xylophone','a xylophone']]
  ]
};
const finals = [
  ['Holiday literature','The original title page calls this Dickens story “a ghost story of Christmas.”','A Christmas Carol','Christmas Carol'],
  ['The winter sky','This star near the north celestial pole is also called the North Star.','Polaris'],
  ['World capitals','This Italian capital surrounds the independent state of Vatican City.','Rome','Roma'],
  ['Classic toys','Named for a United States president, this stuffed toy became popular in the early 1900s.','teddy bear','teddy bears'],
  ['Holiday ballet','In The Nutcracker, this fairy dances to the bell-like sound of the celesta.','Sugar Plum Fairy','the Sugarplum Fairy','Sugarplum Fairy'],
  ['On the calendar','This month takes its English name from the Roman god Janus.','January']
];
module.exports={puzzles,bonuses,categories,finals};
