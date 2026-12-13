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

  // The ten games take turns, one a day, in this order, then start again.
  rotation: ['code', 'cherry', 'hop', 'scale', 'twin', 'word', 'alley', 'melt', 'shake', 'odd'],

  games: {
    code:   { name: 'Candy Code', icon: 'candy' },
    word:   { name: 'Sweet Word', icon: 'lollipop' },
    hop:    { name: 'Explorer Hop', icon: 'rocket' },
    melt:   { name: 'Meltdown', icon: 'softserve' },
    twin:   { name: 'Twin Scoops', icon: 'sundae' },
    scale:  { name: 'The Heavy Gumdrop', icon: 'gumdropOrange' },
    cherry: { name: 'Who Took the Cherry?', icon: 'cherry' },
    alley:  { name: 'Asteroid Alley', icon: 'planet' },
    shake:  { name: 'Mystery Shake', icon: 'shake' },
    odd:    { name: 'Odd Scoop Out', icon: 'cone' }
  },

  // Candy Code: 10 sweets, a secret row of 5 where a sweet can repeat, 6 tries. img = a drawing in assets/d.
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
      { id: 'cherry', name: 'cherry', img: 'cherry', w: 249, h: 325 },
      { id: 'cotton', name: 'cotton candy', img: 'cotton', w: 260, h: 345 },
      { id: 'cone', name: 'ice cream cone', img: 'softserve', w: 199, h: 361 }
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

  // Meltdown: guess the treat one letter at a time, with a clue. 8 misses and the scoop is gone.
  melt: {
    misses: 8,
    phrases: [
      { t: 'MOOSE TRACKS', h: 'an ice cream flavour' }, { t: 'COTTON CANDY', h: 'a candy' },
      { t: 'WAFFLE CONE', h: 'something to hold your scoop' }, { t: 'GUMMY BEARS', h: 'a candy' },
      { t: 'MINT CHIP', h: 'an ice cream flavour' }, { t: 'SOUR BELTS', h: 'a candy' },
      { t: 'JELLY BEANS', h: 'a candy' }, { t: 'HOT CHOCOLATE', h: 'a warm drink' },
      { t: 'COOKIES AND CREAM', h: 'an ice cream flavour' }, { t: 'DEATH BY CHOCOLATE', h: 'an ice cream flavour' },
      { t: 'PISTACHIO ALMOND', h: 'an ice cream flavour' }, { t: 'RAINBOW SPRINKLES', h: 'a topping' },
      { t: 'SUGAR CONE', h: 'something to hold your scoop' }, { t: 'DOUBLE SCOOP', h: 'a way to order' },
      { t: 'LOLLIPOPS', h: 'a candy' }, { t: 'GUMBALLS', h: 'a candy' },
      { t: 'ICE CREAM SANDWICH', h: 'something on the menu' }, { t: 'POUTINE', h: 'something hot on the menu' },
      { t: 'FRENCH FRIES', h: 'something hot on the menu' }, { t: 'STRAWBERRY', h: 'an ice cream flavour' }
    ]
  },

  // Twin Scoops: the 8 flavours on the site as characters (assets/d/s-<id>.webp), two of each, 10 misses.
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
  },

  // The Heavy Gumdrop: 9 gumdrops, one heavier, 3 goes on the scale, then one pick.
  scale: { count: 9, weighs: 3, perPan: 4 },

  // Scoop characters are stacked from these parts (assets/d/l-*.webp).
  looks: { colour: ['straw', 'mint', 'choc', 'van'], head: ['none', 'top', 'party', 'bow'], eyes: ['none', 'glasses', 'shades'] },
  colourNames: { straw: 'pink', mint: 'green', choc: 'brown', van: 'cream' },

  // Who Took the Cherry?: 16 scoops, 5 questions, one accusation.
  // A question is true when the thief's part equals `is`, or (with `not`) is anything but that.
  cherry: {
    count: 16, questions: 5,
    asks: [
      { id: 'pink', text: 'pink?', key: 'colour', is: 'straw' },
      { id: 'green', text: 'green?', key: 'colour', is: 'mint' },
      { id: 'brown', text: 'brown?', key: 'colour', is: 'choc' },
      { id: 'cream', text: 'cream?', key: 'colour', is: 'van' },
      { id: 'head', text: 'wearing something on its head?', key: 'head', not: 'none' },
      { id: 'top', text: 'in a top hat?', key: 'head', is: 'top' },
      { id: 'party', text: 'in a party hat?', key: 'head', is: 'party' },
      { id: 'bow', text: 'wearing a bow?', key: 'head', is: 'bow' },
      { id: 'glasses', text: 'wearing round glasses?', key: 'eyes', is: 'glasses' },
      { id: 'shades', text: 'wearing sunglasses?', key: 'eyes', is: 'shades' },
      { id: 'stache', text: 'wearing a moustache?', key: 'stache', is: true },
      { id: 'sprinkles', text: 'covered in sprinkles?', key: 'sprinkles', is: true }
    ]
  },

  // Asteroid Alley: a 6 by 6 field, 8 cookie asteroids, 3 shields.
  alley: { w: 6, h: 6, rocks: 8, shields: 3 },

  // Mystery Shake: 0 to 3 pumps of each syrup, 6 tries.
  shake: {
    max: 3, tries: 6,
    base: [255, 250, 240], baseWeight: 2,
    brown: [150, 88, 54], brownWeight: 2.5, // one pump of each of the three makes this much chocolate
    syrups: [
      { id: 'straw', name: 'Strawberry', rgb: [255, 70, 140] },
      { id: 'blue', name: 'Blueberry', rgb: [40, 170, 255] },
      { id: 'banana', name: 'Banana', rgb: [255, 225, 50] }
    ]
  },

  // Odd Scoop Out: 25 scoops in 4 look-alike groups, one of them slightly wrong, 3 taps.
  odd: { size: 5, kinds: 4, tries: 3 }
};

// How syrups blend into a shake colour. The page uses it to show your shake; the server uses it to judge.
SS.mixShake = function (p) {
  const S = SS.data.shake, k = Math.min.apply(null, p), rgb = [0, 1, 2].map(c => {
    let sum = S.baseWeight * Math.log(S.base[c]) + S.brownWeight * k * Math.log(S.brown[c]), w = S.baseWeight + S.brownWeight * k;
    S.syrups.forEach((s, i) => { sum += (p[i] - k) * Math.log(s.rgb[c]); w += p[i] - k; });
    return Math.round(Math.exp(sum / w));
  });
  return { rgb, hex: '#' + rgb.map(v => ('0' + v.toString(16)).slice(-2)).join('') };
};
// Does a scoop character fit a question?
SS.fits = function (who, ask) { return ask.not !== undefined ? who[ask.key] !== ask.not : who[ask.key] === ask.is; };
