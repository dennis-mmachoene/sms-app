import { Link } from 'react-router-dom';
import { Facebook, Twitter, Instagram, Youtube, MessageCircle, Linkedin, Mail, Phone, MapPin, ExternalLink } from 'lucide-react';
import { Logo } from './Logo';
import { SCHOOL, GOV_LINKS } from '@/lib/links';

const SOCIAL_ICONS = {
  facebook: Facebook, twitter: Twitter, instagram: Instagram,
  youtube: Youtube, whatsapp: MessageCircle, linkedin: Linkedin,
};

export function AppFooter() {
  return (
    <footer className="border-t border-ink-100 dark:border-ink-700 bg-parchment-50 dark:bg-ink-900 mt-12">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Identity */}
          <div className="md:col-span-4">
            <Logo size={36} />
            <p className="mt-5 text-sm text-ink-600 dark:text-ink-300 text-pretty leading-relaxed">
              {SCHOOL.name} empowering young Limpopo learners through dedicated teaching, modern systems, and a commitment to excellence in the National Senior Certificate curriculum.
            </p>
            <p className="mt-4 text-xs italic text-ink-500 dark:text-ink-400">{SCHOOL.tagline}</p>
          </div>

          {/* Contact */}
          <div className="md:col-span-3">
            <h4 className="eyebrow mb-4">Contact</h4>
            <ul className="space-y-3 text-sm text-ink-600 dark:text-ink-300">
              <li className="flex items-start gap-2">
                <MapPin size={14} className="mt-0.5 shrink-0 text-gold-400" />
                <span>{SCHOOL.address}</span>
              </li>
              <li className="flex items-start gap-2">
                <Phone size={14} className="mt-0.5 shrink-0 text-gold-400" />
                <a href={`tel:${SCHOOL.phone.replace(/\s/g, '')}`} className="hover:text-ink-900 dark:hover:text-parchment-50 transition-colors tabular">
                  {SCHOOL.phone}
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Mail size={14} className="mt-0.5 shrink-0 text-gold-400" />
                <a href={`mailto:${SCHOOL.email}`} className="hover:text-ink-900 dark:hover:text-parchment-50 transition-colors break-all">
                  {SCHOOL.email}
                </a>
              </li>
            </ul>

            <div className="mt-6">
              <h4 className="eyebrow mb-3">Follow</h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(SCHOOL.social).map(([key, s]) => {
                  const Icon = SOCIAL_ICONS[key] || ExternalLink;
                  return (
                    <a
                      key={key}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`${s.label}${s.handle ? ` — ${s.handle}` : ''}`}
                      aria-label={`Follow ${SCHOOL.shortName} on ${s.label}`}
                      className="h-9 w-9 rounded-md flex items-center justify-center border border-ink-200 dark:border-ink-700 text-ink-600 dark:text-parchment-200 hover:bg-ink-900 hover:text-gold-400 hover:border-ink-900 dark:hover:bg-gold-400 dark:hover:text-ink-900 dark:hover:border-gold-400 transition-colors"
                    >
                      <Icon size={16} />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick links */}
          <div className="md:col-span-2">
            <h4 className="eyebrow mb-4">School</h4>
            <ul className="space-y-2.5 text-sm text-ink-600 dark:text-ink-300">
              <li><Link to="/legal/about" className="hover:text-ink-900 dark:hover:text-parchment-50">About</Link></li>
              <li><Link to="/legal/privacy" className="hover:text-ink-900 dark:hover:text-parchment-50">Privacy Policy</Link></li>
              <li><Link to="/legal/terms" className="hover:text-ink-900 dark:hover:text-parchment-50">Terms &amp; Conditions</Link></li>
              <li><Link to="/legal/disclaimer" className="hover:text-ink-900 dark:hover:text-parchment-50">Disclaimer</Link></li>
            </ul>
          </div>

          {/* Authoritative links */}
          <div className="md:col-span-3">
            <h4 className="eyebrow mb-4">Education Authorities</h4>
            <ul className="space-y-2.5 text-sm text-ink-600 dark:text-ink-300">
              {[GOV_LINKS.dbe, GOV_LINKS.ledoe, GOV_LINKS.umalusi, GOV_LINKS.sace, GOV_LINKS.popia].map(link => (
                <li key={link.url}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 hover:text-ink-900 dark:hover:text-parchment-50 transition-colors"
                  >
                    {link.label}
                    <ExternalLink size={11} className="opacity-50" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-ink-100 dark:border-ink-700/50 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs text-ink-500 dark:text-ink-400">
          <p>
            © {new Date().getFullYear()} {SCHOOL.name}. All rights reserved.
            Built by <span className="text-ink-700 dark:text-parchment-200">Interface Innovators</span>.
          </p>
          <p className="tabular">EMIS: 925102 · POPIA-compliant · Member, {GOV_LINKS.umalusi.label}</p>
        </div>
      </div>
    </footer>
  );
}
