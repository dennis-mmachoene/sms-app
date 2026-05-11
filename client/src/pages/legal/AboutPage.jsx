import { ExternalLink, Facebook, Twitter, Instagram, Youtube, MessageCircle, Linkedin, Mail, Phone, MapPin } from 'lucide-react';
import { SCHOOL, GOV_LINKS, PROJECT_LINKS } from '@/lib/links';

const SOCIAL_ICONS = {
  facebook: Facebook, twitter: Twitter, instagram: Instagram,
  youtube: Youtube, whatsapp: MessageCircle, linkedin: Linkedin,
};

const TEAM = [
  { name: 'PJ Manamela',     role: 'Project Lead', studentNo: '221992059' },
  { name: 'A Dipheko',       role: 'Backend & Database' },
  { name: 'MM Mamabolo',     role: 'Frontend & UX' },
  { name: 'KE Motlhokodi',   role: 'QA & Testing' },
  { name: 'LN Mashego',      role: 'Documentation' },
  { name: 'R Moeletsi',      role: 'Integration' },
];

export default function AboutPage() {
  return (
    <article className="space-y-12">
      <header>
        <p className="eyebrow mb-3">About</p>
        <h1 className="font-display text-4xl sm:text-5xl text-ink-900 dark:text-parchment-50 text-balance leading-tight">
          {SCHOOL.name}
        </h1>
        <p className="text-lg text-ink-600 dark:text-ink-300 mt-3 italic">{SCHOOL.tagline}</p>
        <div className="accent-rule mt-6 max-w-[120px]" />
      </header>

      <section>
        <h2 className="font-display text-2xl text-ink-900 dark:text-parchment-50 mb-4">Our story</h2>
        <p className="text-ink-700 dark:text-parchment-200 leading-relaxed text-pretty mb-4">
          Founded in the heart of Polokwane, Mahlasedi Senior Secondary School has served the Limpopo community for over four decades.
          The name <em>Mahlasedi</em> means "rays of light" in Sepedi — a fitting metaphor for our enduring mission to illuminate young
          minds and prepare them for the National Senior Certificate and the world beyond.
        </p>
        <p className="text-ink-700 dark:text-parchment-200 leading-relaxed text-pretty">
          Today, more than 500 learners across Grades 8 to 12 walk through our gates every morning. We are accredited by{' '}
          <a href={GOV_LINKS.umalusi.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline-offset-2 underline inline-flex items-center gap-0.5">{GOV_LINKS.umalusi.label} <ExternalLink size={11} /></a>,
          regulated by the{' '}
          <a href={GOV_LINKS.ledoe.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline-offset-2 underline inline-flex items-center gap-0.5">{GOV_LINKS.ledoe.label} <ExternalLink size={11} /></a>,
          and our educators are registered with{' '}
          <a href={GOV_LINKS.sace.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline-offset-2 underline inline-flex items-center gap-0.5">{GOV_LINKS.sace.label} <ExternalLink size={11} /></a>.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl text-ink-900 dark:text-parchment-50 mb-4">Mission &amp; values</h2>
        <ul className="space-y-3 text-ink-700 dark:text-parchment-200">
          <li><strong className="text-ink-900 dark:text-parchment-50">Tirisano</strong> — collaboration between learners, teachers, parents, and community.</li>
          <li><strong className="text-ink-900 dark:text-parchment-50">Tshepedišo</strong> — disciplined service in the pursuit of excellence.</li>
          <li><strong className="text-ink-900 dark:text-parchment-50">Tlhabollo</strong> — ongoing development of mind, character, and community.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl text-ink-900 dark:text-parchment-50 mb-4">About Lesedi (this platform)</h2>
        <p className="text-ink-700 dark:text-parchment-200 leading-relaxed text-pretty">
          Lesedi (Sesotho/Tswana for <em>"light, wisdom"</em>) is the school management platform built specifically for Mahlasedi.
          It connects parents, teachers, and administrators on a single, secure system covering enrolment applications, academic progress,
          payments, parent-teacher meetings, and excursions. The platform is built with React, Node.js, and MySQL, and follows the data
          protection principles of the{' '}
          <a href={GOV_LINKS.popia.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline-offset-2 underline inline-flex items-center gap-0.5">{GOV_LINKS.popia.label} <ExternalLink size={11} /></a>.
        </p>
      </section>

      <section>
        <h2 className="font-display text-2xl text-ink-900 dark:text-parchment-50 mb-4">Built by Interface Innovators</h2>
        <p className="text-ink-700 dark:text-parchment-200 mb-5 text-pretty">
          A six-person team of software-development students who built this platform end-to-end.
        </p>
        <ul className="grid sm:grid-cols-2 gap-3">
          {TEAM.map((m) => (
            <li key={m.name} className="card-flush p-4">
              <p className="font-medium text-ink-900 dark:text-parchment-50">{m.name}</p>
              <p className="text-xs text-ink-500 dark:text-ink-300 mt-0.5">{m.role}{m.studentNo && ` · ${m.studentNo}`}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="font-display text-2xl text-ink-900 dark:text-parchment-50 mb-4">Contact &amp; visit</h2>
        <div className="grid sm:grid-cols-2 gap-6 mb-6">
          <ul className="space-y-3 text-sm text-ink-700 dark:text-parchment-200">
            <li className="flex items-start gap-3"><MapPin size={16} className="mt-0.5 text-gold-400 shrink-0" /><span>{SCHOOL.address}</span></li>
            <li className="flex items-start gap-3"><Phone size={16} className="mt-0.5 text-gold-400 shrink-0" /><a href={`tel:${SCHOOL.phone.replace(/\s/g,'')}`} className="hover:text-gold-500 tabular">{SCHOOL.phone}</a></li>
            <li className="flex items-start gap-3"><Mail size={16} className="mt-0.5 text-gold-400 shrink-0" /><a href={`mailto:${SCHOOL.email}`} className="hover:text-gold-500 break-all">{SCHOOL.email}</a></li>
          </ul>
          <div>
            <p className="eyebrow mb-3">Follow us on social</p>
            <div className="flex flex-wrap gap-3">
              {Object.entries(SCHOOL.social).map(([key, s]) => {
                const Icon = SOCIAL_ICONS[key] || ExternalLink;
                return (
                  <a key={key} href={s.url} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-white dark:bg-ink-800 border border-ink-200 dark:border-ink-700 text-sm text-ink-700 dark:text-parchment-200 hover:bg-ink-900 hover:text-gold-400 hover:border-ink-900 dark:hover:bg-gold-400 dark:hover:text-ink-900 dark:hover:border-gold-400 transition-colors">
                    <Icon size={14} />
                    <span>{s.label}</span>
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="card-flush p-6 bg-parchment-200/50 dark:bg-ink-700/30">
        <p className="eyebrow mb-3">Useful external links</p>
        <ul className="grid sm:grid-cols-2 gap-2 text-sm">
          {[GOV_LINKS.dbe, GOV_LINKS.ledoe, GOV_LINKS.umalusi, GOV_LINKS.sace, GOV_LINKS.saqa, GOV_LINKS.capsCurric, GOV_LINKS.southAfricanGov, GOV_LINKS.popia].map((l) => (
            <li key={l.url}>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="text-ink-600 dark:text-parchment-200 hover:text-gold-500 inline-flex items-center gap-1.5">
                {l.label} <ExternalLink size={11} className="opacity-50" />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
