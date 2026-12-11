// The shop chunk's words in French (en.ts has the keys).
import type { ShopText } from './en';

export const shop: ShopText = {
  head: "Boutique de cristaux",
  starter: "Pack d’apprenti",
  starterLine: "{c} cristaux, {s} éclats et le badge « {badge} »",
  badge: "Apprenti alchimiste",
  gems_s: "Bourse de cristaux",
  gems_m: "Coffre de cristaux",
  gems_l: "Trésor de cristaux",
  gemsLine: "{c} cristaux",
  bonus: "+{n} %",
  noads: "Sans pub",
  noadsLine: "Pas de pause entre les combats ; récompenses de pub immédiates",
  owned: "Acheté ✓",
  restore: "Restaurer les achats",
  gotCrystals: "+{c} cristaux",
  gotBoth: "+{c} cristaux, +{s} éclats",
  gotNoAds: "La pub est coupée. Merci !",
  gotStarter: "Le pack d’apprenti est à toi. Merci !",
  gotPass: "Piste payante ouverte : les niveaux atteints sont versés.",
  cancelled: "Achat annulé.",
  failed: "L’achat n’a pas abouti.",
  busy: "Un achat à la fois.",
  restored: "Achats restaurés.",
  nothing: "Rien à restaurer.",
};
