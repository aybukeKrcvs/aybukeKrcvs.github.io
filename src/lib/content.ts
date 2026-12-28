import { getCollection, getEntry, type CollectionEntry } from 'astro:content';
import { showDrafts } from './drafts';
import { langs, other, tx, type Lang, type Text } from './i18n';

export type Project = CollectionEntry<'projects'>;
export type Experience = CollectionEntry<'experience'>;

/** Drafts are visible while developing and never reach the production build. */
const live = <T extends { data: { draft: boolean } }>(e: T) => showDrafts || !e.data.draft;

type Dated = { start?: string | undefined; end?: string | undefined };
/** Newest first everywhere: still running, then by end date, then by start date. Undated entries come last. */
const newestFirst = (a: Dated, b: Dated) => {
  const last = (d: Dated) => d.end ?? (d.start ? '9999' : '');
  return last(b).localeCompare(last(a)) || (b.start ?? '').localeCompare(a.start ?? '');
};

export async function site() {
  return (await getEntry('settings', 'site'))!.data;
}
export async function skillGroups() {
  return (await getEntry('skills', 'skills'))!.data.groups;
}
export async function tagSettings() {
  return (await getEntry('tags', 'tags'))!.data;
}
export async function projects(): Promise<Project[]> {
  const { groups, labels } = await tagSettings();
  const order = groups.flatMap((g) => g.tags);
  const byName = new Map(order.map((tag) => [(typeof labels[tag] === 'string' ? labels[tag] : tag).toLowerCase(), tag]));
  // A technology that has a filter becomes a tag by itself, so a project cannot be missing from its filter.
  const tagsOf = (p: Project) => {
    const all = new Set([...p.data.tags, ...p.data.tech.flatMap((x) => byName.get(x.toLowerCase()) ?? [])]);
    return [...order.filter((x) => all.has(x)), ...[...all].filter((x) => !order.includes(x))];
  };
  return (await getCollection('projects', live))
    .map((p) => ({ ...p, data: { ...p.data, tags: tagsOf(p) } }))
    .sort((a, b) => newestFirst(a.data, b.data));
}
export async function featuredProjects(): Promise<Project[]> {
  return (await projects())
    .filter((p) => p.data.featured !== undefined)
    .sort((a, b) => a.data.featured! - b.data.featured!);
}
export async function experiences(): Promise<Experience[]> {
  return (await getCollection('experience', live)).sort((a, b) => newestFirst(a.data, b.data));
}
export async function educations() {
  return (await getCollection('education', live)).sort((a, b) => newestFirst(a.data, b.data));
}
export async function certifications() {
  const when = (c: CollectionEntry<'certifications'>) => (c.data.status === 'ongoing' ? '9999' : (c.data.date ?? ''));
  return (await getCollection('certifications', live)).sort((a, b) => when(b).localeCompare(when(a)));
}

/** Case study in the wanted language, or in the other one when it is not written yet. */
export async function caseStudy(slug: string, lang: Lang) {
  for (const l of [lang, other(lang)]) {
    const entry = await getEntry('caseStudies', `${slug}/${l}`);
    if (entry) return { entry, lang: l };
  }
  return undefined;
}

export async function projectPaths() {
  return (await projects()).map((project) => ({ params: { slug: project.id }, props: { project } }));
}

/** Projects and experiences that use a skill. Names are matched against `tech` and `tags`. */
export function whereUsed(
  match: string[],
  all: { projects: Project[]; experiences: Experience[]; certs: CollectionEntry<'certifications'>[] },
): { kind: 'project' | 'experience' | 'certifications'; id: string; name: Text }[] {
  const wanted = new Set(match.map((m) => m.toLowerCase()));
  const uses = (list: string[]) => list.some((x) => wanted.has(x.toLowerCase()));
  const hits = all.projects.filter((p) => uses([...p.data.tech, ...p.data.tags]));
  return [
    ...hits
      .map((p) => ({ kind: 'project' as const, id: p.id, name: p.data.title })),
    ...all.experiences
      // An internship is left out when the project built there is already listed.
      .filter((e) => uses(e.data.tech) && !e.data.projects.some((p) => hits.some((h) => h.id === p.id)))
      .map((e) => ({ kind: 'experience' as const, id: e.id, name: e.data.organization })),
    ...all.certs
      .filter((c) => uses(c.data.skills))
      .map((c) => ({ kind: 'certifications' as const, id: c.id, name: c.data.name })),
  ];
}

export { langs, tx };
