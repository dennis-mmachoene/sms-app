/* eslint-disable no-console */
/**
 * Seed data for Lesedi SMS — Mahlasedi Senior Secondary School.
 *
 * Generates a rich, lived-in dataset:
 *  • 2 admins (one is the principal), 14 teachers, 18 parents, 50+ learners across all grades
 *  • Stream-pure FET classrooms (Sciences / Commerce / Humanities / General) + senior phase classes
 *  • Subject catalog + classroom-scoped teacher-subject assignments
 *  • Multi-term academic progress for the current year and the previous year
 *  • Mixed application statuses (PENDING / APPROVED / REJECTED)
 *  • Pending and confirmed parent-teacher meetings
 *  • Mixed payment statuses with full receipts
 *  • Open, closed, and completed trips with attendance records
 */

import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
dotenv.config();

import {
  sequelize,
  User, Application, Learner, Classroom,
  Subject, TeacherSubject, LearnerSubject,
  AcademicProgress, Meeting, Payment,
  Trip, TripLearner, Notification, AuditLog,
} from '../models/index.js';

import {
  SUBJECTS_GRADE_8_9, COMPULSORY_FET, FET_STREAMS, streamSignature,
} from '../config/curriculum.js';
import { generateSAID } from '../utils/saIdGenerator.js';
import { generateLearnerCode } from '../utils/helpers.js';

const CURRENT_YEAR = new Date().getFullYear();
const PREV_YEAR = CURRENT_YEAR - 1;
const COST = 12;
const DEFAULT_PASSWORD = 'Password@123';

// ─── Helpers ─────────────────────────────────────────────────────
const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randFloat = (min, max, decimals = 2) =>
  +(Math.random() * (max - min) + min).toFixed(decimals);

async function hashPwd(pw = DEFAULT_PASSWORD) {
  return bcrypt.hash(pw, COST);
}

// ─── Data pools ──────────────────────────────────────────────────

const SOTHO_FIRST_NAMES = {
  Male: ['Lebogang', 'Tumelo', 'Kgosi', 'Tshepo', 'Mpho', 'Karabo', 'Thabo', 'Boitumelo',
    'Lesedi', 'Reabetswe', 'Nkosinathi', 'Bongani', 'Sipho', 'Sello', 'Refilwe'],
  Female: ['Naledi', 'Lerato', 'Palesa', 'Mmabatho', 'Nthabiseng', 'Bontle', 'Tlotlo',
    'Refiloe', 'Tebogo', 'Dineo', 'Ofentse', 'Boipelo', 'Karabo', 'Pulane', 'Tshegofatso'],
};

const SURNAMES = ['Mokoena', 'Dlamini', 'Mahlangu', 'Sibiya', 'Mokgatla', 'Ramphele',
  'Tshabalala', 'Modise', 'Nkosi', 'Mashego', 'Maluleke', 'Phiri', 'Sefako',
  'Maboya', 'Mabuza', 'Sithole', 'Ngwenya', 'Mthembu', 'Kgomo', 'Mogale',
  'Sekgobela', 'Mosiane', 'Letlhake', 'Thwala', 'Khumalo'];

const PREVIOUS_SCHOOLS = [
  'Mokopane Primary', 'Lebowakgomo Combined School', 'Northern Heights Primary',
  'Springfield Convent', 'Polokwane Primary', 'Mankweng Park Primary',
  'Hoërskool Pietersburg', 'Capricorn Primary', 'Tom Naudé Primary',
];

// ─── Wipe existing data ──────────────────────────────────────────
async function wipeAll() {
  console.log('Wiping existing data...');
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
  for (const m of [
    AuditLog, Notification, TripLearner, Trip, Payment,
    Meeting, AcademicProgress, LearnerSubject, TeacherSubject,
    Learner, Classroom, Application, Subject,
  ]) {
    await m.destroy({ where: {}, truncate: true, force: true });
  }
  await sequelize.query('DELETE FROM refresh_tokens');
  await sequelize.query('DELETE FROM users');
  await sequelize.query('ALTER TABLE users AUTO_INCREMENT = 1');
  await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
  console.log('  ✓ Wiped');
}

// ─── 1. Subjects catalog ─────────────────────────────────────────
async function seedSubjects() {
  console.log('Seeding subjects...');
  const subjects = [
    // Senior phase (G8/9)
    { name: 'Mathematics', code: 'MATH', phase: 'SENIOR', isCompulsory: true, description: 'Senior phase mathematics' },
    { name: 'English First Additional Language', code: 'EFAL', phase: 'SENIOR', isCompulsory: true },
    { name: 'Sepedi Home Language', code: 'SEPHL', phase: 'SENIOR', isCompulsory: true },
    { name: 'Life Skills', code: 'LSK', phase: 'SENIOR', isCompulsory: true },
    { name: 'Social Sciences', code: 'SS', phase: 'SENIOR', isCompulsory: true },
    { name: 'Economic and Management Sciences', code: 'EMS', phase: 'SENIOR', isCompulsory: true },
    { name: 'Natural Sciences', code: 'NS', phase: 'SENIOR', isCompulsory: true },
    { name: 'Creative Arts', code: 'CA', phase: 'SENIOR', isCompulsory: true },
    { name: 'Technology', code: 'TECH', phase: 'SENIOR', isCompulsory: true },
    // FET (G10–12) — compulsory
    { name: 'Life Orientation', code: 'LO', phase: 'FET', isCompulsory: true },
    { name: 'Mathematical Literacy', code: 'MLIT', phase: 'FET', isCompulsory: false, description: 'Alternative to Mathematics core' },
    // FET electives
    { name: 'Accounting', code: 'ACC', phase: 'FET' },
    { name: 'Business Studies', code: 'BSTD', phase: 'FET' },
    { name: 'Geography', code: 'GEO', phase: 'FET' },
    { name: 'History', code: 'HIST', phase: 'FET' },
    { name: 'Physical Sciences', code: 'PHYS', phase: 'FET', description: 'Requires Mathematics core' },
    { name: 'Agricultural Sciences', code: 'AGRI', phase: 'FET' },
    { name: 'Tourism', code: 'TOUR', phase: 'FET' },
    { name: 'Consumer Studies', code: 'CSTD', phase: 'FET' },
    { name: 'Life Sciences', code: 'LIFE', phase: 'FET' },
    { name: 'Commerce', code: 'COMM', phase: 'FET' },
  ];
  await Subject.bulkCreate(subjects);
  console.log(`  ✓ ${subjects.length} subjects seeded`);
}

