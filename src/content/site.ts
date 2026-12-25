import type { Locale } from "@/i18n/config";

/** Text written once per language. */
export type Localized = Record<Locale, string>;

export type Project = {
  name: string | Localized;
  /** One short line. Leave out to show only the links. */
  description?: Localized;
  /** Live site. Shown as its host name. */
  url?: string;
  /** GitHub repository. */
  github?: string;
};

export type Site = {
  domain: string;
  tagline: Localized;
  github: string;
  instagram: string;
  /** Shows a Contact link in the header when set. */
  email?: string;
};

export const site: Site = {
  domain: "aldn.io",
  tagline: {
    en: "Just a dev who's developing.",
    fr: "Juste un dev qui dev.",
  },
  github: "https://github.com/aldn-io",
  instagram: "https://www.instagram.com/aldn.io/",
};

export const projects: Project[] = [
  {
    name: "Ma caféothèque",
    description: {
      en: "Your coffee, your settings, your recipes.",
      fr: "Ton café, tes réglages, tes recettes.",
    },
    url: "https://cafeotheque.aldn.io",
    github: "https://github.com/aldn-io/Cafeotheque",
  },
  {
    name: "Fastoche",
    description: {
      en: "One phone, your friends, way too many questions.",
      fr: "Un téléphone, tes potes, beaucoup trop de questions.",
    },
    url: "https://fastoche.aldn.io",
    github: "https://github.com/aldn-io/Fastoche",
  },
  {
    name: "Portfolio",
    description: {
      en: "My path, my studies, my projects.",
      fr: "Mon parcours, mes formations, mes projets.",
    },
    url: "https://portfolio.aldn.io",
    github: "https://github.com/aldn-io/Portfolio",
  },
  {
    name: { en: "This site", fr: "Ce site" },
    description: {
      en: "The code behind aldn.io.",
      fr: "Le code derrière aldn.io.",
    },
    github: "https://github.com/aldn-io/ALDN",
  },
];

/** A project with its text resolved for one language, ready for the page. */
export type LocalizedProject = {
  name: string;
  description?: string;
  url?: string;
  github?: string;
};

export function localizeProject(project: Project, locale: Locale): LocalizedProject {
  return {
    name: typeof project.name === "string" ? project.name : project.name[locale],
    description: project.description?.[locale],
    url: project.url,
    github: project.github,
  };
}
