/**
 * NSC curriculum (Mahlasedi SSS):
 *  • Grade 8 & 9 — General phase (9 compulsory subjects)
 *  • Grade 10–12 — FET phase (4 compulsory + 3 electives = 7 subjects)
 */

export const SUBJECTS_GRADE_8_9 = [
  'Mathematics',
  'English First Additional Language',
  'Sepedi Home Language',
  'Life Skills',
  'Social Sciences',
  'Economic and Management Sciences',
  'Natural Sciences',
  'Creative Arts',
  'Technology',
];

export const COMPULSORY_FET = [
  'Sepedi Home Language',
  'English First Additional Language',
  'Life Orientation',
  // Maths is special: Mathematics OR Mathematical Literacy
];

export const FET_MATHS_OPTIONS = ['Mathematics', 'Mathematical Literacy'];

export const FET_ELECTIVES = [
  'Accounting',
  'Business Studies',
  'Geography',
  'History',
  'Physical Sciences',     // requires Mathematics (not Maths Lit)
  'Agricultural Sciences',
  'Tourism',
  'Consumer Studies',
  'Life Sciences',
  'Commerce',
];

/**
 * Canonical FET stream definitions — one classroom is created per stream per
 * FET grade. A learner whose application matches a stream signature is placed
 * into the corresponding classroom; if no matching classroom has capacity the
 * approval fails with NO_CAPACITY and the admin must add a new classroom for
 * that stream (only the principal can authorise overflow).
 */
export const FET_STREAMS = [
  {
    code: 'A',
    label: 'Sciences',
    careerStream: 'Science & Engineering',
    maths: 'Mathematics',
    electives: ['Physical Sciences', 'Life Sciences', 'Geography'],
  },
  {
    code: 'B',
    label: 'Commerce',
    careerStream: 'Commerce & Finance',
    maths: 'Mathematics',
    electives: ['Accounting', 'Business Studies', 'Geography'],
  },
  {
    code: 'C',
    label: 'Humanities',
    careerStream: 'Humanities',
    maths: 'Mathematical Literacy',
    electives: ['History', 'Geography', 'Tourism'],
  },
  {
    code: 'D',
    label: 'General',
    careerStream: 'General',
    maths: 'Mathematical Literacy',
    electives: ['Business Studies', 'Tourism', 'Consumer Studies'],
  },
];

/** Common career-aligned combinations (acts as school policy hints). */
export const CAREER_STREAMS = {
  'Science & Engineering': {
    maths: 'Mathematics',
    electives: ['Physical Sciences', 'Life Sciences', 'Geography'],
  },
  'Health Sciences': {
    maths: 'Mathematics',
    electives: ['Physical Sciences', 'Life Sciences', 'Agricultural Sciences'],
  },
  'Commerce & Finance': {
    maths: 'Mathematics',
    electives: ['Accounting', 'Business Studies', 'Geography'],
  },
  'Humanities': {
    maths: 'Mathematical Literacy',
    electives: ['History', 'Geography', 'Tourism'],
  },
  'General': {
    maths: 'Mathematical Literacy',
    electives: ['Business Studies', 'Tourism', 'Consumer Studies'],
  },
};

export function getSubjectsForGrade(grade) {
  if (grade >= 8 && grade <= 9) return SUBJECTS_GRADE_8_9;
  if (grade >= 10 && grade <= 12) return [...COMPULSORY_FET, 'Mathematics or Mathematical Literacy', '...3 electives'];
  return [];
}

export function isValidFETCombination(maths, electives) {
  if (!FET_MATHS_OPTIONS.includes(maths)) return { valid: false, reason: 'Maths option invalid' };
  if (!Array.isArray(electives) || electives.length !== 3) return { valid: false, reason: 'Must select exactly 3 electives' };
  if (electives.includes('Physical Sciences') && maths !== 'Mathematics') {
    return { valid: false, reason: 'Physical Sciences requires Mathematics (not Maths Literacy)' };
  }
  const dupes = new Set(electives);
  if (dupes.size !== 3) return { valid: false, reason: 'Electives must be distinct' };
  for (const e of electives) {
    if (!FET_ELECTIVES.includes(e)) return { valid: false, reason: `Unknown elective: ${e}` };
  }
  return { valid: true };
}

/**
 * Build the canonical stream signature for a FET subject combination.
 * Returns null for senior phase (where signature is meaningless).
 *
 *   streamSignature('Mathematics', ['Physical Sciences', 'Life Sciences', 'Geography'])
 *   → 'Mathematics|Geography,Life Sciences,Physical Sciences'
 *
 * Comparing two learners' signatures tells you whether they belong in the
 * same FET classroom.
 */
export function streamSignature(maths, electives) {
  if (!maths || !Array.isArray(electives) || electives.length === 0) return null;
  return `${maths}|${[...electives].sort().join(',')}`;
}

/**
 * Convenience: which stream label corresponds to a given signature?
 * Returns the FET_STREAMS entry or null if no canonical match.
 */
export function findStreamBySignature(signature) {
  if (!signature) return null;
  return FET_STREAMS.find(s => streamSignature(s.maths, s.electives) === signature) || null;
}