// ─── 2. Admins + Teachers ────────────────────────────────────────
async function seedStaff() {
  console.log('Seeding admins + teachers...');
  const passwordHash = await hashPwd();

  // principal@mahlasedi.school.za is the only admin with isPrincipal=true.
  const admins = [
    { email: 'admin@mahlasedi.school.za', firstName: 'Refilwe', lastName: 'Mokwena', phone: '015 295 2200', staffNumber: 'ADM-001', isPrincipal: false },
    { email: 'principal@mahlasedi.school.za', firstName: 'David', lastName: 'Manganye', phone: '015 295 2201', staffNumber: 'ADM-002', isPrincipal: true },
  ].map(a => ({ ...a, passwordHash, role: 'admin', isActive: true, isEmailVerified: true }));

  const teachers = [
    { firstName: 'Thandi', lastName: 'Mahlangu', email: 'tmahlangu@mahlasedi.school.za', staffNumber: 'TCH-001', qualifications: 'BEd Honours, Mathematics & Sciences' },
    { firstName: 'Sipho', lastName: 'Khoza', email: 'skhoza@mahlasedi.school.za', staffNumber: 'TCH-002', qualifications: 'BSc Hons (Physics)' },
    { firstName: 'Naledi', lastName: 'Modise', email: 'nmodise@mahlasedi.school.za', staffNumber: 'TCH-003', qualifications: 'BA Languages, PGCE' },
    { firstName: 'Karabo', lastName: 'Sefako', email: 'ksefako@mahlasedi.school.za', staffNumber: 'TCH-004', qualifications: 'BCom Accounting, PGCE' },
    { firstName: 'Bongani', lastName: 'Sithole', email: 'bsithole@mahlasedi.school.za', staffNumber: 'TCH-005', qualifications: 'BA History, BEd' },
    { firstName: 'Lerato', lastName: 'Phiri', email: 'lphiri@mahlasedi.school.za', staffNumber: 'TCH-006', qualifications: 'BSc (Geography)' },
    { firstName: 'Tumelo', lastName: 'Mokgatla', email: 'tmokgatla@mahlasedi.school.za', staffNumber: 'TCH-007', qualifications: 'BA Sepedi Language' },
    { firstName: 'Mpho', lastName: 'Tshabalala', email: 'mtshabalala@mahlasedi.school.za', staffNumber: 'TCH-008', qualifications: 'BSc Hons Life Sciences' },
    { firstName: 'Palesa', lastName: 'Mabuza', email: 'pmabuza@mahlasedi.school.za', staffNumber: 'TCH-009', qualifications: 'BA English, MA Linguistics' },
    { firstName: 'Tshepo', lastName: 'Maluleke', email: 'tmaluleke@mahlasedi.school.za', staffNumber: 'TCH-010', qualifications: 'BCom (Business)' },
    { firstName: 'Bontle', lastName: 'Nkosi', email: 'bnkosi@mahlasedi.school.za', staffNumber: 'TCH-011', qualifications: 'BSc Agriculture' },
    { firstName: 'Kgosi', lastName: 'Ramphele', email: 'kramphele@mahlasedi.school.za', staffNumber: 'TCH-012', qualifications: 'BCom Accounting Hons' },
    { firstName: 'Mmabatho', lastName: 'Mashego', email: 'mmashego@mahlasedi.school.za', staffNumber: 'TCH-013', qualifications: 'BA Creative Arts' },
    { firstName: 'Reabetswe', lastName: 'Letlhake', email: 'rletlhake@mahlasedi.school.za', staffNumber: 'TCH-014', qualifications: 'BEd (Life Orientation)' },
  ].map(t => ({
    ...t, passwordHash, role: 'teacher', isActive: true, isEmailVerified: true,
    isPrincipal: false,
    phone: `015 295 ${randInt(2210, 2299)}`
  }));

  const adminRecords = await User.bulkCreate(admins);
  const teacherRecords = await User.bulkCreate(teachers);
  console.log(`  ✓ ${adminRecords.length} admins + ${teacherRecords.length} teachers (principal: ${adminRecords.find(a => a.isPrincipal)?.email})`);
  return { admins: adminRecords, teachers: teacherRecords };
}

