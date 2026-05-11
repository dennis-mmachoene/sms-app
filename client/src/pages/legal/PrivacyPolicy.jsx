import { ExternalLink } from 'lucide-react';
import { SCHOOL, GOV_LINKS } from '@/lib/links';

export default function PrivacyPolicy() {
  return (
    <article className="prose-content space-y-8">
      <header>
        <p className="eyebrow mb-3">Legal</p>
        <h1 className="font-display text-4xl text-ink-900 dark:text-parchment-50">Privacy policy</h1>
        <p className="text-sm text-ink-500 dark:text-ink-300 mt-3">Last updated: {new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
        <div className="accent-rule mt-5 max-w-[120px]" />
      </header>

      <section className="space-y-4 text-ink-700 dark:text-parchment-200 leading-relaxed">
        <p className="text-pretty">
          {SCHOOL.name} ("the school", "we", "us", "our") respects your privacy and is committed to protecting personal information in line with
          the <a href={GOV_LINKS.popiaAct.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline inline-flex items-center gap-0.5">{GOV_LINKS.popiaAct.label} <ExternalLink size={11} /></a>{' '}
          (POPIA) and the regulations issued by the{' '}
          <a href={GOV_LINKS.popia.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline inline-flex items-center gap-0.5">{GOV_LINKS.popia.label} <ExternalLink size={11} /></a>.
          This policy explains what information we collect through Lesedi, how we use it, who we share it with, and the rights you have.
        </p>
      </section>

      <Section title="1. Information we collect">
        <ul className="space-y-2 list-disc pl-5">
          <li><strong>Parent/guardian:</strong> name, email, phone, ID number (where required), address, payment details.</li>
          <li><strong>Learner:</strong> name, South African ID number, date of birth, gender, grade, academic records, attendance, medical/allergy notes (where you provide them for trips).</li>
          <li><strong>Documents:</strong> birth certificates, school reports, proof of residence, signed consent forms.</li>
          <li><strong>Technical:</strong> log data, IP address, browser type, device information, and authentication tokens.</li>
        </ul>
      </Section>

      <Section title="2. Why we process this information">
        <ul className="space-y-2 list-disc pl-5">
          <li>To process enrolment applications and maintain learner records.</li>
          <li>To communicate with parents about academic progress, meetings, payments, and trips.</li>
          <li>To meet our legal obligations to the{' '}
            <a href={GOV_LINKS.dbe.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline inline-flex items-center gap-0.5">{GOV_LINKS.dbe.label} <ExternalLink size={11} /></a>{' '}
            and{' '}
            <a href={GOV_LINKS.ledoe.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline inline-flex items-center gap-0.5">{GOV_LINKS.ledoe.label} <ExternalLink size={11} /></a>.
          </li>
          <li>To facilitate accreditation and assessment with{' '}
            <a href={GOV_LINKS.umalusi.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline inline-flex items-center gap-0.5">{GOV_LINKS.umalusi.label} <ExternalLink size={11} /></a>.</li>
          <li>To safeguard learners during school activities and excursions.</li>
        </ul>
      </Section>

      <Section title="3. Sharing your information">
        <p>We never sell your information. We may share specific personal information with:</p>
        <ul className="space-y-2 list-disc pl-5">
          <li>Government departments where legally required (DBE, LEDoE, SARS for tax-deductible donations).</li>
          <li>Third-party processors strictly for the purposes of email delivery, secure file storage, and payment processing.</li>
          <li>Law enforcement when compelled by court order or in the interest of child safety.</li>
        </ul>
      </Section>

      <Section title="4. Your rights">
        <p>Under POPIA, you may:</p>
        <ul className="space-y-2 list-disc pl-5">
          <li>Request access to the information we hold about you or your child.</li>
          <li>Correct inaccurate information.</li>
          <li>Object to processing or withdraw consent (subject to our legal obligations).</li>
          <li>Lodge a complaint directly with the{' '}
            <a href={GOV_LINKS.popia.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline inline-flex items-center gap-0.5">Information Regulator <ExternalLink size={11} /></a>.
          </li>
        </ul>
        <p className="mt-3 text-pretty">
          To exercise any of these rights, email us at{' '}
          <a href={`mailto:${SCHOOL.email}`} className="text-gold-500 hover:text-gold-600 underline">{SCHOOL.email}</a>.
        </p>
      </Section>

      <Section title="5. Child safety">
        <p className="text-pretty">
          The protection of learners is paramount. If a child is in danger or distress, please contact{' '}
          <a href={GOV_LINKS.childline.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline inline-flex items-center gap-0.5">{GOV_LINKS.childline.label} <ExternalLink size={11} /></a>{' '}
          on <span className="font-mono tabular">{GOV_LINKS.childline.phone}</span>. For mental-health support, the{' '}
          <a href={GOV_LINKS.sadag.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline inline-flex items-center gap-0.5">{GOV_LINKS.sadag.label} <ExternalLink size={11} /></a>{' '}
          is available on <span className="font-mono tabular">{GOV_LINKS.sadag.phone}</span>.
        </p>
      </Section>

      <Section title="6. Security">
        <p>We protect your information using:</p>
        <ul className="space-y-2 list-disc pl-5">
          <li>HTTPS encryption in transit and bcrypt password hashing.</li>
          <li>Token-based authentication with short-lived session tokens.</li>
          <li>Strict role-based access controls (parent, teacher, administrator).</li>
          <li>Audit logging of administrative actions.</li>
        </ul>
      </Section>

      <Section title="7. Retention">
        <p className="text-pretty">
          We retain learner records for the duration of enrolment plus the periods required by national education law,
          typically a minimum of five years after a learner exits the school.
        </p>
      </Section>

      <Section title="8. Contact">
        <p className="text-pretty">
          For any privacy concern, contact our Information Officer at{' '}
          <a href={`mailto:${SCHOOL.principalEmail}`} className="text-gold-500 hover:text-gold-600 underline">{SCHOOL.principalEmail}</a>{' '}
          or by post at: {SCHOOL.address}.
        </p>
      </Section>
    </article>
  );
}

function Section({ title, children }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-xl text-ink-900 dark:text-parchment-50">{title}</h2>
      <div className="text-ink-700 dark:text-parchment-200 leading-relaxed">{children}</div>
    </section>
  );
}
