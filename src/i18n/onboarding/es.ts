// The first battles' tutorial and the guide's hints on the home screen. Key for key with
// onboarding/en.ts.
import type { Widen } from '../en';
import type { onboarding as en } from './en';

export const onboarding: Widen<typeof en> = {
  guide: {
    gift: 'Regalo de bienvenida: uno por cada día que juegues, 7 en total',
    upgrade: 'Gasta cristales en una poción: pega más fuerte',
    toBattle1: '¡Prueba la fase {n} con tus pociones mejoradas!',
    toBattle: '¡A la fase {n}!',
    login: 'Entra cada día: el día 7 trae el gran premio',
    tasks: 'Completa tareas diarias para ganar cristales',
    workshop: 'Las mejoras del taller ayudan a todas las pociones',
    codex: 'Los logros siguen dando cristales',
    shop: 'La tienda regala un cofre cada día',
    challenge: 'Desafío diario: reglas especiales, más premios',
    skip: 'Saltar',
    upgrade2: 'Mejora una vez para un nuevo poder',
    stars: 'Muro al 50 %: 2 estrellas; al 80 %: 3. Las estrellas abren cofres',
    pickTip: 'La recomendada es la que mejor va con tus pociones',
    lineup: 'Una poción nueva: tócala para ponerla en tu equipo',
    chapterChest: 'Capítulo superado: abre su cofre',
    starChest: 'Tus estrellas llenaron un cofre: ábrelo',
    endless: 'El modo infinito está abierto: ¿cuántas oleadas aguantas?',
    hard: 'El modo difícil está abierto: niveles más duros, más estrellas',
    sieve: 'Criba de cristales: más cristales en cada batalla',
    castTip: 'Arrastra al comandante sobre la multitud para apuntar tú mismo',
    flyerTip: 'Fuego y rayo dañan más a los voladores, y viento desde el nivel 10',
    speedTip: 'Ya ganaste aquí: toca ×1 para ir a 1,5×',
  },
  tutorial: {
    step: 'Paso {n}/{total}',
    skip: 'Saltar',
    skipSure: '¿Seguro? Toca otra vez',
    summon: 'Toca Invocar para preparar una poción',
    merge: '¡Dos pociones iguales! Arrastra una sobre la otra para fusionarlas en una más fuerte',
    more: 'Aún no hay pareja: toca Invocar para otra poción',
    upgrade: '¡Ya tienes oro para mejorar! Toca Mejorar para aprender una habilidad',
    pick: 'Elige una de las tres cartas de habilidad. Dura toda la batalla, y si vuelves a elegirla, sube de nivel',
  },
};