// ─── 3. Classrooms ───────────────────────────────────────────────
//
// Senior phase (G8/G9): 2 classes per grade (A, B), no streamSignature.
// FET phase (G10–G12):  one classroom per stream (A=Sciences, B=Commerce,
//                       C=Humanities, D=General), each carrying its
//                       canonical streamSignature.
async function seedClassrooms(teachers) {
  console.log('Seeding classrooms...');
  const classes = [];
  let teacherIdx = 0;

  // Senior phase
  for (const grade of [8, 9]) {
    for (const letter of ['A', 'B']) {
      classes.push({
        name: `${grade}${letter}`,
        grade,
        academicYear: CURRENT_YEAR,
        classTeacherId: teachers[teacherIdx % teachers.length].id,
        capacity: 40,
        streamSignature: null,
        isOverflow: false,
      });
      teacherIdx++;
    }
  }

  // FET phase — one classroom per stream per grade
  for (const grade of [10, 11, 12]) {
    for (const stream of FET_STREAMS) {
      classes.push({
        name: `${grade}${stream.code}`,
        grade,
        academicYear: CURRENT_YEAR,
        classTeacherId: teachers[teacherIdx % teachers.length].id,
        capacity: 40,
        streamSignature: streamSignature(stream.maths, stream.electives),
        isOverflow: false,
      });
      teacherIdx++;
    }
  }

  const records = await Classroom.bulkCreate(classes);
  console.log(`  ✓ ${records.length} classrooms (4 senior + 12 FET)`);
  return records;
}

// ─── 4. Teacher-subject assignments (classroom-scoped) ──────────
//
// For each teacher we describe what they teach as `(subject, grade)` pairs.
// We then expand each pair to one assignment row PER classroom in that grade
// where the subject is actually delivered:
//   • Senior phase subjects → every senior classroom for the matching grade.
//   • FET compulsory (LO, Sepedi HL, EFAL) → every FET classroom for the grade.
//   • FET Mathematics → only classrooms whose stream uses Mathematics.
//   • FET Mathematical Literacy → only classrooms using Maths Literacy.
//   • FET electives → only classrooms whose streamSignature contains the elective.
async function seedTeacherSubjects(teachers, subjectsByName, classrooms) {
  console.log('Seeding teacher-subject assignments...');
  const assignments = [
    // Thandi (Math)
    { idx: 0, subjects: ['Mathematics'], grades: [8, 9, 10, 11, 12] },
    { idx: 0, subjects: ['Mathematical Literacy'], grades: [10, 11, 12] },
    // Sipho (Physical Sciences + Natural Sciences)
    { idx: 1, subjects: ['Physical Sciences'], grades: [10, 11, 12] },
    { idx: 1, subjects: ['Natural Sciences'], grades: [8, 9] },
    // Naledi (English G8-12)
    { idx: 2, subjects: ['English First Additional Language'], grades: [8, 9, 10, 11, 12] },
    // Karabo (Accounting + EMS)
    { idx: 3, subjects: ['Accounting'], grades: [10, 11, 12] },
    { idx: 3, subjects: ['Economic and Management Sciences'], grades: [8, 9] },
    // Bongani (History + Social Sciences)
    { idx: 4, subjects: ['History'], grades: [10, 11, 12] },
    { idx: 4, subjects: ['Social Sciences'], grades: [8, 9] },
    // Lerato (Geography + Tourism)
    { idx: 5, subjects: ['Geography'], grades: [10, 11, 12] },
    { idx: 5, subjects: ['Tourism'], grades: [10, 11, 12] },
    // Tumelo (Sepedi)
    { idx: 6, subjects: ['Sepedi Home Language'], grades: [8, 9, 10, 11, 12] },
    // Mpho (Life Sciences)
    { idx: 7, subjects: ['Life Sciences'], grades: [10, 11, 12] },
    // Palesa (English G10-12 — second teacher for FET English)
    { idx: 8, subjects: ['English First Additional Language'], grades: [10, 11, 12] },
    // Tshepo (Business Studies + Commerce)
    { idx: 9, subjects: ['Business Studies'], grades: [10, 11, 12] },
    { idx: 9, subjects: ['Commerce'], grades: [10, 11, 12] },
    // Bontle (Agricultural Sciences + Consumer Studies)
    { idx: 10, subjects: ['Agricultural Sciences'], grades: [10, 11, 12] },
    { idx: 10, subjects: ['Consumer Studies'], grades: [10, 11, 12] },
    // Kgosi (Accounting also G12 — second Accounting teacher for senior FET)
    { idx: 11, subjects: ['Accounting'], grades: [11, 12] },
    // Mmabatho (Creative Arts + Technology)
    { idx: 12, subjects: ['Creative Arts'], grades: [8, 9] },
    { idx: 12, subjects: ['Technology'], grades: [8, 9] },
    // Reabetswe (Life Skills + Life Orientation)
    { idx: 13, subjects: ['Life Skills'], grades: [8, 9] },
    { idx: 13, subjects: ['Life Orientation'], grades: [10, 11, 12] },
  ];

  const rows = [];

  // Group classrooms by grade for fast lookup
  const classroomsByGrade = new Map();
  for (const c of classrooms) {
    if (!classroomsByGrade.has(c.grade)) classroomsByGrade.set(c.grade, []);
    classroomsByGrade.get(c.grade).push(c);
  }

  // Decide which classrooms a given subject is delivered in for a given grade
  function classroomsForSubject(subjectName, grade) {
    const inGrade = classroomsByGrade.get(grade) || [];
    if (grade <= 9) {
      // Senior phase — every senior classroom carries every senior subject
      return inGrade;
    }
    // FET (10–12)
    if (COMPULSORY_FET.includes(subjectName)) return inGrade; // delivered in every FET class
    if (subjectName === 'Mathematics') {
      return inGrade.filter(c => {
        const stream = FET_STREAMS.find(s => streamSignature(s.maths, s.electives) === c.streamSignature);
        return stream?.maths === 'Mathematics';
      });
    }
    if (subjectName === 'Mathematical Literacy') {
      return inGrade.filter(c => {
        const stream = FET_STREAMS.find(s => streamSignature(s.maths, s.electives) === c.streamSignature);
        return stream?.maths === 'Mathematical Literacy';
      });
    }
    // Elective subject — match against streams that include it
    return inGrade.filter(c => {
      const stream = FET_STREAMS.find(s => streamSignature(s.maths, s.electives) === c.streamSignature);
      return stream?.electives?.includes(subjectName);
    });
  }

  // Track (teacher, subject, classroom, year) tuples already seen to avoid dupes
  const seen = new Set();
  for (const a of assignments) {
    for (const subjName of a.subjects) {
      const subject = subjectsByName.get(subjName);
      if (!subject) continue;
      for (const grade of a.grades) {
        const targets = classroomsForSubject(subjName, grade);
        for (const c of targets) {
          const key = `${teachers[a.idx].id}|${subject.id}|${c.id}|${CURRENT_YEAR}`;
          if (seen.has(key)) continue;
          seen.add(key);
          rows.push({
            teacherId: teachers[a.idx].id,
            subjectId: subject.id,
            classroomId: c.id,
            grade,
            academicYear: CURRENT_YEAR,
          });
        }
      }
    }
  }

  await TeacherSubject.bulkCreate(rows, { ignoreDuplicates: true });
  console.log(`  ✓ ${rows.length} teacher-subject rows (each scoped to a classroom)`);
}

