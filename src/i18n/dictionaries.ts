import type { Locale } from "./config";

const en = {
  meta: {
    description: "Projects by ALDN. Just a dev who's developing.",
  },
  /** How this language presents itself in the switch shown on the other language's page. */
  switcher: {
    short: "EN",
    label: "Read in English",
  },
  nav: {
    label: "Main",
    github: "GitHub",
    instagram: "Instagram",
    contact: "Contact",
  },
  projects: {
    label: "Projects",
    /** The GitHub icon's label; {name} is the project. */
    github: "{name} on GitHub",
  },
  life: {
    wake: "Bring ALDN to life",
    controls: "Simulation controls",
    play: "Play",
    pause: "Pause",
    step: "Step",
    reset: "Reset",
    random: "Random",
    hintRunning: "Alive. Draw on the grid to add cells.",
    hintPaused: "Paused. Press Play, or draw on the grid.",
    generation: "gen",
    alive: "alive",
  },
};

export type Dictionary = typeof en;

const fr: Dictionary = {
  meta: {
    description: "Les projets d'ALDN. Juste un dev qui dev.",
  },
  switcher: {
    short: "FR",
    label: "Lire en français",
  },
  nav: {
    label: "Principal",
    github: "GitHub",
    instagram: "Instagram",
    contact: "Contact",
  },
  projects: {
    label: "Projets",
    github: "{name} sur GitHub",
  },
  life: {
    wake: "Donner vie à ALDN",
    controls: "Commandes de la simulation",
    play: "Lancer",
    pause: "Pause",
    step: "Étape",
    reset: "Réinitialiser",
    random: "Aléatoire",
    hintRunning: "En vie. Dessinez sur la grille pour ajouter des cellules.",
    hintPaused: "En pause. Appuyez sur Lancer ou dessinez sur la grille.",
    generation: "gén",
    alive: "vivantes",
  },
};

const dictionaries: Record<Locale, Dictionary> = { en, fr };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
