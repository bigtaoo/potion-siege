// The tide, stone and umbra potions' words; key for key with kinds2/en.ts.
import type { Kinds2Table } from './en';

export const kinds2: Kinds2Table = {
  hero: { tide: 'Tónico de marea', stone: 'Tónico de piedra', umbra: 'Tónico de sombra' },
  role: { tide: 'Ola · empapa', stone: 'Temblor · aturde', umbra: 'Maleficio · ejecuta' },
  temper: {
    tide: 'Juguetón: hace burbujas, se ríe y te salpica agua',
    stone: 'Terco: cejas fruncidas, un asentimiento lento, prefiere quedarse sentado',
    umbra: 'Distante: parpadea entrando y saliendo, mirada de reojo, sonrisa lenta',
  },
  skill: {
    tideDamage: { name: 'Pleamar', desc: 'Tónicos de marea: +40% de daño' },
    tideReach: { name: 'Oleaje', desc: 'Olas un 15% más anchas' },
    tideSurge: { name: 'Marejada', desc: 'Una de cada 4 olas es el doble de grande' },
    tideRiptide: { name: 'Resaca', desc: 'Los enemigos empapados empapan todo lo cercano al morir' },
    tideStorm: { name: 'Marea de tormenta', desc: 'Descarga ignora su enfriamiento y alcanza a 12 enemigos' },
    stoneDamage: { name: 'Roca madre', desc: 'Tónicos de piedra: +40% de daño' },
    stoneReach: { name: 'Temblor amplio', desc: 'Temblores un 15% más anchos' },
    stoneTremor: { name: 'Sacudida', desc: 'Los temblores también aturden a los jefes, 0.2s (una vez cada 4s)' },
    stoneShatter: { name: 'Quebrar', desc: 'Un temblor rompe los escudos de las tortugas; las élites reciben un 50% más' },
    stoneVolcano: { name: 'Volcán', desc: 'Los charcos de magma son un 50% más anchos y duran el doble' },
    umbraDamage: { name: 'Ocaso', desc: 'Tónicos de sombra: +40% de daño' },
    umbraHex: { name: 'Maleficio hondo', desc: 'Los enemigos malditos reciben un 4% más de daño' },
    umbraReap: { name: 'Siega', desc: 'Ejecuta un 3% más de la vida de un enemigo' },
    umbraNight: { name: 'Anochecer', desc: 'Una ejecución maldice todo lo cercano' },
    umbraTwilight: { name: 'Crepúsculo', desc: 'El eclipse detiene a los jefes 1s; los haces atraviesan a los malditos con toda su fuerza' },
  },
  perk: {
    tidePlus: 'El empapado ralentiza un 5% más',
    stonePlus: 'Los aturdimientos duran 0.1s más',
    umbraPlus: 'Tónicos de sombra: +15% de daño',
  },
  talent: {
    tide: {
      a: { name: 'Ola lejana', desc: 'Olas un 25% más anchas' },
      b: { name: 'Largo empapado', desc: 'El empapado dura 2s más' },
      c: { name: 'Bajamar', desc: 'Una ola que golpea a 5 o más enemigos repara un poco la muralla' },
      d: { name: 'Contracorriente', desc: 'Los enemigos empapados son arrastrados un paso atrás' },
    },
    stone: {
      a: { name: 'Réplica', desc: 'El suelo vuelve a temblar 0.5s después, al 40%' },
      b: { name: 'Falla', desc: 'Los aturdimientos duran 0.2s más' },
      c: { name: 'Baluarte', desc: 'Sacudir a un enemigo en la muralla repara un poco la muralla' },
      d: { name: 'Piedra rodante', desc: 'Un lanzamiento de cada 5 es una roca que rueda por el camino' },
    },
    umbra: {
      a: { name: 'Cosecha', desc: 'Ejecuta un 4% más de la vida de un enemigo' },
      b: { name: 'Maleficio largo', desc: 'El maleficio dura 3s más' },
      c: { name: 'Segador nocturno', desc: 'Cada ejecución carga al comandante en 1' },
      d: { name: 'Sombra partida', desc: 'Un lanzamiento de cada 6 golpea a 3 objetivos' },
    },
  },
  codex: {
    rx: {
      conduct: 'Descarga',
      flashFreeze: 'Congelación súbita',
      overgrow: 'Sobrecrecimiento',
      mud: 'Lodo',
      magma: 'Magma',
      sandstorm: 'Tormenta de arena',
      eclipse: 'Eclipse',
      blight: 'Marchitez',
    },
    rxDo: {
      conduct: 'La corriente recorre el agua: todos los enemigos empapados alrededor reciben el golpe',
      flashFreeze: 'El enemigo empapado se congela por completo',
      overgrow: 'Las raíces corren por el agua: más largas, y pasan a los enemigos empapados cercanos',
      mud: 'Un charco de barro en el suelo ralentiza todo lo que hay en él',
      magma: 'El magma brota de la grieta y quema el suelo',
      sandstorm: 'El viento levanta polvo: los enemigos alrededor quedan cegados y dejan en paz la muralla',
      eclipse: 'La luz se apaga: los enemigos alrededor se detienen, cegados',
      blight: 'Un enemigo maldito y envenenado pasa su veneno al morir',
    },
  },
};