// ─── 5. Parents + Learners + Applications ───────────────────────
async function seedParentsLearnersApplications(classrooms, subjectsByName, teachers) {
  console.log('Seeding parents, learners, and applications...');
  const passwordHash = await hashPwd();

  // 18 parents
  const parents = [];
  for (let i = 0; i < 18; i++) {
    const gender = rand(['Male', 'Female']);
    const firstName = rand(SOTHO_FIRST_NAMES[gender]);
    const surname = rand(SURNAMES);
    parents.push({
      email: `${firstName.toLowerCase()}.${surname.toLowerCase()}${i}@example.co.za`,
      passwordHash,
      role: 'parent',
      firstName,
      lastName: surname,
      phone: `082 ${randInt(1000000, 9999999)}`,
      saIdNumber: generateSAID(`19${randInt(70, 89)}-${String(randInt(1, 12)).padStart(2, '0')}-${String(randInt(1, 28)).padStart(2, '0')}`, gender, i),
      isActive: true,
      isEmailVerified: true,
    });
  }
  // Demo parent
  parents.unshift({
    email: 'parent@demo.za',
    passwordHash,
    role: 'parent',
    firstName: 'Lebogang',
    lastName: 'Mokoena',
    phone: '082 123 4567',
    saIdNumber: generateSAID('1980-04-12', 'Male', 100),
    isActive: true,
    isEmailVerified: true,
  });

  const parentRecords = await User.bulkCreate(parents);
  console.log(`  ✓ ${parentRecords.length} parents`);

  const learnersToCreate = [];

  // Demo parent: 2 kids
  const demoParent = parentRecords[0];
  const demoSciences = FET_STREAMS[0]; // Sciences
  const demoKids = [
    {
      firstName: 'Tshepo', lastName: 'Mokoena', gender: 'Male', grade: 10, dob: '2009-06-15',
      stream: demoSciences,
    },
    {
      firstName: 'Naledi', lastName: 'Mokoena', gender: 'Female', grade: 8, dob: '2011-08-22',
      stream: null,
    },
  ];
  for (const kid of demoKids) {
    const saId = generateSAID(kid.dob, kid.gender);
    const isFET = kid.grade >= 10;
    learnersToCreate.push({
      _parentId: demoParent.id,
      saIdNumber: saId,
      firstName: kid.firstName,
      lastName: kid.lastName,
      gender: kid.gender,
      grade: kid.grade,
      dateOfBirth: kid.dob,
      mathsOption: isFET ? kid.stream.maths : null,
      electives: isFET ? kid.stream.electives : null,
      careerStream: isFET ? kid.stream.careerStream : null,
    });
  }

  // Other parents: 1-3 kids each
  for (let p = 1; p < parentRecords.length; p++) {
    const parent = parentRecords[p];
    const kidCount = randInt(1, 3);
    for (let k = 0; k < kidCount; k++) {
      const grade = randInt(8, 12);
      const gender = rand(['Male', 'Female']);
      const firstName = rand(SOTHO_FIRST_NAMES[gender]);
      const dobYear = CURRENT_YEAR - (grade - 1) - 6;
      const dob = `${dobYear}-${String(randInt(1, 12)).padStart(2, '0')}-${String(randInt(1, 28)).padStart(2, '0')}`;
      const stream = grade >= 10 ? rand(FET_STREAMS) : null;
      learnersToCreate.push({
        _parentId: parent.id,
        saIdNumber: generateSAID(dob, gender, p * 10 + k),
        firstName,
        lastName: parent.lastName,
        gender,
        grade,
        dateOfBirth: dob,
        mathsOption: stream?.maths || null,
        electives: stream?.electives || null,
        careerStream: stream?.careerStream || null,
      });
    }
  }

  // Pick a classroom for a learner — must match grade AND, for FET, stream signature.
  function pickClassroom(grade, mathsOption, electives) {
    const sig = grade >= 10 ? streamSignature(mathsOption, electives) : null;
    const candidates = classrooms.filter(c =>
      c.grade === grade &&
      ((grade <= 9 && c.streamSignature == null) ||
       (grade >= 10 && c.streamSignature === sig))
    );
    if (!candidates.length) return null;
    return rand(candidates);
  }

  // Create approved applications + learners
  let codeSeq = 1;
  for (const proto of learnersToCreate) {
    const app = await Application.create({
      parentUserId: proto._parentId,
      learnerSaId: proto.saIdNumber,
      firstName: proto.firstName,
      lastName: proto.lastName,
      dateOfBirth: proto.dateOfBirth,
      gender: proto.gender,
      gradeApplyingFor: proto.grade,
      mathsOption: proto.mathsOption,
      electives: proto.electives,
      careerStream: proto.careerStream,
      previousSchool: rand(PREVIOUS_SCHOOLS),
      previousGrade: `Grade ${proto.grade - 1}`,
      status: 'APPROVED',
      reviewedAt: new Date(Date.now() - randInt(30, 365) * 24 * 60 * 60 * 1000),
    });

    const classroom = pickClassroom(proto.grade, proto.mathsOption, proto.electives);
    if (!classroom) {
      throw new Error(`No classroom found for grade ${proto.grade} with stream sig ${streamSignature(proto.mathsOption, proto.electives)}.`);
    }
    const learner = await Learner.create({
      learnerCode: generateLearnerCode(CURRENT_YEAR, codeSeq++),
      saIdNumber: proto.saIdNumber,
      firstName: proto.firstName,
      lastName: proto.lastName,
      dateOfBirth: proto.dateOfBirth,
      gender: proto.gender,
      grade: proto.grade,
      classroomId: classroom.id,
      parentUserId: proto._parentId,
      applicationId: app.id,
      mathsOption: proto.mathsOption,
      electives: proto.electives,
      careerStream: proto.careerStream,
      enrolledAt: new Date(Date.now() - randInt(30, 365) * 24 * 60 * 60 * 1000),
      status: 'ACTIVE',
    });

    app.resultingLearnerId = learner.id;
    await app.save();

    // Enroll learner in subjects
    let subjectNames;
    if (proto.grade <= 9) {
      subjectNames = SUBJECTS_GRADE_8_9;
    } else {
      subjectNames = [...COMPULSORY_FET, proto.mathsOption, ...proto.electives];
    }
    for (const sn of subjectNames) {
      const subj = subjectsByName.get(sn);
      if (subj) {
        await LearnerSubject.create({
          learnerId: learner.id,
          subjectId: subj.id,
          academicYear: CURRENT_YEAR,
        });
      }
    }
  }

  // Pending applications — use canonical FET_STREAMS so they're approvable
  const pendingProspects = [
    { first: 'Sello', last: 'Mokwena', gender: 'Male', grade: 8, dob: '2011-03-15' },
    { first: 'Refiloe', last: 'Sebola', gender: 'Female', grade: 10, dob: '2009-11-04' },
    { first: 'Kgaugelo', last: 'Mathebula', gender: 'Male', grade: 9, dob: '2010-07-20' },
    { first: 'Boitumelo', last: 'Mokwena', gender: 'Female', grade: 11, dob: '2008-02-12' },
    { first: 'Onthatile', last: 'Lekganyane', gender: 'Female', grade: 8, dob: '2011-12-05' },
  ];
  for (let i = 0; i < pendingProspects.length; i++) {
    const p = pendingProspects[i];
    const parent = parentRecords[1 + i];
    const stream = p.grade >= 10 ? rand(FET_STREAMS) : null;
    await Application.create({
      parentUserId: parent.id,
      learnerSaId: generateSAID(p.dob, p.gender, 200 + i),
      firstName: p.first,
      lastName: p.last,
      dateOfBirth: p.dob,
      gender: p.gender,
      gradeApplyingFor: p.grade,
      mathsOption: stream?.maths || null,
      electives: stream?.electives || null,
      careerStream: stream?.careerStream || null,
      previousSchool: rand(PREVIOUS_SCHOOLS),
      previousGrade: `Grade ${p.grade - 1}`,
      status: 'PENDING',
    });
  }

  // Rejected applications
  const rejectedReasons = [
    'Required documentation incomplete: birth certificate not legible. Please resubmit with a clear scan.',
    'Grade requested is currently full. We encourage you to apply again next academic year.',
    'Proof of residence falls outside our feeder zone. Please contact admin if you believe this is incorrect.',
  ];
  for (let i = 0; i < rejectedReasons.length; i++) {
    const parent = parentRecords[6 + i];
    const gender = rand(['Male', 'Female']);
    const grade = randInt(8, 11);
    const dobYear = CURRENT_YEAR - grade + 1;
    const dob = `${dobYear}-${String(randInt(1, 12)).padStart(2, '0')}-${String(randInt(1, 28)).padStart(2, '0')}`;
    const stream = grade >= 10 ? rand(FET_STREAMS) : null;
    await Application.create({
      parentUserId: parent.id,
      learnerSaId: generateSAID(dob, gender, 300 + i),
      firstName: rand(SOTHO_FIRST_NAMES[gender]),
      lastName: parent.lastName,
      dateOfBirth: dob,
      gender,
      gradeApplyingFor: grade,
      mathsOption: stream?.maths || null,
      electives: stream?.electives || null,
      previousSchool: rand(PREVIOUS_SCHOOLS),
      status: 'REJECTED',
      rejectionReason: rejectedReasons[i],
      reviewedAt: new Date(Date.now() - randInt(7, 60) * 24 * 60 * 60 * 1000),
    });
  }

  console.log(`  ✓ ${learnersToCreate.length} learners enrolled, 5 pending + 3 rejected applications`);
  return { parents: parentRecords };
}

