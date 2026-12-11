// The shop chunk's words in Spanish (en.ts has the keys).
import type { ShopText } from './en';

export const shop: ShopText = {
  head: "Tienda de cristales",
  starter: "Pack de aprendiz",
  starterLine: "{c} cristales, {s} fragmentos y la insignia «{badge}»",
  badge: "Aprendiz de alquimista",
  gems_s: "Bolsa de cristales",
  gems_m: "Cofre de cristales",
  gems_l: "Tesoro de cristales",
  gemsLine: "{c} cristales",
  bonus: "+{n}%",
  noads: "Sin anuncios",
  noadsLine: "Sin pausas entre batallas; premios de anuncios al instante",
  owned: "Comprado ✓",
  restore: "Restaurar compras",
  gotCrystals: "+{c} cristales",
  gotBoth: "+{c} cristales, +{s} fragmentos",
  gotNoAds: "Anuncios desactivados. ¡Gracias!",
  gotStarter: "El pack de aprendiz es tuyo. ¡Gracias!",
  gotPass: "Pista de pago abierta: los niveles alcanzados ya están pagados.",
  cancelled: "Compra cancelada.",
  failed: "La compra no se completó.",
  busy: "Una compra cada vez.",
  restored: "Compras restauradas.",
  nothing: "Nada que restaurar.",
};
