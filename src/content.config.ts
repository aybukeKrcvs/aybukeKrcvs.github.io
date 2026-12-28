import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/** A text in two languages. One of the two is enough; the other falls back to it. */
const text = z
  .union([z.string(), z.object({ tr: z.string().optional(), en: z.string().optional() }).strict()])
  .refine((v) => typeof v === 'string' || v.tr || v.en, 'Write at least one language (tr or en).');
const texts = z.array(text).default([]);

/** YYYY, YYYY-MM or YYYY-MM-DD */
const date = z.coerce.string().regex(/^\d{4}(-\d{2}){0,2}$/, 'Use YYYY, YYYY-MM or YYYY-MM-DD.');

/** Only https links (and files of this site) are accepted, so no javascript: URL can get in. */
const url = z.string().regex(/^(https:\/\/|\/)/, 'Links must start with https:// or /.');

const link = z.object({ label: text, url });

const highlight = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('bars'),
    caption: text,
    unit: z.string().optional(),
    items: z.array(z.object({ label: text, value: z.number(), strong: z.boolean().default(false) })),
  }),
  z.object({
    type: z.literal('figures'),
    items: z.array(z.object({ value: text, label: text })).max(4),
  }),
  z.object({ type: z.literal('cover') }),
]);

const projects = defineCollection({
  loader: glob({
    base: './src/content/projects',
    pattern: '*/project.yaml',
    generateId: ({ entry }) => entry.split('/')[0]!,
  }),
  schema: ({ image }) =>
    z.object({
      title: text,
      summary: text,
      /** Without a start date the page shows no date and the project is not on the timeline. */
      start: date.optional(),
      end: date.optional(),
      status: z.enum(['completed', 'ongoing', 'archived']),
      team: z.enum(['solo', 'team']).optional(),
      teamSize: z.number().int().optional(),
      role: text.optional(),
      context: text.optional(),
      tags: z.array(z.string()).min(1),
      tech: z.array(z.string()).default([]),
      cover: image().optional(),
      coverAlt: text.optional(),
      /** false: the cover is only used in lists, for example when a video on the page shows the same picture. */
      coverOnPage: z.boolean().default(true),
      links: z
        .object({ repo: url.optional(), demo: url.optional(), docs: url.optional() })
        .default({}),
      moreLinks: z.array(link).default([]),
      /** Keeps the project at the top of the project list, 1 first. Off while a filter or an order is chosen. */
      pinned: z.number().int().optional(),
      featured: z.number().int().optional(),
      highlight: highlight.optional(),
      /** People you made it with. Add only the contact links they agreed to publish. */
      collaborators: z.array(z.object({
        name: z.string(),
        role: text.optional(),
        email: z.email().optional(),
        links: z.array(link).default([]),
      }).strict()).default([]),
      /** Shown when there is no public repository, for example "the code is in Unity Version Control". */
      codeNote: text.optional(),
      draft: z.boolean().default(false),
    }).strict(),
});

/** The case study text: src/content/projects/<slug>/tr.mdx and en.mdx */
const caseStudies = defineCollection({
  loader: glob({
    base: './src/content/projects',
    pattern: '*/{tr,en}.mdx',
    generateId: ({ entry }) => entry.replace(/\.mdx$/, ''),
  }),
  schema: z.looseObject({}),
});

const experience = defineCollection({
  loader: glob({ base: './src/content/experience', pattern: '*.yaml' }),
  schema: ({ image }) =>
    z.object({
      organization: z.string(),
      position: text,
      kind: z.enum(['internship', 'job', 'research', 'volunteer']),
      logo: image().optional(),
      start: date,
      end: date.optional(),
      location: text,
      summary: text.optional(),
      /** What you watched and learned from, as opposed to what you did yourself. */
      observations: texts,
      responsibilities: texts,
      contributions: texts,
      results: texts,
      skills: texts,
      tech: z.array(z.string()).default([]),
      projects: z.array(reference('projects')).default([]),
      links: z.array(link).default([]),
      images: z.array(z.object({ src: image(), alt: text })).default([]),
      draft: z.boolean().default(false),
    }).strict(),
});

const education = defineCollection({
  loader: glob({ base: './src/content/education', pattern: '*.yaml' }),
  schema: z.object({
    institution: text,
    program: text,
    start: date,
    end: date.optional(),
    location: text.optional(),
    gpa: z.string().optional(),
    achievements: texts,
    courses: z.array(z.object({ name: text, code: z.string().optional(), project: reference('projects').optional() })).default([]),
    electives: z.array(z.object({
      name: text, code: z.string().optional(), term: text.optional(), description: text.optional(), projects: z.array(reference('projects')).default([]),
    }).strict()).default([]),
    capstone: z.object({ title: text, description: text.optional(), project: reference('projects').optional() }).optional(),
    research: texts,
    activities: texts,
    draft: z.boolean().default(false),
  }).strict(),
});

const certifications = defineCollection({
  loader: glob({ base: './src/content/certifications', pattern: '*.yaml' }),
  schema: ({ image }) =>
    z.object({
      name: text,
      issuer: z.string(),
      category: text,
      status: z.enum(['completed', 'ongoing']).optional(),
      date: date.optional(),
      expires: date.optional(),
      description: text.optional(),
      skills: z.array(z.string()).default([]),
      image: image().optional(),
      pdf: url.optional(),
      verifyUrl: url.optional(),
      credentialId: z.string().optional(),
      projects: z.array(reference('projects')).default([]),
      draft: z.boolean().default(false),
    }).strict(),
});

const about = defineCollection({
  loader: glob({ base: './src/content/about', pattern: '{tr,en}.md' }),
  schema: z.looseObject({}),
});

const settings = defineCollection({
  loader: glob({ base: './src/content', pattern: 'site.yaml' }),
  schema: () =>
    z.object({
      name: z.string(),
      title: text,
      intro: text,
      description: text,
      status: text.optional(),
      location: text,
      email: z.email(),
      github: url,
      linkedin: url,
      otherLinks: z.array(link).default([]),
      cv: z.object({ tr: url.optional(), en: url.optional() }).strict(),
      learning: texts,
    }).strict(),
});

const skills = defineCollection({
  loader: glob({ base: './src/content', pattern: 'skills.yaml' }),
  schema: z.object({
    groups: z.array(
      z.object({
        name: text,
        items: z.array(z.object({ name: text, match: z.array(z.string()).optional() })),
      }),
    ),
  }).strict(),
});

const tags = defineCollection({
  loader: glob({ base: './src/content', pattern: 'tags.yaml' }),
  schema: z.object({
    groups: z.array(z.object({ name: text, tags: z.array(z.string()) })),
    labels: z.record(z.string(), text).default({}),
  }).strict(),
});

export const collections = {
  projects, caseStudies, experience, education, certifications, about, settings, skills, tags,
};