// ─── 6. Academic progress (multi-term, current + prior year) ────
async function seedAcademicProgress(teachers, subjectsByName) {
  console.log('Seeding academic progress (this may take a moment)...');
  const learners = await Learner.findAll({ include: [{ model: LearnerSubject, as: 'subjectEnrolments' }] });

  // (subjectId, classroomId) -> teacherId  (preferred — classroom-scoped)
  // (subjectId, grade) -> teacherId        (fallback)
  const teacherForSubjectInClass = new Map();
  const teacherForSubjectInGrade = new Map();

  const teacherSubjects = await TeacherSubject.findAll({ include: [{ model: Subject }] });
  for (const ts of teacherSubjects) {
    const ck = `${ts.subjectId}-${ts.classroomId}`;
    if (ts.classroomId && !teacherForSubjectInClass.has(ck)) teacherForSubjectInClass.set(ck, ts.teacherId);
    const gk = `${ts.subjectId}-${ts.grade}`;
    if (!teacherForSubjectInGrade.has(gk)) teacherForSubjectInGrade.set(gk, ts.teacherId);
  }

  const rows = [];
  const subjectMean = {
    'Mathematics': 58, 'Mathematical Literacy': 67, 'Physical Sciences': 56,
    'English First Additional Language': 65, 'Sepedi Home Language': 71,
    'Life Orientation': 78, 'Life Skills': 75, 'Life Sciences': 64,
    'Geography': 66, 'History': 68, 'Accounting': 62, 'Business Studies': 67,
    'Economic and Management Sciences': 64, 'Tourism': 70, 'Consumer Studies': 72,
    'Agricultural Sciences': 65, 'Commerce': 66, 'Natural Sciences': 60,
    'Social Sciences': 67, 'Creative Arts': 73, 'Technology': 68,
  };

  for (const learner of learners) {
    const learnerBias = randInt(-12, 12);

    for (const ls of learner.subjectEnrolments) {
      const subj = await Subject.findByPk(ls.subjectId);
      if (!subj) continue;
      const baseline = subjectMean[subj.name] || 65;
      const teacherId =
        teacherForSubjectInClass.get(`${subj.id}-${learner.classroomId}`) ||
        teacherForSubjectInGrade.get(`${subj.id}-${learner.grade}`) ||
        teachers[0].id;

      // Term 1 + 2 (current year)
      for (const term of [1, 2]) {
        const noise = randFloat(-8, 8, 1);
        const mark = Math.max(15, Math.min(98, baseline + learnerBias + noise + (term === 2 ? 1.5 : 0)));
        rows.push({
          learnerId: learner.id,
          subjectId: subj.id,
          term,
          academicYear: CURRENT_YEAR,
          mark: +mark.toFixed(2),
          recordedByUserId: teacherId,
          comment: term === 2 && mark < 50 ? 'Needs additional support — recommended extra classes.' : null,
        });
      }

      // Term 3 (some learners)
      if (Math.random() < 0.6) {
        const noise = randFloat(-6, 6, 1);
        const mark = Math.max(20, Math.min(98, baseline + learnerBias + noise + 2));
        rows.push({
          learnerId: learner.id,
          subjectId: subj.id,
          term: 3,
          academicYear: CURRENT_YEAR,
          mark: +mark.toFixed(2),
          recordedByUserId: teacherId,
        });
      }

      // Prior year — full 4 terms (so report cards work for prior year)
      if (learner.grade > 8 && Math.random() < 0.7) {
        for (const term of [1, 2, 3, 4]) {
          const noise = randFloat(-10, 10, 1);
          const mark = Math.max(20, Math.min(95, baseline + learnerBias + noise - 3));
          rows.push({
            learnerId: learner.id,
            subjectId: subj.id,
            term,
            academicYear: PREV_YEAR,
            mark: +mark.toFixed(2),
            recordedByUserId: teacherId,
          });
        }
      }
    }
  }

  const CHUNK = 500;
  for (let i = 0; i < rows.length; i += CHUNK) {
    await AcademicProgress.bulkCreate(rows.slice(i, i + CHUNK), { ignoreDuplicates: true });
  }
  console.log(`  ✓ ${rows.length} academic progress records`);
}

