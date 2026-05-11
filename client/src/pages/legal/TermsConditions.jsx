import { ExternalLink } from 'lucide-react';
import { SCHOOL, GOV_LINKS } from '@/lib/links';

export default function TermsConditions() {
  return (
    <article className="space-y-8">
      <header>
        <p className="eyebrow mb-3">Legal</p>
        <h1 className="font-display text-4xl text-ink-900 dark:text-parchment-50">Terms &amp; Conditions</h1>
        <p className="text-sm text-ink-500 dark:text-ink-300 mt-3">Last updated: {new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
        <div className="accent-rule mt-5 max-w-[120px]" />
      </header>

      <Section title="1. Use of the service">
        <p className="text-pretty">By using Lesedi, you agree to comply with all applicable South African laws and the policies of {SCHOOL.name}. You may only access an account that you have been authorised to use.</p>
      </Section>

      <Section title="2. Educational framework">
        <p className="text-pretty">All academic activity on this platform is governed by the{' '}
          <a href={GOV_LINKS.schoolsAct.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline inline-flex items-center gap-0.5">{GOV_LINKS.schoolsAct.label} <ExternalLink size={11} /></a>,{' '}
          the CAPS curriculum (<a href={GOV_LINKS.capsCurric.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline inline-flex items-center gap-0.5">DBE CAPS <ExternalLink size={11} /></a>), and Umalusi quality assurance.
          Educators are registered with the{' '}
          <a href={GOV_LINKS.sace.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline inline-flex items-center gap-0.5">{GOV_LINKS.sace.label} <ExternalLink size={11} /></a>.
        </p>
      </Section>

      <Section title="3. Parent/guardian responsibilities">
        <ul className="space-y-2 list-disc pl-5">
          <li>Provide accurate information during enrolment.</li>
          <li>Pay school fees and trip costs by stated deadlines unless an exemption has been arranged with administration.</li>
          <li>Submit signed consent forms before any school excursion.</li>
          <li>Communicate with teachers respectfully through the meeting-request feature.</li>
        </ul>
      </Section>

      <Section title="4. School's obligations">
        <ul className="space-y-2 list-disc pl-5">
          <li>Maintain accurate academic records and report progress at the end of each term.</li>
          <li>Notify parents of disciplinary issues, absences, and significant changes in performance.</li>
          <li>Process applications fairly and in accordance with our admissions policy.</li>
        </ul>
      </Section>

      <Section title="5. Payments">
        <p className="text-pretty">All payments processed through Lesedi receive a digital receipt for record-keeping. Refunds are subject to school policy and the nature of the payment. Tax-deductible donation certificates can be issued via{' '}
          <a href={GOV_LINKS.sars.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline inline-flex items-center gap-0.5">{GOV_LINKS.sars.label} <ExternalLink size={11} /></a>{' '}guidelines on request.
        </p>
      </Section>

      <Section title="6. Accounts &amp; security">
        <p>You are responsible for maintaining the confidentiality of your password. Notify us immediately at{' '}
          <a href={`mailto:${SCHOOL.email}`} className="text-gold-500 hover:text-gold-600 underline">{SCHOOL.email}</a>{' '}of any unauthorised access.</p>
      </Section>

      <Section title="7. Termination">
        <p>The school reserves the right to suspend access in cases of misuse, harassment, or breach of policy.</p>
      </Section>

      <Section title="8. Changes to these terms">
        <p>We may amend these terms from time to time. Material changes will be communicated via email and posted on this page with a new "last updated" date.</p>
      </Section>

      <Section title="9. Governing law &amp; disputes">
        <p>These terms are governed by the laws of the Republic of South Africa. Disputes will first be addressed through informal discussion with the school's administration.</p>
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
