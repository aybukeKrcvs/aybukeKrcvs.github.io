// npm run new -- project my-project | experience company | certification name
import { mkdir, writeFile, access } from 'node:fs/promises';
const [kind, id] = process.argv.slice(2);
const month = new Date().toISOString().slice(0, 7);
if (!/^(project|experience|certification)$/.test(kind ?? '') || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id ?? '')) {
  console.error('Kullanım: npm run new -- <project|experience|certification> <kisa-ad>\nKısa ad sadece küçük harf, rakam ve tire içerir (ör. akilli-sera).');
  process.exit(1);
}
const files = {
  project: {
    [`src/content/projects/${id}/project.yaml`]: `title: { tr: DOLDUR, en: DOLDUR }
summary:
  tr: DOLDUR
  en: DOLDUR
start: ${month}
# end: ${month}
status: ongoing          # completed | ongoing | archived
team: solo               # solo | team
# teamSize: 4
# role: { tr: Backend, en: Backend }
tags: [personal]
tech: [Python]
# cover: ../../../assets/projects/${id}.png
# coverAlt: { tr: Görselde ne var, en: What the picture shows }
links: {}
#  repo: https://github.com/...
#  demo: https://...
#  docs: https://...
# featured: 4            # ana sayfada göstermek için sıra numarası
draft: true              # hazır olunca bu satırı sil
`,
    [`src/content/projects/${id}/tr.mdx`]: `## Çıkış noktası\n\nDOLDUR\n`,
    [`src/content/projects/${id}/en.mdx`]: `## Where it started\n\nDOLDUR\n`,
  },
  experience: {
    [`src/content/experience/${id}.yaml`]: `organization: DOLDUR
position: { tr: DOLDUR, en: DOLDUR }
kind: internship         # internship | job | research | volunteer
start: ${month}
# end: ${month}
location: { tr: Ankara, en: "Ankara, Türkiye" }
summary: { tr: DOLDUR, en: DOLDUR }
contributions:
  - { tr: DOLDUR, en: DOLDUR }
tech: []
projects: []             # bu dönemde geliştirilen projelerin klasör adları
draft: true              # hazır olunca bu satırı sil
`,
  },
  certification: {
    [`src/content/certifications/${id}.yaml`]: `name: { tr: DOLDUR, en: DOLDUR }
issuer: DOLDUR
category: { tr: DOLDUR, en: DOLDUR }
status: completed        # completed | ongoing
date: ${month}
# expires: 2030-01
skills: []
# verifyUrl: https://...
# credentialId: ...
# pdf: /certificates/${id}.pdf
draft: true              # hazır olunca bu satırı sil
`,
  },
}[kind];
for (const [path, text] of Object.entries(files)) {
  if (await access(path).then(() => true, () => false)) { console.error(`Zaten var: ${path}`); process.exit(1); }
  await mkdir(path.slice(0, path.lastIndexOf('/')), { recursive: true });
  await writeFile(path, text);
  console.log('oluşturuldu', path);
}
