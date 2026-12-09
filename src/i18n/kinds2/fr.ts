// The tide, stone and umbra potions' words; key for key with kinds2/en.ts.
import type { Kinds2Table } from './en';

export const kinds2: Kinds2Table = {
  hero: { tide: 'Élixir de marée', stone: 'Élixir de pierre', umbra: 'Élixir d’ombre' },
  role: { tide: 'Vague · trempe', stone: 'Séisme · étourdit', umbra: 'Maléfice · exécute' },
  temper: {
    tide: 'Joueur : il fait des bulles, glousse et t’asperge',
    stone: 'Têtu : sourcils froncés, hochement lent, préfère rester assis',
    umbra: 'Distant : apparaît et disparaît, regard en coin, sourire lent',
  },
  skill: {
    tideDamage: { name: 'Marée haute', desc: 'Élixirs de marée +40% de dégâts' },
    tideReach: { name: 'Houle', desc: 'Vagues 15% plus larges' },
    tideSurge: { name: 'Déferlante', desc: 'Une vague sur 4 est deux fois plus grande' },
    tideRiptide: { name: 'Courant de fond', desc: 'Les ennemis trempés trempent tout ce qui les entoure en mourant' },
    tideStorm: { name: 'Onde de tempête', desc: 'Décharge ignore son temps de recharge et touche 12 ennemis' },
    stoneDamage: { name: 'Roche mère', desc: 'Élixirs de pierre +40% de dégâts' },
    stoneReach: { name: 'Large séisme', desc: 'Séismes 15% plus larges' },
    stoneTremor: { name: 'Tremblement', desc: 'Les séismes étourdissent aussi les boss, 0,2s (une fois toutes les 4s)' },
    stoneShatter: { name: 'Éclatement', desc: 'Un séisme brise les boucliers des tortues ; les élites subissent 50% de plus' },
    stoneVolcano: { name: 'Volcan', desc: 'Flaques de magma 50% plus larges et deux fois plus durables' },
    umbraDamage: { name: 'Crépuscule', desc: 'Élixirs d’ombre +40% de dégâts' },
    umbraHex: { name: 'Maléfice profond', desc: 'Les ennemis maudits subissent 4% de dégâts en plus' },
    umbraReap: { name: 'Fauchage', desc: 'Exécute 3% de plus de la santé d’un ennemi' },
    umbraNight: { name: 'Tombée de la nuit', desc: 'Une exécution maudit tout ce qui est proche' },
    umbraTwilight: { name: 'Pénombre', desc: 'L’éclipse arrête les boss 1s ; les rayons traversent les ennemis maudits à pleine force' },
  },
  perk: {
    tidePlus: 'Le trempage ralentit 5% de plus',
    stonePlus: 'Les étourdissements durent 0,1s de plus',
    umbraPlus: 'Élixirs d’ombre +15% de dégâts',
  },
  talent: {
    tide: {
      a: { name: 'Vague lointaine', desc: 'Vagues 25% plus larges' },
      b: { name: 'Long trempage', desc: 'Le trempage dure 2s de plus' },
      c: { name: 'Marée basse', desc: 'Une vague qui touche 5 ennemis ou plus répare un peu le mur' },
      d: { name: 'Ressac', desc: 'Les ennemis trempés sont tirés en arrière d’un pas' },
    },
    stone: {
      a: { name: 'Réplique', desc: 'Le sol tremble de nouveau 0,5s plus tard, à 40%' },
      b: { name: 'Faille', desc: 'Les étourdissements durent 0,2s de plus' },
      c: { name: 'Rempart', desc: 'Secouer un ennemi au pied du mur répare un peu le mur' },
      d: { name: 'Pierre qui roule', desc: 'Un lancer sur 5 est un rocher qui dévale la route' },
    },
    umbra: {
      a: { name: 'Moisson', desc: 'Exécute 4% de plus de la santé d’un ennemi' },
      b: { name: 'Long maléfice', desc: 'Le maléfice dure 3s de plus' },
      c: { name: 'Faucheur de nuit', desc: 'Chaque exécution charge le commandant de 1' },
      d: { name: 'Ombre fendue', desc: 'Un lancer sur 6 touche 3 cibles' },
    },
  },
  codex: {
    rx: {
      conduct: 'Décharge',
      flashFreeze: 'Gel éclair',
      overgrow: 'Prolifération',
      mud: 'Bourbier',
      magma: 'Magma',
      sandstorm: 'Tempête de sable',
      eclipse: 'Éclipse',
      blight: 'Flétrissure',
    },
    rxDo: {
      conduct: 'Le courant parcourt l’eau : tous les ennemis trempés autour sont frappés',
      flashFreeze: 'L’ennemi trempé gèle sur place',
      overgrow: 'Les racines courent le long de l’eau : plus longues, et transmises aux ennemis trempés proches',
      mud: 'Une flaque de boue au sol ralentit tout ce qui s’y trouve',
      magma: 'Le magma jaillit de la fissure et brûle le sol',
      sandstorm: 'Le vent soulève la poussière : les ennemis autour sont aveuglés et laissent le mur tranquille',
      eclipse: 'La lumière s’éteint : les ennemis autour s’arrêtent, aveuglés',
      blight: 'Un ennemi maudit et empoisonné transmet son poison en mourant',
    },
  },
};
