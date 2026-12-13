/* Sweet Stuff daily game: the preset "database" for the preview.
   Everything the owner would later set from the dashboard, and every puzzle list, lives in this one file.
   Nothing here talks to a server. */
window.SS = window.SS || {};
SS.data = {
  settings: {
    tz: 'America/Toronto',
    prizes: 1,                 // free scoops given away today (the owner's daily number; starts at 1)
    drawLabel: '3:00 pm',      // the draw time, every day
    prize: 'scoop'             // "1 free scoop", "3 free scoops"
  },

  // Made-up numbers so the page looks lived-in. The real ones come from the server.
  sample: { played: 47, solved: 31 },

  // Which game runs on which weekday. 0 = Sunday.
  schedule: ['word', 'code', 'word', 'hop', 'melt', 'twin', 'code'],

  games: {
    code: { name: 'Candy Code', icon: 'candy' },
    word: { name: 'Sweet Word', icon: 'lollipop' },
    hop:  { name: 'Explorer Hop', icon: 'rocket' },
    melt: { name: 'Meltdown', icon: 'softserve' },
    twin: { name: 'Twin Scoops', icon: 'sundae' }
  },

  // Candy Code: 8 sweets, a secret row of 5, 6 tries. img = a drawing in assets/d.
  code: {
    slots: 5, tries: 6,
    sweets: [
      { id: 'bear', name: 'gummy bear', img: 'bearGreen', w: 272, h: 351 },
      { id: 'lolly', name: 'lollipop', img: 'lollipop', w: 245, h: 357 },
      { id: 'candy', name: 'wrapped candy', img: 'candy', w: 357, h: 160 },
      { id: 'gumdrop', name: 'gumdrop', img: 'gumdropPurple', w: 224, h: 253 },
      { id: 'donut', name: 'donut', img: 'donutPink', w: 311, h: 308 },
      { id: 'cookie', name: 'cookie', img: 'cookie', w: 319, h: 316 },
      { id: 'pop', name: 'popsicle', img: 'popsicle', w: 184, h: 334 },
      { id: 'cherry', name: 'cherry', img: 'cherry', w: 249, h: 325 }
    ]
  },

  // Sweet Word: one 5-letter word a day, 6 tries.
  word: {
    tries: 6,
    words: ['SCOOP', 'FUDGE', 'SWIRL', 'CANDY', 'SUGAR', 'MINTY', 'TAFFY', 'LOLLY', 'CREAM', 'WAFER',
      'SYRUP', 'MOCHA', 'LEMON', 'PEACH', 'BERRY', 'TREAT', 'SWEET', 'GUMMY', 'JELLY', 'FIZZY',
      'TWIST', 'FROST', 'MAPLE', 'MANGO', 'COCOA', 'HONEY', 'MELON', 'GRAPE', 'APPLE', 'FRIES',
      'GRAVY', 'CURDS', 'PATTY', 'ICING', 'CONES', 'SPOON', 'SHAKE', 'FLOAT', 'CHIPS', 'DONUT']
  },

  // Explorer Hop: a 6 by 6 map, 5 hops.
  hop: { size: 6, tries: 5 },

  // Meltdown: guess the treat one letter at a time. 6 misses and the scoop is gone.
  melt: {
    misses: 6,
    phrases: ['MOOSE TRACKS', 'COTTON CANDY', 'WAFFLE CONE', 'GUMMY BEARS', 'MINT CHIP', 'SOUR BELTS',
      'JELLY BEANS', 'HOT CHOCOLATE', 'COOKIES AND CREAM', 'DEATH BY CHOCOLATE', 'PISTACHIO ALMOND',
      'RAINBOW SPRINKLES', 'SUGAR CONE', 'DOUBLE SCOOP', 'LOLLIPOPS', 'GUMBALLS', 'ICE CREAM SANDWICH',
      'POUTINE', 'BLAST OFF', 'STRAWBERRY']
  },

  // Twin Scoops: the 8 flavours on the site, two of each, 10 misses.
  twin: {
    misses: 10,
    flavours: [
      { id: 'moose', name: 'Moose Tracks' },
      { id: 'cpbw', name: 'Chocolate Peanut Butter Waffle' },
      { id: 'cnc', name: 'Cookies & Cream' },
      { id: 'mint', name: 'Mint Chip' },
      { id: 'straw', name: 'Strawberry' },
      { id: 'pist', name: 'Pistachio Almond' },
      { id: 'dbc', name: 'Death by Chocolate' },
      { id: 'van', name: 'Vanilla' }
    ]
  }
};
