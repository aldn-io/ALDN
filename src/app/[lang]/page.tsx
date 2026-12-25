import { notFound } from "next/navigation";
import { LifeHome } from "@/components/LifeHome";
import { localizeProject, projects, site } from "@/content/site";
import { isLocale, otherLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/dictionaries";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  const other = otherLocale(lang);
  return (
    <LifeHome
      locale={lang}
      t={getDictionary(lang)}
      alternate={{ locale: other, ...getDictionary(other).switcher }}
      site={{ domain: site.domain, github: site.github, instagram: site.instagram, email: site.email, tagline: site.tagline[lang] }}
      projects={projects.map((project) => localizeProject(project, lang))}
    />
  );
}