// ─── 7. Meetings ─────────────────────────────────────────────────
//
// Strict rule: a parent can only request a meeting with the class teacher of
// their child's classroom.  All seeded meetings respect this.
async function seedMeetings(parents, _teachers) {
  console.log('Seeding meetings...');
  const learners = await Learner.findAll({
    include: [{ model: Classroom, as: 'classroom' }],
  });
  const parentLearnerMap = new Map();
  for (const l of learners) {
    if (!parentLearnerMap.has(l.parentUserId)) parentLearnerMap.set(l.parentUserId, []);
    parentLearnerMap.get(l.parentUserId).push(l);
  }

  const topics = [
    'Discuss Term 2 progress',
    'Concerns about Mathematics performance',
    'Behavioural feedback from class teacher',
    'University application guidance',
    'Subject change request for next term',
    'Attendance and punctuality',
    'Discuss extra classes',
    'Career counselling',
  ];

  function pickValidLearner(parent) {
    const kids = (parentLearnerMap.get(parent.id) || []).filter(l => l.classroom?.classTeacherId);
    return kids.length ? rand(kids) : null;
  }

  const rows = [];

  // 6 PENDING
  for (let i = 0; i < 6; i++) {
    const parent = rand(parents.slice(0, 12));
    const learner = pickValidLearner(parent);
    if (!learner) continue;
    rows.push({
      parentUserId: parent.id,
      teacherUserId: learner.classroom.classTeacherId,
      learnerId: learner.id,
      proposedDate: new Date(Date.now() + randInt(2, 14) * 24 * 60 * 60 * 1000),
      topic: rand(topics),
      parentNote: 'Please advise an appropriate slot. Thank you.',
      status: 'PENDING',
      meetingType: rand(['IN_PERSON', 'VIRTUAL']),
    });
  }

  // 4 APPROVED upcoming
  for (let i = 0; i < 4; i++) {
    const parent = rand(parents.slice(0, 12));
    const learner = pickValidLearner(parent);
    if (!learner) continue;
    const proposed = new Date(Date.now() + randInt(3, 10) * 24 * 60 * 60 * 1000);
    rows.push({
      parentUserId: parent.id,
      teacherUserId: learner.classroom.classTeacherId,
      learnerId: learner.id,
      proposedDate: proposed,
      confirmedDate: proposed,
      topic: rand(topics),
      teacherNote: 'Confirmed. Please arrive 10 minutes early at the staff lounge.',
      status: 'APPROVED',
      location: 'Mahlasedi SSS — Block C, Staff Lounge',
      meetingType: 'IN_PERSON',
    });
  }

  // 3 COMPLETED past
  for (let i = 0; i < 3; i++) {
    const parent = rand(parents.slice(0, 12));
    const learner = pickValidLearner(parent);
    if (!learner) continue;
    const past = new Date(Date.now() - randInt(7, 60) * 24 * 60 * 60 * 1000);
    rows.push({
      parentUserId: parent.id,
      teacherUserId: learner.classroom.classTeacherId,
      learnerId: learner.id,
      proposedDate: past,
      confirmedDate: past,
      topic: rand(topics),
      status: 'COMPLETED',
      meetingType: 'IN_PERSON',
      location: 'Mahlasedi SSS',
    });
  }

  // 2 REJECTED
  for (let i = 0; i < 2; i++) {
    const parent = rand(parents.slice(0, 12));
    const learner = pickValidLearner(parent);
    if (!learner) continue;
    rows.push({
      parentUserId: parent.id,
      teacherUserId: learner.classroom.classTeacherId,
      learnerId: learner.id,
      proposedDate: new Date(Date.now() + randInt(1, 14) * 24 * 60 * 60 * 1000),
      topic: rand(topics),
      teacherNote: 'I have a parents\' evening that day. Please propose any other afternoon next week.',
      status: 'REJECTED',
      meetingType: 'IN_PERSON',
    });
  }

  await Meeting.bulkCreate(rows);
  console.log(`  ✓ ${rows.length} meetings`);
}

