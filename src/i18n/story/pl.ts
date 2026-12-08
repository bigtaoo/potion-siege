// The story's words in Polish. Key for key with story/en.ts.
import type { Widen } from '../en';
import type { story as en } from './en';

export const story: Widen<typeof en> = {
  story: {
    intro: {
      a: 'Jestem Merrick, alchemik z zamku. Rozlałem kroplę eliksiru życia i moje mikstury ożyły!',
      b: 'Król Zębatek z wieży zegarowej chce, by cały świat tykał w jego rytmie.',
      c: 'Jego Mechaniczna armia nie skończy na jednej fali. Warz, mieszaj i utrzymaj mur!',
      sign: '— Merrick',
    },
    card: {
      foes: 'Nowi wrogowie',
      skip: 'Dotknij, by pominąć',
      line: {
        outskirts: 'Cynowi żołnierze wylewają się z bram fabryki.',
        snowfield: 'Na śniegu pewna wieża zegarowa nauczyła się chodzić.',
        railyard: 'Tu pociągi jeżdżą punktualnie, a armia też.',
        foundry: 'Tu wykuwa się armię. Uważaj na kowadła: skaczą.',
        clocktower: 'Wieża Króla Zębatek. Złam jego rytm na dobre!',
      },
    },
    boss: {
      boss: 'Cała para naprzód! Mury są po to, by je rozjeżdżać.',
      clock: 'Tik, tak. Twój czas minął.',
      tripod: 'Pod moim kloszem nic mnie nie tknie.',
      anvil: 'Młot i kowadło, a ty pośrodku!',
      gear: 'Wszystko kręci się w moim rytmie!',
    },
    trait: {
      grunt: 'Maszeruje tłumnie: sam słaby, w masie groźny',
      runner: 'Szybki: wyprzedza tłum, ale łatwo pęka',
      brute: 'Wytrzymały: powolny, dużo zniesie i mocno bije w mur',
      boss: 'Para i pancerz: bez sztuczek, tylko mnóstwo zdrowia i ciężkie ciosy w mur',
    },
  },
};
