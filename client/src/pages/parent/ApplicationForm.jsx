import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, Check, FileText, IdCard, FileCheck, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { FileUpload } from '@/components/ui/FileUpload';
import { WizardSteps } from '@/components/ui/Wizard';
import { useAuth } from '@/contexts/AuthContext';
import { validateSAID } from '@/lib/saIdValidator';
import api from '@/lib/api';
import { formatDate } from '@/lib/utils';

const STEPS = [
  { label: 'Parent' },
  { label: 'Learner' },
  { label: 'Documents' },
  { label: 'Review' },
];

const PREVIOUS_SCHOOLS_HINT = ['Mokopane Primary', 'Lebowakgomo Combined', 'Polokwane Primary', 'Other'];

export default function ApplicationForm() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [error, setError] = useState(null);

  // Curriculum reference
  const { data: curriculum } = useQuery({
    queryKey: ['curriculum'],
    queryFn: () => api.get('/reference/curriculum').then(r => r.data.data),
    staleTime: Infinity,
  });

  const [form, setForm] = useState({
    learnerSaId: '',
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: '',
    gradeApplyingFor: '',
    mathsOption: '',
    electives: [],
    careerStream: '',
    previousSchool: '',
    previousGrade: '',
    birthCertificate: null,
    previousReport: null,
    proofOfResidence: null,
  });

  const setF = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const isFET = parseInt(form.gradeApplyingFor, 10) >= 10;

  // SA ID auto-detect
  const onIdChange = (value) => {
    const cleaned = value.replace(/\D/g, '').slice(0, 13);
    setF('learnerSaId', cleaned);
    if (cleaned.length === 13) {
      const r = validateSAID(cleaned);
      if (r.valid) {
        setF('dateOfBirth', r.dateOfBirth);
        setF('gender', r.gender);
        setError(null);
      } else {
        setError(`SA ID — ${r.reason}`);
      }
    }
  };

  const toggleElective = (subject) => {
    setForm((f) => {
      const has = f.electives.includes(subject);
      if (has) return { ...f, electives: f.electives.filter(s => s !== subject) };
      if (f.electives.length >= 3) return f;
      return { ...f, electives: [...f.electives, subject] };
    });
  };

  const submit = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append('learnerSaId', form.learnerSaId);
      fd.append('firstName', form.firstName);
      fd.append('lastName', form.lastName);
      fd.append('dateOfBirth', form.dateOfBirth);
      fd.append('gender', form.gender);
      fd.append('gradeApplyingFor', form.gradeApplyingFor);
      if (isFET) {
        fd.append('mathsOption', form.mathsOption);
        form.electives.forEach((e) => fd.append('electives[]', e));
        if (form.careerStream) fd.append('careerStream', form.careerStream);
      }
      if (form.previousSchool) fd.append('previousSchool', form.previousSchool);
      if (form.previousGrade) fd.append('previousGrade', form.previousGrade);
      if (form.birthCertificate)  fd.append('birthCertificate',  form.birthCertificate);
      if (form.previousReport)    fd.append('previousReport',    form.previousReport);
      if (form.proofOfResidence)  fd.append('proofOfResidence',  form.proofOfResidence);
      const r = await api.post('/applications', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      return r.data.data;
    },
    onSuccess: () => {
      toast.success('Application submitted. We\'ll email you when it\'s reviewed.');
      navigate('/parent/applications');
    },
    onError: (err) => {
      const msg = err?.response?.data?.message || 'Could not submit application.';
      setError(msg);
      toast.error(msg);
    },
  });

  // Step validators
  const canNext = () => {
    setError(null);
    if (step === 0) return true;
    if (step === 1) {
      if (!form.learnerSaId || form.learnerSaId.length !== 13) { setError('Please enter the learner\'s 13-digit SA ID.'); return false; }
      const r = validateSAID(form.learnerSaId);
      if (!r.valid) { setError(`SA ID — ${r.reason}`); return false; }
      if (!form.firstName || !form.lastName) { setError('Please enter the learner\'s full name.'); return false; }
      if (!form.gradeApplyingFor) { setError('Select the grade you\'re applying for.'); return false; }
      if (isFET) {
        if (!form.mathsOption) { setError('Choose Mathematics or Mathematical Literacy.'); return false; }
        if (form.electives.length !== 3) { setError('Choose exactly 3 elective subjects.'); return false; }
        if (form.electives.includes('Physical Sciences') && form.mathsOption !== 'Mathematics') {
          setError('Physical Sciences requires Mathematics core, not Mathematical Literacy.'); return false;
        }
      }
      return true;
    }
    if (step === 2) {
      if (!form.birthCertificate) { setError('Please upload the learner\'s birth certificate.'); return false; }
      if (!form.previousReport)   { setError('Please upload the most recent school report.'); return false; }
      if (!form.proofOfResidence) { setError('Please upload proof of residence.'); return false; }
      return true;
    }
    return true;
  };

  const onNext = () => canNext() && setStep((s) => Math.min(STEPS.length - 1, s + 1));
  const onBack = () => setStep((s) => Math.max(0, s - 1));

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <Link to="/parent" className="inline-flex items-center gap-1.5 text-sm text-ink-500 hover:text-ink-900 dark:hover:text-parchment-50">
        <ArrowLeft size={14} /> Back to dashboard
      </Link>
      <div>
        <p className="eyebrow mb-2">New application</p>
        <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">
          Enrol your child at Mahlasedi.
        </h1>
        <p className="text-ink-500 dark:text-ink-300 mt-2 text-pretty">
          The whole process takes about 5 minutes. We'll email you the moment your application is reviewed.
        </p>
      </div>

      <Card>
        <WizardSteps steps={STEPS} current={step} />

        {error && (
          <div className="mb-5 px-4 py-3 rounded-lg bg-danger-50 dark:bg-danger-500/10 border border-danger-100 dark:border-danger-500/30 text-sm text-danger-700 dark:text-danger-100 flex items-start gap-2">
            <AlertTriangle size={16} className="shrink-0 mt-0.5" /> <span>{error}</span>
          </div>
        )}

        {/* STEP 0 — Parent */}
        {step === 0 && (
          <div className="space-y-5 animate-fade-in">
            <div>
              <p className="eyebrow mb-3">Applying as</p>
              <Card padded={true} className="bg-parchment-50 dark:bg-ink-700/50 border-ink-100 dark:border-ink-700">
                <p className="font-medium text-ink-900 dark:text-parchment-50">{user?.firstName} {user?.lastName}</p>
                <p className="text-sm text-ink-500 dark:text-ink-300 break-all">{user?.email}</p>
                {user?.phone && <p className="text-sm text-ink-500 dark:text-ink-300 tabular">{user.phone}</p>}
              </Card>
            </div>
            <p className="text-sm text-ink-500 dark:text-ink-300 text-pretty">
              You'll be the registered parent or guardian. If you'd like to update your contact details, you can do so in your profile after submitting.
            </p>
          </div>
        )}

        {/* STEP 1 — Learner */}
        {step === 1 && (
          <div className="space-y-5 animate-fade-in">
            <Input
              label="Learner's South African ID"
              hint="13 digits — we'll auto-fill date of birth and gender"
              required
              leftIcon={<IdCard size={16} />}
              value={form.learnerSaId}
              onChange={(e) => onIdChange(e.target.value)}
              placeholder="0000000000000"
              inputMode="numeric"
              maxLength={13}
              className="font-mono tabular"
            />
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="First name" required value={form.firstName} onChange={(e) => setF('firstName', e.target.value)} />
              <Input label="Last name" required value={form.lastName} onChange={(e) => setF('lastName', e.target.value)} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Date of birth" type="date" required value={form.dateOfBirth} onChange={(e) => setF('dateOfBirth', e.target.value)} disabled={!!form.dateOfBirth && form.learnerSaId.length === 13} />
              <Select label="Gender" required value={form.gender} onChange={(e) => setF('gender', e.target.value)} disabled={!!form.gender && form.learnerSaId.length === 13}>
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
              </Select>
            </div>

            <Select label="Grade applying for" required value={form.gradeApplyingFor} onChange={(e) => setF('gradeApplyingFor', e.target.value)}>
              <option value="">Select a grade</option>
              {[8,9,10,11,12].map(g => <option key={g} value={g}>Grade {g}</option>)}
            </Select>

            {isFET && curriculum && (
              <div className="space-y-5 pt-3 border-t border-ink-100 dark:border-ink-700">
                <p className="eyebrow">FET subject choices</p>
                <Select label="Mathematics option" required value={form.mathsOption} onChange={(e) => setF('mathsOption', e.target.value)}>
                  <option value="">Choose Mathematics or Mathematical Literacy</option>
                  {(curriculum.fetMaths || []).map(m => <option key={m} value={m}>{m}</option>)}
                </Select>

                <div>
                  <label className="label">Three (3) electives <span className="text-ink-400 font-normal">— {form.electives.length}/3 selected</span></label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {(curriculum.fetElectives || []).map((s) => {
                      const selected = form.electives.includes(s);
                      const disabled = !selected && form.electives.length >= 3;
                      const physRequiresMaths = s === 'Physical Sciences' && form.mathsOption === 'Mathematical Literacy';
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => toggleElective(s)}
                          disabled={disabled || physRequiresMaths}
                          className={`text-left px-3 py-3 rounded-lg border text-xs font-medium transition-all
                            ${selected
                              ? 'bg-ink-900 text-gold-300 border-ink-900 dark:bg-gold-400 dark:text-ink-900 dark:border-gold-400'
                              : 'bg-white dark:bg-ink-900 border-ink-200 dark:border-ink-700 text-ink-700 dark:text-parchment-200 hover:border-gold-400'}
                            disabled:opacity-40 disabled:cursor-not-allowed
                          `}
                        >
                          {s}
                          {physRequiresMaths && <p className="text-[10px] mt-1 text-danger-600">Needs Maths core</p>}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <Select label="Career stream (optional)" value={form.careerStream} onChange={(e) => setF('careerStream', e.target.value)}>
                  <option value="">Not sure yet</option>
                  {(curriculum.careerStreams || []).map(c => <option key={c} value={c}>{c}</option>)}
                </Select>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-ink-100 dark:border-ink-700">
              <Input label="Previous school (optional)" list="prev-schools" value={form.previousSchool} onChange={(e) => setF('previousSchool', e.target.value)} />
              <datalist id="prev-schools">
                {PREVIOUS_SCHOOLS_HINT.map(s => <option key={s} value={s} />)}
              </datalist>
              <Input label="Previous grade (optional)" placeholder="e.g. Grade 9" value={form.previousGrade} onChange={(e) => setF('previousGrade', e.target.value)} />
            </div>
          </div>
        )}

        {/* STEP 2 — Documents */}
        {step === 2 && (
          <div className="space-y-5 animate-fade-in">
            <div className="px-4 py-3 rounded-lg bg-gold-50 dark:bg-gold-400/10 border border-gold-100 dark:border-gold-400/30 text-sm text-ink-700 dark:text-parchment-100">
              All documents are required. Use clear, well-lit photos or scans. PDF, PNG, or JPG — max 5MB each.
            </div>
            <FileUpload label="Learner's birth certificate" required value={form.birthCertificate} onChange={(f) => setF('birthCertificate', f)} />
            <FileUpload label="Most recent school report" required value={form.previousReport} onChange={(f) => setF('previousReport', f)} />
            <FileUpload label="Proof of residence (parent/guardian)" hint="Utility bill, lease, or affidavit" required value={form.proofOfResidence} onChange={(f) => setF('proofOfResidence', f)} />
          </div>
        )}

        {/* STEP 3 — Review */}
        {step === 3 && (
          <div className="space-y-5 animate-fade-in">
            <p className="text-sm text-ink-500 dark:text-ink-300">Please review the details below before submitting.</p>
            <ReviewBlock title="Learner">
              <Row label="Name" value={`${form.firstName} ${form.lastName}`} />
              <Row label="ID number" value={form.learnerSaId} mono />
              <Row label="Date of birth" value={formatDate(form.dateOfBirth)} />
              <Row label="Gender" value={form.gender} />
              <Row label="Grade" value={`Grade ${form.gradeApplyingFor}`} />
              {form.previousSchool && <Row label="Previous school" value={`${form.previousSchool} (${form.previousGrade || '—'})`} />}
            </ReviewBlock>
            {isFET && (
              <ReviewBlock title="Subjects">
                <Row label="Maths option" value={form.mathsOption} />
                <Row label="Electives" value={form.electives.join(' · ')} />
                {form.careerStream && <Row label="Career stream" value={form.careerStream} />}
              </ReviewBlock>
            )}
            <ReviewBlock title="Documents">
              <Row label="Birth certificate" value={form.birthCertificate?.name || '—'} icon={<FileCheck size={14} />} />
              <Row label="Previous report"   value={form.previousReport?.name   || '—'} icon={<FileCheck size={14} />} />
              <Row label="Proof of residence" value={form.proofOfResidence?.name || '—'} icon={<FileCheck size={14} />} />
            </ReviewBlock>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 pt-6 border-t border-ink-100 dark:border-ink-700 flex justify-between">
          <Button variant="ghost" onClick={onBack} leftIcon={<ArrowLeft size={16} />} disabled={step === 0}>Back</Button>
          {step < STEPS.length - 1 ? (
            <Button variant="primary" onClick={onNext} rightIcon={<ArrowRight size={16} />}>Continue</Button>
          ) : (
            <Button variant="gold" loading={submit.isPending} onClick={() => submit.mutate()} rightIcon={<Check size={16} />}>
              Submit application
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

function ReviewBlock({ title, children }) {
  return (
    <div className="card-flush p-5">
      <p className="eyebrow mb-3">{title}</p>
      <dl className="space-y-2">{children}</dl>
    </div>
  );
}

function Row({ label, value, mono, icon }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <dt className="text-ink-500 dark:text-ink-300">{label}</dt>
      <dd className={`text-ink-900 dark:text-parchment-50 font-medium text-right ${mono ? 'font-mono tabular' : ''}`}>
        {icon ? <span className="inline-flex items-center gap-1.5">{icon}{value}</span> : value}
      </dd>
    </div>
  );
}