// ─── 8. Payments (mixed statuses) ────────────────────────────────
async function seedPayments() {
  console.log('Seeding payments...');
  const learners = await Learner.findAll();
  const rows = [];
  let refSeq = 1;

  for (const learner of learners) {
    const baseFee = learner.grade <= 9 ? 1800 : 2400;
    for (const term of [1, 2, 3]) {
      const r = Math.random();
      let status, paidAt = null, failureReason = null;
      if (term === 3) {
        if (r < 0.35) status = 'PAID';
        else if (r < 0.8) status = 'PENDING';
        else status = 'FAILED';
      } else {
        if (r < 0.78) status = 'PAID';
        else if (r < 0.92) status = 'PENDING';
        else status = 'FAILED';
      }
      if (status === 'PAID') paidAt = new Date(Date.now() - randInt(5, 200) * 24 * 60 * 60 * 1000);
      if (status === 'FAILED') failureReason = rand(['Insufficient funds', 'Card declined', 'Gateway timeout']);

      rows.push({
        reference: `PAY-${CURRENT_YEAR}-${String(refSeq++).padStart(8, '0').toUpperCase()}`,
        parentUserId: learner.parentUserId,
        learnerId: learner.id,
        type: 'SCHOOL_FEES',
        description: `School fees — Term ${term}, Grade ${learner.grade}`,
        amount: baseFee,
        status,
        paidAt,
        failureReason,
        gatewayName: 'MOCK_GATEWAY',
        gatewayRef: `MOCK-${refSeq.toString(16).padStart(8, '0').toUpperCase()}`,
      });
    }

    if (Math.random() < 0.55) {
      rows.push({
        reference: `PAY-${CURRENT_YEAR}-${String(refSeq++).padStart(8, '0').toUpperCase()}`,
        parentUserId: learner.parentUserId,
        learnerId: learner.id,
        type: rand(['UNIFORM', 'BOOKS']),
        description: rand(['Annual textbook deposit', 'Sport uniform set', 'Winter blazer']),
        amount: randFloat(450, 1500),
        status: rand(['PAID', 'PAID', 'PAID', 'PENDING']),
        paidAt: new Date(Date.now() - randInt(10, 180) * 24 * 60 * 60 * 1000),
        gatewayName: 'MOCK_GATEWAY',
      });
    }
  }
  await Payment.bulkCreate(rows);
  console.log(`  ✓ ${rows.length} payments`);
}

