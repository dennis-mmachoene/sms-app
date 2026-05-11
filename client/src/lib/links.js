/**
 * Centralized external hyperlinks used throughout the Lesedi UI.
 * Keeps outbound URLs consistent across footer, legal pages, About, and inline references.
 */

export const SCHOOL = {
  name: 'Mahlasedi Senior Secondary School',
  shortName: 'Mahlasedi SSS',
  systemName: 'Lesedi',
  tagline: '"Rays of Light" — Tirisano ka boikgafo, ka tshebetso ya marang',
  motto: 'Tirisano · Tshepedišo · Tlhabollo',
  address: '12 Hans van Rensburg Street, Polokwane Central, 0699',
  city: 'Polokwane',
  province: 'Limpopo',
  country: 'South Africa',
  phone: '+27 15 295 2200',
  fax: '+27 15 295 2299',
  email: 'admin@mahlasedi.school.za',
  principalEmail: 'principal@mahlasedi.school.za',
  // Hypothetical school social handles
  social: {
    facebook:  { label: 'Facebook',  url: 'https://www.facebook.com/MahlasediSeniorSecondary',     handle: '/MahlasediSeniorSecondary' },
    twitter:   { label: 'X',         url: 'https://x.com/MahlasediSSS',                            handle: '@MahlasediSSS' },
    instagram: { label: 'Instagram', url: 'https://www.instagram.com/mahlasedi_sss',               handle: '@mahlasedi_sss' },
    youtube:   { label: 'YouTube',   url: 'https://www.youtube.com/@MahlasediSeniorSecondary',     handle: '@MahlasediSeniorSecondary' },
    whatsapp:  { label: 'WhatsApp',  url: 'https://wa.me/27152952200',                             handle: '+27 15 295 2200' },
    linkedin:  { label: 'LinkedIn',  url: 'https://www.linkedin.com/school/mahlasedi-senior-secondary' },
  },
};

/**
 * Authoritative South African government & education references.
 * Every link below is a real, verifiable institutional URL.
 */
export const GOV_LINKS = {
  dbe:        { label: 'Department of Basic Education',           url: 'https://www.education.gov.za' },
  ledoe:      { label: 'Limpopo Department of Education',         url: 'https://www.education.limpopo.gov.za' },
  umalusi:    { label: 'Umalusi (Quality Council for GFET)',      url: 'https://www.umalusi.org.za' },
  sace:       { label: 'SA Council for Educators (SACE)',         url: 'https://www.sace.org.za' },
  saqa:       { label: 'SA Qualifications Authority (SAQA)',      url: 'https://www.saqa.org.za' },
  capsCurric: { label: 'CAPS Curriculum Documents',               url: 'https://www.education.gov.za/Curriculum/CurriculumAssessmentPolicyStatements(CAPS).aspx' },
  schoolsAct: { label: 'South African Schools Act, 1996',         url: 'https://www.education.gov.za/Legislation/Acts.aspx' },
  popia:      { label: 'POPIA Information Regulator',             url: 'https://inforegulator.org.za' },
  popiaAct:   { label: 'Protection of Personal Information Act',  url: 'https://www.justice.gov.za/inforeg/legal.html' },
  sars:       { label: 'SARS — School Donations Tax Certificates',url: 'https://www.sars.gov.za' },
  childline:  { label: 'Childline South Africa (24/7)',           url: 'https://www.childlinesa.org.za', phone: '116' },
  sadag:      { label: 'SADAG — Mental Health Helpline',          url: 'https://www.sadag.org', phone: '0800 567 567' },
  southAfricanGov: { label: 'gov.za — South African Government',  url: 'https://www.gov.za' },
};

/** Project / proposal credit links. */
export const PROJECT_LINKS = {
  team:       { label: 'Interface Innovators', url: '#' },
  github:     { label: 'GitHub Repository',    url: 'https://github.com/interface-innovators/lesedi-sms' },
  // For prospective external contributors
  reactDocs:  { label: 'React',                url: 'https://react.dev' },
  nodeDocs:   { label: 'Node.js',              url: 'https://nodejs.org' },
};
