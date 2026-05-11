import { ExternalLink } from 'lucide-react';
import { SCHOOL, GOV_LINKS } from '@/lib/links';

export default function DisclaimerPage() {
  return (
    <article className="space-y-8">
      <header>
        <p className="eyebrow mb-3">Legal</p>
        <h1 className="font-display text-4xl text-ink-900 dark:text-parchment-50">Disclaimer</h1>
        <p className="text-sm text-ink-500 dark:text-ink-300 mt-3">Last updated: {new Date().toLocaleDateString('en-ZA', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
        <div className="accent-rule mt-5 max-w-[120px]" />
      </header>

      <Section title="Information accuracy">
        <p className="text-pretty">Information on Lesedi is maintained by {SCHOOL.name} staff and updated as soon as practicable. While we strive for accuracy, the school accepts no responsibility for any error or omission. For authoritative information regarding the South African school system, refer directly to the{' '}
          <a href={GOV_LINKS.dbe.url} target="_blank" rel="noopener noreferrer" className="text-gold-500 hover:text-gold-600 underline inline-flex items-center gap-0.5">{GOV_LINKS.dbe.label} <ExternalLink size={11} /></a>.
        </p>
      </Section>

      <Section title="External links">
        <p className="text-pretty">Lesedi contains links to external websites, including official government resources, social-media platforms, and educational authorities. We are not responsible for the content, privacy practices, or availability of those sites. Linking does not constitute endorsement, and visiting external sites is at your own discretion.</p>
      </Section>

      <Section title="AI assistant">
        <p className="text-pretty">The "Ask Lesedi" assistant uses generative AI to help you find information about Mahlasedi. While we aim for the assistant to be helpful and accurate, AI responses may occasionally be incorrect, incomplete, or out of date. <strong>Always verify important information</strong> with a member of staff before acting on assistant guidance. The assistant cannot give medical, legal, or financial advice.</p>
      </Section>

      <Section title="Payment disclaimer">
        <p className="text-pretty">The payment functionality demonstrated in this academic project uses a mock gateway. In a production deployment, all payments would be processed through a regulated South African payment provider, with appropriate fraud, refund, and chargeback procedures.</p>
      </Section>

      <Section title="Liability">
        <p className="text-pretty">{SCHOOL.name} shall not be liable for any direct, indirect, incidental, or consequential damages arising from the use of, or inability to use, this platform. This does not exclude any liability that cannot be excluded under South African consumer protection law.</p>
      </Section>

      <Section title="Copyright">
        <p className="text-pretty">All content, branding, and code on Lesedi — including logos, illustrations, and the "Lesedi" name — are the property of {SCHOOL.name} and Interface Innovators, except where otherwise indicated. Reproduction without written permission is not permitted.</p>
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
