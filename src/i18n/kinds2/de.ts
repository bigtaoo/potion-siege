// The tide, stone and umbra potions' words; key for key with kinds2/en.ts.
import type { Kinds2Table } from './en';

export const kinds2: Kinds2Table = {
  hero: { tide: 'Gezeitentrank', stone: 'Steintrank', umbra: 'Schattentrank' },
  role: { tide: 'Welle · Nässe', stone: 'Beben · Betäubung', umbra: 'Fluch · Hinrichtung' },
  temper: {
    tide: 'Verspielt: blubbert, kichert und spritzt dich nass',
    stone: 'Stur: Brauen runter, langsames Nicken, sitzt lieber',
    umbra: 'Distanziert: flackert ein und aus, ein Seitenblick, ein langsames Grinsen',
  },
  skill: {
    tideDamage: { name: 'Hochwasser', desc: 'Gezeitentränke +40% Schaden' },
    tideReach: { name: 'Dünung', desc: 'Wellen 15% breiter' },
    tideSurge: { name: 'Sturzflut', desc: 'Jede 4. Welle ist doppelt so groß' },
    tideRiptide: { name: 'Sog', desc: 'Durchnässte Feinde durchnässen beim Tod alles in ihrer Nähe' },
    tideStorm: { name: 'Sturmflut', desc: 'Stromstoß ignoriert seine Abklingzeit und trifft 12 Feinde' },
    stoneDamage: { name: 'Grundgestein', desc: 'Steintränke +40% Schaden' },
    stoneReach: { name: 'Weites Beben', desc: 'Beben 15% breiter' },
    stoneTremor: { name: 'Erdzittern', desc: 'Beben betäuben auch Bosse, 0,2 s (einmal alle 4 s)' },
    stoneShatter: { name: 'Zersplittern', desc: 'Ein Beben zerbricht Schildkrötenschilde; Eliten erleiden 50% mehr' },
    stoneVolcano: { name: 'Vulkan', desc: 'Magmapfützen 50% breiter und doppelt so lang' },
    umbraDamage: { name: 'Dämmerung', desc: 'Schattentränke +40% Schaden' },
    umbraHex: { name: 'Tiefer Fluch', desc: 'Verfluchte Feinde erleiden 4% mehr Schaden' },
    umbraReap: { name: 'Sense', desc: 'Richtet 3% mehr der Lebenspunkte eines Feindes hin' },
    umbraNight: { name: 'Einbruch der Nacht', desc: 'Eine Hinrichtung verflucht alles in der Nähe' },
    umbraTwilight: { name: 'Zwielicht', desc: 'Finsternis stoppt Bosse 1 s lang; Strahlen durchdringen Verfluchte mit voller Stärke' },
  },
  perk: {
    tidePlus: 'Nässe bremst 5% stärker',
    stonePlus: 'Betäubung hält 0,1 s länger',
    umbraPlus: 'Schattentränke +15% Schaden',
  },
  talent: {
    tide: {
      a: { name: 'Fernwelle', desc: 'Wellen 25% breiter' },
      b: { name: 'Lange Nässe', desc: 'Nässe hält 2 s länger' },
      c: { name: 'Ebbe', desc: 'Eine Welle, die 5 oder mehr trifft, heilt die Mauer ein wenig' },
      d: { name: 'Unterströmung', desc: 'Durchnässte Feinde werden einen Schritt zurückgezogen' },
    },
    stone: {
      a: { name: 'Nachbeben', desc: 'Der Boden bebt 0,5 s später erneut, mit 40%' },
      b: { name: 'Verwerfung', desc: 'Betäubung hält 0,2 s länger' },
      c: { name: 'Bollwerk', desc: 'Ein Beben gegen einen Feind an der Mauer heilt die Mauer ein wenig' },
      d: { name: 'Rollstein', desc: 'Jeder 5. Wurf ist ein Felsbrocken, der die Straße hinabrollt' },
    },
    umbra: {
      a: { name: 'Ernte', desc: 'Richtet 4% mehr der Lebenspunkte eines Feindes hin' },
      b: { name: 'Langer Fluch', desc: 'Fluch hält 3 s länger' },
      c: { name: 'Nachtschnitter', desc: 'Jede Hinrichtung lädt den Kommandanten um 1 auf' },
      d: { name: 'Gespaltener Schatten', desc: 'Jeder 6. Wurf trifft 3 Ziele' },
    },
  },
  codex: {
    rx: {
      conduct: 'Stromstoß',
      flashFreeze: 'Schockfrost',
      overgrow: 'Überwuchern',
      mud: 'Schlamm',
      magma: 'Magma',
      sandstorm: 'Sandsturm',
      eclipse: 'Finsternis',
      blight: 'Fäule',
    },
    rxDo: {
      conduct: 'Der Strom fließt durchs Wasser: jeder durchnässte Feind ringsum wird getroffen',
      flashFreeze: 'Der durchnässte Feind gefriert zu Eis',
      overgrow: 'Wurzeln wachsen am Wasser entlang: längere Wurzeln, weitergegeben an durchnässte Feinde in der Nähe',
      mud: 'Eine Schlammpfütze am Boden bremst alles darin',
      magma: 'Magma quillt aus dem Riss und verbrennt den Boden',
      sandstorm: 'Der Wind wirbelt Staub auf: Feinde ringsum sind geblendet und lassen die Mauer in Ruhe',
      eclipse: 'Das Licht erlischt: Feinde ringsum bleiben geblendet stehen',
      blight: 'Ein verfluchter, vergifteter Feind gibt sein Gift beim Tod weiter',
    },
  },
};