// ─── 9. Trips ────────────────────────────────────────────────────
async function seedTrips(teachers) {
  console.log('Seeding trips...');
  const learners = await Learner.findAll();

  const tripDefs = [
    {
      name: 'Cradle of Humankind & Maropeng Excursion',
      description: 'Full-day educational tour of the UNESCO World Heritage Site, including Sterkfontein Caves and the Maropeng Visitor Centre. Lunch included.',
      venue: 'Maropeng, Magaliesburg',
      tripDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
      departureTime: '06:30', returnTime: '18:00',
      cost: 380, capacity: 80,
      coordinatorTeacherId: teachers[4].id,
      targetGrades: [10, 11, 12],
      status: 'OPEN',
    },
    {
      name: 'Polokwane Game Reserve — Life Sciences Field Trip',
      description: 'Field study of indigenous flora and fauna; conservation workshop with park rangers.',
      venue: 'Polokwane Game Reserve',
      tripDate: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
      departureTime: '07:00', returnTime: '16:00',
      cost: 180, capacity: 60,
      coordinatorTeacherId: teachers[7].id,
      targetGrades: [10, 11, 12],
      status: 'OPEN',
    },
    {
      name: 'University of Limpopo Open Day',
      description: 'Career exposure and university application guidance for matrics. Bus and lunch provided.',
      venue: 'University of Limpopo, Mankweng',
      tripDate: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
      departureTime: '08:00', returnTime: '15:00',
      cost: 0, capacity: 40,
      coordinatorTeacherId: teachers[13].id,
      targetGrades: [12],
      status: 'COMPLETED',
    },
    {
      name: 'Modjadji Cycad Reserve — Geography Field Trip',
      description: 'On-site fieldwork for Grade 10–12 Geography learners; soil profiles and biome study.',
      venue: 'Modjadjiskloof, Limpopo',
      tripDate: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000),
      departureTime: '07:30', returnTime: '17:00',
      cost: 220, capacity: 35,
      coordinatorTeacherId: teachers[5].id,
      targetGrades: [10, 11, 12],
      status: 'COMPLETED',
    },
  ];

  for (const def of tripDefs) {
    const trip = await Trip.create(def);
    const eligibleLearners = learners.filter(l => def.targetGrades.includes(l.grade));
    const sample = eligibleLearners.sort(() => Math.random() - 0.5).slice(0, randInt(8, Math.min(20, eligibleLearners.length)));

    for (const l of sample) {
      const consented = trip.status === 'COMPLETED' ? true : Math.random() < 0.7;
      const tl = await TripLearner.create({
        tripId: trip.id,
        learnerId: l.id,
        consentSubmitted: consented,
        consentSubmittedAt: consented ? new Date(Date.now() - randInt(3, 30) * 24 * 60 * 60 * 1000) : null,
        attended: trip.status === 'COMPLETED' ? (Math.random() < 0.85 ? 'PRESENT' : 'ABSENT') : 'PENDING',
        attendanceMarkedByUserId: trip.status === 'COMPLETED' ? trip.coordinatorTeacherId : null,
        attendanceMarkedAt: trip.status === 'COMPLETED' ? new Date(trip.tripDate) : null,
      });

      if (consented && trip.cost > 0) {
        const status = trip.status === 'COMPLETED' ? 'PAID' : (Math.random() < 0.7 ? 'PAID' : 'PENDING');
        const payment = await Payment.create({
          reference: `PAY-${CURRENT_YEAR}-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
          parentUserId: l.parentUserId,
          learnerId: l.id,
          tripId: trip.id,
          type: 'TRIP',
          description: `Trip — ${trip.name}`,
          amount: trip.cost,
          status,
          paidAt: status === 'PAID' ? new Date(Date.now() - randInt(2, 30) * 24 * 60 * 60 * 1000) : null,
          gatewayName: 'MOCK_GATEWAY',
        });
        tl.paymentId = payment.id;
        await tl.save();
      }
    }
  }
  console.log(`  ✓ ${tripDefs.length} trips with assignments + payments`);
}

// ─── 10. Notifications ──────────────────────────────────────────
async function seedNotifications() {
  console.log('Seeding sample notifications...');
  const parents = await User.findAll({ where: { role: 'parent' }, limit: 6 });
  const teachers = await User.findAll({ where: { role: 'teacher' }, limit: 4 });

  const notifs = [];
  for (const p of parents) {
    notifs.push(
      { recipientUserId: p.id, type: 'WELCOME', title: 'Welcome to Lesedi', body: 'Your account is ready. Explore your dashboard for application status, payments, and progress.', isRead: false },
      { recipientUserId: p.id, type: 'TERM2_REPORT', title: 'Term 2 reports available', body: 'Term 2 marks for your child are now visible.', isRead: Math.random() < 0.5 },
    );
  }
  for (const t of teachers) {
    notifs.push(
      { recipientUserId: t.id, type: 'STAFF_BRIEFING', title: 'Staff briefing on Friday', body: 'Brief 14:30 in the main hall. Term 3 readiness review.', isRead: false },
    );
  }
  await Notification.bulkCreate(notifs);
  console.log(`  ✓ ${notifs.length} notifications`);
}

// ─── Main ────────────────────────────────────────────────────────
async function main() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });

    await wipeAll();
    await seedSubjects();
    const subjects = await Subject.findAll();
    const subjectsByName = new Map(subjects.map(s => [s.name, s]));

    const { admins, teachers } = await seedStaff();
    const classrooms = await seedClassrooms(teachers);
    await seedTeacherSubjects(teachers, subjectsByName, classrooms);
    const { parents } = await seedParentsLearnersApplications(classrooms, subjectsByName, teachers);
    await seedAcademicProgress(teachers, subjectsByName);
    await seedMeetings(parents, teachers);
    await seedPayments();
    await seedTrips(teachers);
    await seedNotifications();

    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(' Lesedi seed complete.');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log(' Demo accounts (password for all: Password@123)');
    console.log('   Admin:        admin@mahlasedi.school.za');
    console.log('   Principal:    principal@mahlasedi.school.za   (isPrincipal=true)');
    console.log('   Teacher:      tmahlangu@mahlasedi.school.za');
    console.log('   Teacher:      skhoza@mahlasedi.school.za');
    console.log('   Parent:       parent@demo.za                 (has 2 children)');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

main();
