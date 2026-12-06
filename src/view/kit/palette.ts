// The workshop menus' colours: the dark woods and brass (P) and the light board (LIGHT).

export const P = {
  line: 0x24140a,
  wood: 0x5b3a22,
  woodDark: 0x3d2615,
  woodLight: 0x7a5233,
  brass: 0xd9a441,
  brassLight: 0xf7d77e,
  brassDark: 0x8f5c1d,
  paper: 0xf3e2bd,
  paperDark: 0xdcc08a,
  /** The face of a home button's medal (the top bar, the tabs): parchment, so the brown and
   *  brass icons in their black line stand out on it at about 4:1 where wood gave them 1.3:1. */
  medalFace: 0xe9d3a4,
  ink: 0x4a2c16,
  inkSoft: 0x765637,
  cream: 0xfff1d6,
  soft: 0xf0dcc0,
  red: 0xe5484d,
  /** Red words on the light board (a weakness, a warning): darker than `red` to read at 5:1. */
  redInk: 0xb23a2a,
  /** The one success green: a tick, a filled bar, a green button's face. */
  green: 0x4cc35a,
  /** Its shade: a green button's lip, a stem. */
  greenDark: 0x2b7c36,
  /** A switch or medal that is on. */
  greenOn: 0x3c9a4a,
  /** Green words on the light board (the next level, owned): 5.8:1 on the face. */
  greenInk: 0x2b6a33,
  /** Locked or not yet seen: the grey-brown of a closed card or padlock. */
  locked: 0x8a7d6a,
  /** The dark umber the battle's labels and the commander's badge are outlined in. */
  umber: 0x3e3128,
  /** The walnut's grain: thin strips 6% lighter and darker than `wood`. */
  grainLight: 0x613e25,
  grainDark: 0x56371f,
  /** Every cast shadow: under a unit on the field, under a button or a plate. */
  shade: 0x1a120c,
  /** The gold of coins and the numbers that count them; its glint. */
  gold: 0xffcf3f,
  goldLight: 0xfff3b0,
  /** The highlight band along the top of a lit button. */
  gloss: 0xffffff,
  /** The upgrade button's violet and its lip; a red button's lip. */
  violet: 0x8f5ce0,
  violetDark: 0x5a35a0,
  redDark: 0x9a2a2e,
  /** A button that cannot be used at all (not just short of gold): the taupe and its lip, dark
   *  enough that the white words on it read (4.8:1). */
  off: 0x80705a,
  offDark: 0x5a4e3f,
  /** The workshop's window light: the shaft across the room and the pool it leaves on the floor. */
  sunlight: 0xffe3a8,
  /** The sky in the workshop's window panes. */
  pane: 0xbfdbe0,
  /** The blue of a potion on the workshop's shelves (the others are violet, green, red and gold). */
  glassBlue: 0x3f8fd0,
  /** The wall's health tube in its three bands (kit/hpBand.ts): the full green's shine, the
   *  amber of a wall half down and its shine, the red's shine. */
  greenLight: 0xa6ee8c,
  amber: 0xf0a531,
  amberLight: 0xffd68a,
  redLight: 0xff9a8a,
} as const;

/** The light board's colours: the cream face, its seams and the soft insets on it. */
export const LIGHT = {
  face: 0xf8f0de,
  seam: 0xebdfc6,
  inset: 0xe6dac2,
  insetEdge: 0xcbb994,
  tile: 0xeee3cc,
  tileLip: 0xd5c4a3,
  card: 0xf6eedb,
  cardLip: 0xe0d2b4,
  wall: 0xd8c6a2,
  wallAlt: 0xdecdab,
  wallSeam: 0xc2ab82,
  bar: 0xeadcbf,
  /** Outlines on the light surfaces: brown, softer than the black line. */
  edge: 0x6e4c2f,
  crystal: 0x1767ad,
} as const;
