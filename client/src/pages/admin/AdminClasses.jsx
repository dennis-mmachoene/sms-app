import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Building2, Users as UsersIcon, Trash2, X, Crown, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Card, EmptyState, Skeleton, Badge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input, Select } from '@/components/ui/Input';
import { Avatar } from '@/components/ui/DataTable';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/lib/api';
import { cn } from '@/lib/utils';

// Mirror server/src/config/curriculum.js — kept inline so the form works
// without an extra round trip to fetch streams.
const FET_STREAMS = [
    { code: 'A', label: 'Sciences', maths: 'Mathematics', electives: ['Physical Sciences', 'Life Sciences', 'Geography'] },
    { code: 'B', label: 'Commerce', maths: 'Mathematics', electives: ['Accounting', 'Business Studies', 'Geography'] },
    { code: 'C', label: 'Humanities', maths: 'Mathematical Literacy', electives: ['History', 'Geography', 'Tourism'] },
    { code: 'D', label: 'General', maths: 'Mathematical Literacy', electives: ['Business Studies', 'Tourism', 'Consumer Studies'] },
];

export default function AdminClasses() {
    const { user } = useAuth();
    const [openId, setOpenId] = useState(null);
    const [creating, setCreating] = useState(false);
    const queryClient = useQueryClient();

    const { data: classrooms = [], isLoading } = useQuery({
        queryKey: ['admin-classrooms'],
        queryFn: () => api.get('/classrooms').then(r => r.data.data || []),
    });

    // Group by grade for the page outline
    const grouped = useMemo(() => {
        const map = new Map();
        for (const c of classrooms) {
            if (!map.has(c.grade)) map.set(c.grade, []);
            map.get(c.grade).push(c);
        }
        return [...map.entries()].sort((a, b) => a[0] - b[0]);
    }, [classrooms]);

    return (
        <div className="space-y-6">
            <div className="flex items-end justify-between gap-4 flex-wrap">
                <div>
                    <p className="eyebrow mb-2">Classrooms</p>
                    <h1 className="font-display text-3xl text-ink-900 dark:text-parchment-50">Class management</h1>
                    <p className="text-sm text-ink-500 dark:text-ink-300 mt-1 text-pretty">
                        One classroom per grade per stream. FET (Grade 10–12) classes are stream-pure — only learners with matching subject combinations can be enrolled.
                    </p>
                </div>
                <Button variant="gold" leftIcon={<Plus size={16} />} onClick={() => setCreating(true)}>Add classroom</Button>
            </div>

            {!user?.isPrincipal && (
                <div className="px-4 py-3 rounded-md bg-parchment-100 dark:bg-ink-700 text-xs text-ink-600 dark:text-parchment-200 inline-flex items-center gap-2">
                    <Crown size={14} className="text-gold-500" />
                    You can add and edit classrooms. Only the principal can mark a classroom as <strong>overflow</strong> (an extra class beyond the planned layout).
                </div>
            )}

            {isLoading ? (
                <Skeleton className="h-64" />
            ) : grouped.length === 0 ? (
                <Card><EmptyState icon={<Building2 size={20} />} title="No classrooms yet" description="Add the first classroom to start enrolling learners." /></Card>
            ) : (
                <div className="space-y-6">
                    {grouped.map(([grade, items]) => (
                        <section key={grade} className="space-y-3">
                            <h2 className="font-display text-xl text-ink-900 dark:text-parchment-50">Grade {grade}</h2>
                            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                {items.map((c) => (
                                    <button
                                        key={c.id}
                                        onClick={() => setOpenId(c.id)}
                                        className="card p-5 text-left hover:shadow-card-hover transition-all hover:-translate-y-0.5"
                                    >
                                        <div className="flex items-start justify-between mb-3">
                                            <div>
                                                <p className="font-display text-2xl text-ink-900 dark:text-parchment-50 leading-none">{c.name}</p>
                                                <p className="text-xs text-ink-400 mt-1">Year {c.academicYear}</p>
                                            </div>
                                            <div className="flex flex-col items-end gap-1">
                                                {c.stream && <Badge variant="gold">{c.stream.label}</Badge>}
                                                {c.isOverflow && <Badge variant="warning">Overflow</Badge>}
                                            </div>
                                        </div>
                                        <div className="space-y-1.5">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="text-ink-500 dark:text-ink-300 inline-flex items-center gap-1">
                                                    <UsersIcon size={12} /> Enrolled
                                                </span>
                                                <span className={cn(
                                                    'font-mono tabular',
                                                    c.enrolled >= c.capacity
                                                        ? 'text-danger-600 dark:text-danger-100'
                                                        : c.enrolled / c.capacity > 0.85
                                                            ? 'text-gold-500'
                                                            : 'text-ink-700 dark:text-parchment-200'
                                                )}>
                                                    {c.enrolled}/{c.capacity}
                                                </span>
                                            </div>
                                            <div className="h-1.5 rounded-full bg-parchment-200 dark:bg-ink-700 overflow-hidden">
                                                <div
                                                    className={cn(
                                                        'h-full transition-all',
                                                        c.enrolled >= c.capacity
                                                            ? 'bg-danger-500'
                                                            : c.enrolled / c.capacity > 0.85
                                                                ? 'bg-gold-400'
                                                                : 'bg-success-500'
                                                    )}
                                                    style={{ width: `${Math.min(100, (c.enrolled / c.capacity) * 100)}%` }}
                                                />
                                            </div>
                                            <p className="text-xs text-ink-500 dark:text-ink-300 mt-2">
                                                Class teacher:{' '}
                                                <span className="text-ink-700 dark:text-parchment-200">
                                                    {c.classTeacher ? `${c.classTeacher.firstName} ${c.classTeacher.lastName}` : '— not assigned —'}
                                                </span>
                                            </p>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </section>
                    ))}
                </div>
            )}

            <ClassroomDetailModal
                id={openId}
                onClose={() => setOpenId(null)}
                onChanged={() => queryClient.invalidateQueries({ queryKey: ['admin-classrooms'] })}
            />
            <CreateClassroomModal
                open={creating}
                canMarkOverflow={!!user?.isPrincipal}
                onClose={() => setCreating(false)}
                onCreated={() => { setCreating(false); queryClient.invalidateQueries({ queryKey: ['admin-classrooms'] }); }}
            />
        </div>
    );
}

// ─── Detail / edit modal ───────────────────────────────────────────────────

function ClassroomDetailModal({ id, onClose, onChanged }) {
    const queryClient = useQueryClient();
    const [editing, setEditing] = useState(false);

    const { data: classroom, isLoading } = useQuery({
        queryKey: ['admin-classroom', id],
        queryFn: () => api.get(`/classrooms/${id}`).then(r => r.data.data),
        enabled: !!id,
    });
    const { data: teachers = [] } = useQuery({
        queryKey: ['ref-teachers'],
        queryFn: () => api.get('/users/teachers').then(r => r.data.data || []),
        enabled: !!id,
    });
    const { data: subjects = [] } = useQuery({
        queryKey: ['ref-subjects'],
        queryFn: () => api.get('/reference/subjects').then(r => r.data.data || []),
        enabled: !!id,
    });

    const update = useMutation({
        mutationFn: (body) => api.patch(`/classrooms/${id}`, body),
        onSuccess: () => {
            toast.success('Classroom updated.');
            setEditing(false);
            queryClient.invalidateQueries({ queryKey: ['admin-classroom', id] });
            onChanged?.();
        },
        onError: (err) => toast.error(err?.response?.data?.message || 'Could not update classroom.'),
    });

    const remove = useMutation({
        mutationFn: () => api.delete(`/classrooms/${id}`),
        onSuccess: () => { toast.success('Classroom removed.'); onClose(); onChanged?.(); },
        onError: (err) => toast.error(err?.response?.data?.message || 'Could not delete classroom.'),
    });

    const addAssignment = useMutation({
        mutationFn: ({ teacherId, subjectId }) => api.post(`/classrooms/${id}/teacher-assignments`, { teacherId, subjectId }),
        onSuccess: () => {
            toast.success('Teacher assigned.');
            queryClient.invalidateQueries({ queryKey: ['admin-classroom', id] });
        },
        onError: (err) => toast.error(err?.response?.data?.message || 'Could not assign teacher.'),
    });

    const removeAssignment = useMutation({
        mutationFn: (assignmentId) => api.delete(`/classrooms/${id}/teacher-assignments/${assignmentId}`),
        onSuccess: () => {
            toast.success('Assignment removed.');
            queryClient.invalidateQueries({ queryKey: ['admin-classroom', id] });
        },
        onError: (err) => toast.error(err?.response?.data?.message || 'Could not remove assignment.'),
    });

    // Filter subjects to those phase-valid for this grade
    const validSubjects = useMemo(() => {
        if (!classroom) return subjects;
        return subjects.filter(s => (classroom.grade <= 9 ? s.phase === 'SENIOR' : s.phase === 'FET'));
    }, [subjects, classroom]);

    return (
        <Modal
            open={!!id}
            onClose={() => { onClose(); setEditing(false); }}
            title={classroom ? `${classroom.name} · Grade ${classroom.grade}` : 'Classroom'}
            subtitle={classroom?.stream ? `${classroom.stream.label} stream · ${classroom.streamSignature}` : 'Senior phase'}
            size="lg"
        >
            {isLoading || !classroom ? (
                <Skeleton className="h-72" />
            ) : (
                <div className="space-y-6">
                    {/* Editable details */}
                    <section>
                        <div className="flex items-center justify-between mb-3">
                            <p className="eyebrow">Details</p>
                            {!editing ? (
                                <Button variant="ghost" size="sm" onClick={() => setEditing(true)}>Edit</Button>
                            ) : null}
                        </div>

                        {!editing ? (
                            <dl className="grid grid-cols-2 gap-y-2 text-sm">
                                <Field label="Capacity" value={`${classroom.enrolled || 0}/${classroom.capacity}`} mono />
                                <Field label="Class teacher" value={classroom.classTeacher ? `${classroom.classTeacher.firstName} ${classroom.classTeacher.lastName}` : '—'} />
                                <Field label="Year" value={classroom.academicYear} />
                                <Field label="Overflow" value={classroom.isOverflow ? 'Yes' : 'No'} />
                            </dl>
                        ) : (
                            <EditForm
                                classroom={classroom}
                                teachers={teachers}
                                onCancel={() => setEditing(false)}
                                onSubmit={(body) => update.mutate(body)}
                                pending={update.isPending}
                            />
                        )}
                    </section>

                    {/* Teacher-subject assignments */}
                    <section>
                        <p className="eyebrow mb-3">Teacher–subject assignments</p>
                        {classroom.teacherAssignments?.length === 0 ? (
                            <p className="text-sm text-ink-500 dark:text-ink-300">No subject teachers assigned yet.</p>
                        ) : (
                            <ul className="divide-y divide-ink-100 dark:divide-ink-700 border border-ink-100 dark:border-ink-700 rounded-md">
                                {classroom.teacherAssignments.map((a) => (
                                    <li key={a.id} className="px-3 py-2.5 flex items-center gap-3 text-sm">
                                        <span className="text-ink-900 dark:text-parchment-50 flex-1 min-w-0 truncate">{a.Subject?.name}</span>
                                        <span className="text-ink-500 dark:text-ink-300">{a.teacher?.firstName} {a.teacher?.lastName}</span>
                                        <button
                                            onClick={() => {
                                                if (confirm('Remove this teacher from this subject?')) removeAssignment.mutate(a.id);
                                            }}
                                            className="text-ink-400 hover:text-danger-500 transition-colors"
                                            aria-label="Remove"
                                        >
                                            <X size={14} />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}

                        <AddAssignmentForm
                            teachers={teachers}
                            subjects={validSubjects}
                            onAdd={(payload) => addAssignment.mutate(payload)}
                            pending={addAssignment.isPending}
                        />
                    </section>

                    {/* Enrolled learners (read-only) */}
                    <section>
                        <p className="eyebrow mb-3">Enrolled learners ({classroom.learners?.length || 0})</p>
                        {classroom.learners?.length === 0 ? (
                            <p className="text-sm text-ink-500 dark:text-ink-300">No learners assigned.</p>
                        ) : (
                            <ul className="grid sm:grid-cols-2 gap-2">
                                {classroom.learners.map((l) => (
                                    <li key={l.id} className="px-3 py-2 rounded-md bg-parchment-100 dark:bg-ink-700 text-sm flex items-center gap-2">
                                        <Avatar name={`${l.firstName} ${l.lastName}`} size="sm" />
                                        <span className="flex-1 min-w-0 text-ink-900 dark:text-parchment-50 truncate">{l.firstName} {l.lastName}</span>
                                        <span className="text-xs text-ink-500 font-mono tabular shrink-0">{l.learnerCode}</span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    {/* Danger zone */}
                    <section className="pt-4 border-t border-ink-100 dark:border-ink-700">
                        <Button
                            variant="danger"
                            size="sm"
                            leftIcon={<Trash2 size={14} />}
                            loading={remove.isPending}
                            onClick={() => {
                                if (confirm(`Delete classroom ${classroom.name}? This cannot be undone.`)) {
                                    remove.mutate();
                                }
                            }}
                        >
                            Delete classroom
                        </Button>
                        <p className="text-xs text-ink-400 mt-1">
                            Only allowed when no active learners are assigned.
                        </p>
                    </section>
                </div>
            )}
        </Modal>
    );
}

function EditForm({ classroom, teachers, onCancel, onSubmit, pending }) {
    const [name, setName] = useState(classroom.name);
    const [capacity, setCapacity] = useState(String(classroom.capacity));
    const [classTeacherId, setClassTeacherId] = useState(classroom.classTeacherId || '');

    return (
        <div className="space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
                <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
                <Input label="Capacity" type="number" min="1" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
            </div>
            <Select label="Class teacher" value={classTeacherId} onChange={(e) => setClassTeacherId(e.target.value)}>
                <option value="">— None —</option>
                {teachers.map(t => <option key={t.id} value={t.id}>{t.firstName} {t.lastName}{t.staffNumber ? ` · ${t.staffNumber}` : ''}</option>)}
            </Select>
            <div className="flex justify-end gap-2 pt-1">
                <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
                <Button
                    variant="gold" size="sm" loading={pending}
                    onClick={() => onSubmit({
                        name,
                        capacity: Number(capacity),
                        classTeacherId: classTeacherId || null,
                    })}
                >
                    Save
                </Button>
            </div>
        </div>
    );
}

function AddAssignmentForm({ teachers, subjects, onAdd, pending }) {
    const [teacherId, setTeacherId] = useState('');
    const [subjectId, setSubjectId] = useState('');

    return (
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
            <Select label="Subject" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                <option value="">— Select subject —</option>
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
            <Select label="Teacher" value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
                <option value="">— Select teacher —</option>
                {teachers.map(t => <option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>)}
            </Select>
            <Button
                variant="outline" size="sm" leftIcon={<Plus size={14} />} loading={pending}
                onClick={() => {
                    if (!teacherId || !subjectId) return toast.error('Select a subject and teacher first.');
                    onAdd({ teacherId, subjectId });
                    setTeacherId(''); setSubjectId('');
                }}
            >
                Add
            </Button>
        </div>
    );
}

// ─── Add classroom modal ───────────────────────────────────────────────────

function CreateClassroomModal({ open, canMarkOverflow, onClose, onCreated }) {
    const [grade, setGrade] = useState('8');
    const [name, setName] = useState('');
    const [capacity, setCapacity] = useState('40');
    const [classTeacherId, setClassTeacherId] = useState('');
    const [streamCode, setStreamCode] = useState('A');
    const [isOverflow, setIsOverflow] = useState(false);

    const { data: teachers = [] } = useQuery({
        queryKey: ['ref-teachers'],
        queryFn: () => api.get('/users/teachers').then(r => r.data.data || []),
        enabled: open,
    });

    const create = useMutation({
        mutationFn: () => {
            const body = {
                name: name.trim(),
                grade: Number(grade),
                capacity: Number(capacity),
                classTeacherId: classTeacherId || null,
                isOverflow,
            };
            if (Number(grade) >= 10) body.streamCode = streamCode;
            return api.post('/classrooms', body);
        },
        onSuccess: () => {
            toast.success('Classroom created.');
            // Reset form
            setName(''); setCapacity('40'); setClassTeacherId(''); setIsOverflow(false);
            onCreated?.();
        },
        onError: (err) => toast.error(err?.response?.data?.message || 'Could not create classroom.'),
    });

    const isFET = Number(grade) >= 10;
    const selectedStream = isFET ? FET_STREAMS.find(s => s.code === streamCode) : null;

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Add a classroom"
            subtitle="Choose a grade. For Grade 10–12 the classroom is locked to one of the four streams."
            footer={<>
                <Button variant="ghost" onClick={onClose}>Cancel</Button>
                <Button variant="gold" loading={create.isPending} onClick={() => {
                    if (!name.trim()) return toast.error('Give the classroom a name (e.g. "10A").');
                    create.mutate();
                }}>Create classroom</Button>
            </>}
        >
            <div className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                    <Select label="Grade" value={grade} onChange={(e) => setGrade(e.target.value)}>
                        {[8, 9, 10, 11, 12].map(g => <option key={g} value={g}>Grade {g}</option>)}
                    </Select>
                    <Input label="Name / code" value={name} onChange={(e) => setName(e.target.value)} placeholder={isFET ? `${grade}${streamCode}` : `${grade}A`} />
                </div>

                {isFET && (
                    <Select label="Stream" value={streamCode} onChange={(e) => setStreamCode(e.target.value)}>
                        {FET_STREAMS.map(s => (
                            <option key={s.code} value={s.code}>
                                {s.code} — {s.label} ({s.maths}, {s.electives.join(', ')})
                            </option>
                        ))}
                    </Select>
                )}

                {selectedStream && (
                    <div className="px-4 py-3 rounded-md bg-parchment-100 dark:bg-ink-700 text-xs text-ink-700 dark:text-parchment-200 text-pretty">
                        <p className="font-medium text-ink-900 dark:text-parchment-50 mb-1">{selectedStream.label} composition</p>
                        Maths: <strong>{selectedStream.maths}</strong>. Electives: {selectedStream.electives.join(', ')}, plus Life Orientation, Sepedi HL, EFAL.
                    </div>
                )}

                <div className="grid sm:grid-cols-2 gap-3">
                    <Input label="Capacity" type="number" min="1" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
                    <Select label="Class teacher (optional)" value={classTeacherId} onChange={(e) => setClassTeacherId(e.target.value)}>
                        <option value="">— None —</option>
                        {teachers.map(t => <option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>)}
                    </Select>
                </div>

                <label className={cn(
                    'flex items-start gap-3 p-3 rounded-md border cursor-pointer transition-colors',
                    isOverflow ? 'border-gold-400 bg-gold-50 dark:bg-gold-400/10' : 'border-ink-100 dark:border-ink-700',
                    !canMarkOverflow && 'opacity-60 cursor-not-allowed'
                )}>
                    <input
                        type="checkbox"
                        checked={isOverflow}
                        disabled={!canMarkOverflow}
                        onChange={(e) => setIsOverflow(e.target.checked)}
                        className="mt-0.5"
                    />
                    <div className="text-sm">
                        <p className="font-medium text-ink-900 dark:text-parchment-50 inline-flex items-center gap-1.5">
                            Overflow classroom <Crown size={12} className="text-gold-500" />
                        </p>
                        <p className="text-xs text-ink-500 dark:text-ink-300 mt-0.5 text-pretty">
                            {canMarkOverflow
                                ? 'Tick this when adding an extra classroom because an existing class is full. Recorded against your principal authorisation.'
                                : 'Only the principal can mark a classroom as overflow.'}
                        </p>
                    </div>
                </label>

                {!canMarkOverflow && isOverflow && (
                    <div className="px-3 py-2 rounded-md bg-warning-50 dark:bg-warning-500/10 text-xs text-warning-900 dark:text-warning-100 inline-flex items-center gap-2">
                        <AlertCircle size={12} /> The principal must perform this action.
                    </div>
                )}
            </div>
        </Modal>
    );
}

function Field({ label, value, mono }) {
    return (
        <>
            <dt className="text-xs text-ink-400 uppercase tracking-eyebrow">{label}</dt>
            <dd className={`text-sm text-ink-900 dark:text-parchment-50 ${mono ? 'font-mono tabular' : ''}`}>{value}</dd>
        </>
    );
}
