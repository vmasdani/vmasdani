import { dayNumber, fromDayNumber } from '#lib/portfolio/charts.ts';
import { mulberry32, pick, randomInt } from '#lib/portfolio/random.ts';

/**
 * EPC (engineering, procurement, construction) job control for a panel
 * maker: a job flows through department templates, each a list of weighted
 * steps. Planning schedules the steps on work days (Mon-Sat) with
 * department dependencies; progress, stage and lateness are derived from the
 * completed steps. All data is invented: no real job, customer or person.
 */

export interface OrgDepartment {
    id: string;
    name: string;
    code: string;
}

export interface StepTemplate {
    name: string;
    /** Work days for one batch of up to 4 panels. */
    days: number;
    /** Weight in the department's progress. */
    weight: number;
    /** Duration grows with the number of panels. */
    perPanel?: boolean;
}

export interface DeptTemplate {
    id: string;
    name: string;
    /** Org department whose people own the steps. */
    ownerId: string;
    /** Starts after these finish: 'dept' (whole department) or 'dept:stepIndex'. */
    after: string[];
    steps: StepTemplate[];
}

export const ORG_DEPARTMENTS: OrgDepartment[] = [
    { id: 'mgmt', name: 'Management', code: 'MGT' },
    { id: 'ppc', name: 'PPC', code: 'PPC' },
    { id: 'eng', name: 'Engineering', code: 'ENG' },
    { id: 'proc', name: 'Procurement', code: 'PRC' },
    { id: 'wh', name: 'Warehouse', code: 'WHS' },
    { id: 'fab', name: 'Fabrication', code: 'FAB' },
    { id: 'asm', name: 'Assembly & Wiring', code: 'ASM' },
    { id: 'qc', name: 'QC / QA', code: 'QC' },
    { id: 'inst', name: 'Installation', code: 'INS' },
    { id: 'sales', name: 'Sales', code: 'SLS' },
];

export const DEPT_TEMPLATES: DeptTemplate[] = [
    {
        id: 'ppc',
        name: 'PPC',
        ownerId: 'ppc',
        after: [],
        steps: [
            { name: 'KOM & entry job', days: 1, weight: 2 },
            { name: 'Project timeline', days: 1, weight: 1 },
        ],
    },
    {
        id: 'eng',
        name: 'Engineering',
        ownerId: 'eng',
        after: ['ppc'],
        steps: [
            { name: 'Requirement review', days: 2, weight: 2 },
            { name: 'Design review', days: 2, weight: 2 },
            { name: 'Drawing assembly', days: 3, weight: 4, perPanel: true },
            { name: 'BOM / BOQ list', days: 2, weight: 3 },
        ],
    },
    {
        id: 'proc',
        name: 'Procurement',
        ownerId: 'proc',
        after: ['eng:1'],
        steps: [
            { name: 'Purchase request', days: 1, weight: 1 },
            { name: 'Purchase order', days: 2, weight: 2 },
            { name: 'Material receiving', days: 6, weight: 3 },
        ],
    },
    {
        id: 'fab',
        name: 'Fabrication',
        ownerId: 'fab',
        after: ['eng', 'proc'],
        steps: [
            { name: 'Nesting & CNC program', days: 1, weight: 1 },
            { name: 'Punching', days: 2, weight: 2, perPanel: true },
            { name: 'Bending', days: 2, weight: 2, perPanel: true },
            { name: 'Welding & grinding', days: 2, weight: 2, perPanel: true },
            { name: 'Coating', days: 2, weight: 2, perPanel: true },
        ],
    },
    {
        id: 'asm',
        name: 'Assembly & Wiring',
        ownerId: 'asm',
        after: ['fab'],
        steps: [
            { name: 'Assembly', days: 3, weight: 3, perPanel: true },
            { name: 'Wiring', days: 4, weight: 4, perPanel: true },
        ],
    },
    {
        id: 'qc',
        name: 'QC / QA',
        ownerId: 'qc',
        after: ['asm'],
        steps: [
            { name: 'Visual inspection', days: 1, weight: 1 },
            { name: 'Testing', days: 2, weight: 2 },
            { name: 'Factory acceptance test (FAT)', days: 1, weight: 3 },
        ],
    },
    {
        id: 'inst',
        name: 'Installation',
        ownerId: 'inst',
        after: ['qc'],
        steps: [
            { name: 'Delivery & site preparation', days: 2, weight: 1 },
            { name: 'Installation', days: 4, weight: 3 },
            { name: 'ATP / commissioning', days: 1, weight: 2 },
        ],
    },
    {
        id: 'close',
        name: 'Closing',
        ownerId: 'ppc',
        after: ['inst'],
        steps: [
            { name: 'Closing punchlist', days: 2, weight: 1 },
            { name: 'Closing final', days: 1, weight: 1 },
        ],
    },
];

export type Priority = 'Low' | 'Normal' | 'High' | 'Urgent';

export interface User {
    id: number;
    name: string;
    username: string;
    email: string;
    departmentId: string;
    jobTitle: string;
    roles: string[];
    isHead: boolean;
    reportToId: number | null;
    isSubcon: boolean;
}

export interface JobStep {
    id: string;
    deptId: string;
    name: string;
    weight: number;
    start: string;
    end: string;
    completedAt: string | null;
    picId: number | null;
}

export interface Job {
    id: number;
    code: string;
    name: string;
    customer: string;
    poNumber: string;
    category: string;
    panels: number;
    priority: Priority;
    jobDate: string;
    /** Committed delivery date. */
    deadline: string;
    /** Baseline per department: end of its last planned step. */
    deptDeadlines: Record<string, string>;
    steps: JobStep[];
    closed: boolean;
}

// ---- Work-day calendar (Mon-Sat; Sunday off) -------------------------------

const isSunday = (day: number) => day % 7 === 3; // 1970-01-01 was a Thursday

/** The date itself if it is a work day, else the next work day. */
export function nextWorkDay(date: string): string {
    let d = dayNumber(date);

    while (isSunday(d)) {
        d++;
    }

    return fromDayNumber(d);
}

/** Last day of a task that starts on `start` and takes `days` work days. */
export function endAfterWorkDays(start: string, days: number): string {
    let d = dayNumber(nextWorkDay(start));
    let left = Math.max(1, days) - 1;

    while (left > 0) {
        d++;

        if (!isSunday(d)) {
            left--;
        }
    }

    return fromDayNumber(d);
}

/** Work day after `date`. */
export function dayAfter(date: string): string {
    return nextWorkDay(fromDayNumber(dayNumber(date) + 1));
}

// ---- Planning ----------------------------------------------------------------

export const panelBatches = (panels: number) => 1 + Math.floor((Math.max(1, panels) - 1) / 4);

/**
 * Schedule every step of every department. Steps in a department run one
 * after another; a department starts the work day after all its
 * dependencies end. PICs are picked round-robin from the owner department.
 */
export function planSteps(
    start: string,
    panels: number,
    users: User[],
    templates = DEPT_TEMPLATES,
    idPrefix = 's',
): { steps: JobStep[]; deptDeadlines: Record<string, string> } {
    const deptEnd: Record<string, string> = {};
    const stepEnd: Record<string, string> = {};
    const steps: JobStep[] = [];
    const deptDeadlines: Record<string, string> = {};
    const batches = panelBatches(panels);
    let rr = 0;

    for (const dept of templates) {
        const deps = dept.after.map((ref) => (ref.includes(':') ? stepEnd[ref] : deptEnd[ref]));

        if (deps.some((d) => d === undefined)) {
            throw new Error(`${dept.id} depends on a department planned after it`);
        }

        let cursor = deps.length === 0 ? nextWorkDay(start) : dayAfter(deps.reduce((a, b) => (a > b ? a : b)));
        const owners = users.filter((user) => user.departmentId === dept.ownerId && !user.isHead);

        dept.steps.forEach((tpl, index) => {
            const end = endAfterWorkDays(cursor, tpl.perPanel ? tpl.days * batches : tpl.days);
            const pic = owners.length > 0 ? owners[rr++ % owners.length].id : null;
            steps.push({
                id: `${idPrefix}-${dept.id}-${index}`,
                deptId: dept.id,
                name: tpl.name,
                weight: tpl.weight,
                start: cursor,
                end,
                completedAt: null,
                picId: pic,
            });
            stepEnd[`${dept.id}:${index}`] = end;
            cursor = dayAfter(end);
        });

        deptEnd[dept.id] = stepEnd[`${dept.id}:${dept.steps.length - 1}`];
        deptDeadlines[dept.id] = deptEnd[dept.id];
    }

    return { steps, deptDeadlines };
}

export interface NewJob {
    name: string;
    customer: string;
    category: string;
    panels: number;
    priority: Priority;
    start: string;
}

export function createJob(jobs: Job[], users: User[], input: NewJob): Job {
    if (input.name.trim() === '' || input.customer.trim() === '') {
        throw new Error('A job needs a name and a customer');
    }

    const id = Math.max(0, ...jobs.map((job) => job.id)) + 1;
    const { steps, deptDeadlines } = planSteps(input.start, input.panels, users, DEPT_TEMPLATES, `j${id}`);
    const year = input.start.slice(0, 4);

    return {
        id,
        code: `JOB-${year}-${String(id).padStart(3, '0')}`,
        name: input.name.trim(),
        customer: input.customer.trim(),
        poNumber: `PO/${year}/${String(100 + id).padStart(4, '0')}`,
        category: input.category,
        panels: Math.max(1, Math.floor(input.panels)),
        priority: input.priority,
        jobDate: input.start,
        deadline: deptDeadlines.close,
        deptDeadlines,
        steps,
        closed: false,
    };
}

// ---- Progress ----------------------------------------------------------------

function weighted(steps: JobStep[]): number {
    const total = steps.reduce((n, s) => n + s.weight, 0);

    return total === 0 ? 0 : steps.filter((s) => s.completedAt).reduce((n, s) => n + s.weight, 0) / total;
}

/** Weighted progress of one department in a job, 0..1. */
export function deptProgress(job: Job, deptId: string): number {
    return weighted(job.steps.filter((s) => s.deptId === deptId));
}

/** Weighted progress of the whole job, 0..1. */
export function jobProgress(job: Job): number {
    return weighted(job.steps);
}

/** Current stage: the first department not yet complete, or 'Done'. */
export function currentStage(job: Job, templates = DEPT_TEMPLATES): string {
    return templates.find((dept) => deptProgress(job, dept.id) < 1)?.name ?? 'Done';
}

export function deptRange(job: Job, deptId: string): { start: string; end: string } {
    const steps = job.steps.filter((s) => s.deptId === deptId);

    return { start: steps[0].start, end: steps[steps.length - 1].end };
}

/** Planned share of a start..end window (inclusive days) that passed before `today`, 0..1. */
export function expectedProgress(start: string, end: string, today: string): number {
    const s = dayNumber(start);
    const e = dayNumber(end);
    const t = dayNumber(today);

    if (t <= s) {
        return 0;
    }

    return t > e ? 1 : (t - s) / (e - s + 1);
}

export type DeptStatus = 'done' | 'late' | 'at-risk' | 'in-progress' | 'not-started';

/**
 * Status of a department in a job: late once its deadline has passed and it
 * is unfinished; at risk when actual progress trails the plan by more than
 * a quarter.
 */
export function deptStatus(job: Job, deptId: string, today: string): DeptStatus {
    const progress = deptProgress(job, deptId);

    if (progress >= 1) {
        return 'done';
    }

    const { start } = deptRange(job, deptId);
    const deadline = job.deptDeadlines[deptId];

    if (today > deadline) {
        return 'late';
    }

    if (expectedProgress(start, deadline, today) - progress > 0.25) {
        return 'at-risk';
    }

    return progress > 0 || today >= start ? 'in-progress' : 'not-started';
}

export function lateDepartments(job: Job, today: string, templates = DEPT_TEMPLATES): string[] {
    return templates.filter((dept) => deptStatus(job, dept.id, today) === 'late').map((dept) => dept.id);
}

export function completeStep(job: Job, stepId: string, at: string, picId: number | null = null): Job {
    return {
        ...job,
        steps: job.steps.map((s) => (s.id === stepId ? { ...s, completedAt: s.completedAt ?? at, picId: picId ?? s.picId } : s)),
    };
}

export function reopenStep(job: Job, stepId: string): Job {
    return { ...job, steps: job.steps.map((s) => (s.id === stepId ? { ...s, completedAt: null } : s)) };
}

export function assignPic(job: Job, stepId: string, picId: number | null): Job {
    return { ...job, steps: job.steps.map((s) => (s.id === stepId ? { ...s, picId } : s)) };
}

/** Open steps per user, for workload. */
export function openStepsByUser(jobs: Job[]): Map<number, number> {
    const counts = new Map<number, number>();

    for (const job of jobs) {
        if (job.closed) {
            continue;
        }

        for (const step of job.steps) {
            if (!step.completedAt && step.picId !== null) {
                counts.set(step.picId, (counts.get(step.picId) ?? 0) + 1);
            }
        }
    }

    return counts;
}

/** The record /ext-users style APIs return: the user plus resolved department. */
export function extUser(user: User): Omit<User, 'departmentId'> & { department: OrgDepartment | null } {
    const { departmentId, ...rest } = user;

    return { ...rest, department: ORG_DEPARTMENTS.find((dept) => dept.id === departmentId) ?? null };
}

// ---- Sample data -------------------------------------------------------------

const PEOPLE: [string, string, string, string[], boolean?, boolean?][] = [
    // name, department, job title, roles, isHead, isSubcon
    ['Rahmat Hidayat', 'mgmt', 'Operations Director', ['Staff', 'Project Manager'], true],
    ['Dewi Lestari', 'ppc', 'PPC Head', ['PPC', 'Project Manager'], true],
    ['Agus Pratama', 'ppc', 'PPC Planner', ['PPC']],
    ['Nita Puspita', 'ppc', 'Project Admin', ['PPC', 'Staff']],
    ['Hendra Wijaya', 'eng', 'Engineering Manager', ['Engineer'], true],
    ['Fajar Nugroho', 'eng', 'Electrical Engineer', ['Engineer']],
    ['Intan Permata', 'eng', 'Mechanical Drafter', ['Engineer']],
    ['Yoga Saputra', 'eng', 'Electrical Drafter', ['Engineer']],
    ['Maya Anggraini', 'proc', 'Procurement Lead', ['Staff'], true],
    ['Rizky Ramadhan', 'proc', 'Purchasing Staff', ['Staff']],
    ['Sinta Maharani', 'proc', 'Purchasing Staff', ['Staff']],
    ['Bambang Setiawan', 'wh', 'Warehouse Lead', ['Warehouse'], true],
    ['Doni Kurniawan', 'wh', 'Storekeeper', ['Warehouse']],
    ['Joko Susilo', 'fab', 'Production Manager', ['Production Manager'], true],
    ['Eko Purnomo', 'fab', 'CNC Operator', ['Production Worker']],
    ['Wahyu Hidayat', 'fab', 'Welder', ['Production Worker']],
    ['Taufik Hakim', 'fab', 'Coating Operator', ['Production Worker']],
    ['Sri Wahyuni', 'asm', 'Assembly Supervisor', ['Production Manager'], true],
    ['Andi Firmansyah', 'asm', 'Wireman', ['Production Worker']],
    ['Lukman Hakim', 'asm', 'Wireman', ['Production Worker']],
    ['Ratna Sari', 'qc', 'QC Head', ['Staff'], true],
    ['Bayu Aji', 'qc', 'QC Inspector', ['Staff']],
    ['Putri Ayu', 'qc', 'QA Engineer', ['Engineer']],
    ['Gilang Mahendra', 'inst', 'Installation Lead', ['Installation Admin'], true],
    ['Adi Saputra', 'inst', 'Field Technician', ['Project User'], false, true],
    ['Rudi Hartono', 'inst', 'Field Technician', ['Project User'], false, true],
    ['Citra Kirana', 'sales', 'Account Manager', ['Sales'], true],
];

const FIRST = [
    'Arif',
    'Bagus',
    'Cahya',
    'Dedi',
    'Eka',
    'Fitri',
    'Galih',
    'Hadi',
    'Indra',
    'Joni',
    'Kurnia',
    'Lina',
    'Mega',
    'Nanda',
    'Oki',
    'Prasetyo',
    'Rahma',
    'Slamet',
    'Tri',
    'Umar',
    'Vina',
    'Wawan',
    'Yudi',
    'Zaki',
];
const LAST = [
    'Santoso',
    'Wibowo',
    'Kusuma',
    'Pratama',
    'Nugraha',
    'Siregar',
    'Lubis',
    'Setiadi',
    'Halim',
    'Sembiring',
    'Hasan',
    'Rahayu',
    'Gunadi',
    'Firdaus',
];
const STAFF: [string, string, string[], boolean?][] = [
    // department, job title, roles, isSubcon
    ['fab', 'CNC Operator', ['Production Worker']],
    ['fab', 'Welder', ['Production Worker']],
    ['fab', 'Bending Operator', ['Production Worker']],
    ['asm', 'Wireman', ['Production Worker']],
    ['asm', 'Assembler', ['Production Worker']],
    ['qc', 'QC Inspector', ['Staff']],
    ['eng', 'Electrical Drafter', ['Engineer']],
    ['proc', 'Purchasing Staff', ['Staff']],
    ['wh', 'Storekeeper', ['Warehouse']],
    ['inst', 'Field Technician', ['Project User'], true],
    ['ppc', 'PPC Planner', ['PPC']],
];

/** More invented staff, so the directory and workloads look like a real plant. */
function extraPeople(count: number, seed: number): [string, string, string, string[], boolean, boolean][] {
    const rng = mulberry32(seed);
    const used = new Set(PEOPLE.map(([name]) => name));
    const people: [string, string, string, string[], boolean, boolean][] = [];

    while (people.length < count) {
        const name = `${pick(rng, FIRST)} ${pick(rng, LAST)}`;

        if (!used.has(name)) {
            used.add(name);
            const [dept, title, roles, subcon = false] = pick(rng, STAFF);
            people.push([name, dept, title, roles, false, subcon]);
        }
    }

    return people;
}

export function seedUsers(): User[] {
    const users: User[] = [...PEOPLE, ...extraPeople(48, 77)].map(([name, departmentId, jobTitle, roles, isHead = false, isSubcon = false], i) => {
        const username = name
            .toLowerCase()
            .replace(/[^a-z ]/g, '')
            .split(' ')
            .join('.');

        return { id: 101 + i, name, username, email: `${username}@example.com`, departmentId, jobTitle, roles, isHead, reportToId: null, isSubcon };
    });
    const director = users[0];

    for (const user of users) {
        const head = users.find((u) => u.departmentId === user.departmentId && u.isHead);
        user.reportToId = user === director ? null : user.isHead ? director.id : (head?.id ?? director.id);
    }

    return users;
}

const SAMPLE_JOBS: {
    name: string;
    customer: string;
    category: string;
    panels: number;
    priority: Priority;
    startOffset: number;
    holdBack?: number;
    ahead?: number;
}[] = [
    {
        name: 'LVMDP 2500A + capacitor bank',
        customer: 'PT Data Center Contoh',
        category: 'LV switchgear',
        panels: 6,
        priority: 'High',
        startOffset: -64,
        holdBack: 2,
    },
    {
        name: 'Smart rack x12, server room',
        customer: 'PT Telko Fiktif',
        category: 'Smart rack',
        panels: 12,
        priority: 'Urgent',
        startOffset: -48,
        holdBack: 4,
    },
    {
        name: 'MVMDP 20kV, 3 cubicles',
        customer: 'PT Kawasan Industri Sampel',
        category: 'MV switchgear',
        panels: 3,
        priority: 'Normal',
        startOffset: -40,
    },
    {
        name: 'PLC control panel, WTP',
        customer: 'PDAM Imajiner',
        category: 'Control panel',
        panels: 2,
        priority: 'Normal',
        startOffset: -30,
        ahead: 4,
    },
    { name: 'ATS-AMF genset panel', customer: 'RS Sehat Contoh', category: 'ATS / AMF', panels: 1, priority: 'High', startOffset: -21, holdBack: 2 },
    {
        name: 'SDP & lighting panels, tower B',
        customer: 'PT Properti Fiktif',
        category: 'Distribution panel',
        panels: 8,
        priority: 'Low',
        startOffset: -12,
    },
    { name: 'Capacitor bank 400 kVAr', customer: 'PT Pabrik Sampel', category: 'Power quality', panels: 2, priority: 'Normal', startOffset: 4 },
    { name: 'Busduct tap-off boxes', customer: 'PT Mall Contoh', category: 'Distribution panel', panels: 4, priority: 'Low', startOffset: -110 },
];

const JOB_KINDS: [string, string, number, number][] = [
    // name, category, min panels, max panels
    ['LVMDP {a}A', 'LV switchgear', 2, 8],
    ['MVMDP 20kV, {n} cubicles', 'MV switchgear', 2, 6],
    ['PLC control panel, {site}', 'Control panel', 1, 4],
    ['Smart rack x{n}, {site}', 'Smart rack', 4, 16],
    ['ATS-AMF genset panel, {site}', 'ATS / AMF', 1, 2],
    ['SDP & lighting panels, {site}', 'Distribution panel', 3, 12],
    ['Capacitor bank {k} kVAr', 'Power quality', 1, 3],
    ['MCC panel, {site}', 'Control panel', 2, 6],
];
const SITES = [
    'pump house',
    'tower A',
    'tower C',
    'cold storage',
    'data hall 2',
    'WWTP',
    'boiler room',
    'loading bay',
    'hospital wing',
    'substation 3',
];
const CUSTOMERS = [
    'PT Data Center Contoh',
    'PT Telko Fiktif',
    'PT Kawasan Industri Sampel',
    'PDAM Imajiner',
    'RS Sehat Contoh',
    'PT Properti Fiktif',
    'PT Pabrik Sampel',
    'PT Mall Contoh',
    'PT Semen Fiktif',
    'PT Pangan Contoh',
];
const PRIORITIES: Priority[] = ['Low', 'Normal', 'Normal', 'Normal', 'High', 'Urgent'];

/** Generated jobs spread over the last seven months, a few still ahead. */
function generatedJobs(count: number, seed: number): typeof SAMPLE_JOBS {
    const rng = mulberry32(seed);

    return Array.from({ length: count }, () => {
        const [pattern, category, min, max] = pick(rng, JOB_KINDS);
        const panels = randomInt(rng, min, max);
        const roll = rng();

        return {
            name: pattern
                .replace('{a}', String(pick(rng, [800, 1250, 1600, 2000, 2500, 3200])))
                .replace('{n}', String(panels))
                .replace('{k}', String(pick(rng, [100, 200, 300, 400, 600])))
                .replace('{site}', pick(rng, SITES)),
            customer: pick(rng, CUSTOMERS),
            category,
            panels,
            priority: pick(rng, PRIORITIES),
            startOffset: randomInt(rng, -210, 20),
            holdBack: roll < 0.25 ? randomInt(rng, 1, 3) : undefined,
            ahead: roll > 0.85 ? randomInt(rng, 2, 5) : undefined,
        };
    });
}

/**
 * Invented jobs planned around `today`. Steps planned to end by today are
 * complete, except the last `holdBack` of them (their department slips past
 * its deadline: late), plus `ahead` days of work done early.
 */
export function seedJobs(today: string, users: User[]): Job[] {
    return [...SAMPLE_JOBS, ...generatedJobs(28, 41)].map((sample, i) => {
        const start = fromDayNumber(dayNumber(today) + sample.startOffset);
        const year = start.slice(0, 4);
        let job = createJob([], users, { ...sample, start });
        job = {
            ...job,
            id: i + 1,
            code: `JOB-${year}-${String(i + 1).padStart(3, '0')}`,
            poNumber: `PO/${year}/${String(311 + i * 7).padStart(4, '0')}`,
        };
        const cut = fromDayNumber(dayNumber(today) + (sample.ahead ?? 0) - (sample.ahead ? 0 : 1));
        let done = job.steps.filter((step) => step.end <= cut);

        if (sample.holdBack) {
            // The last department that should already be finished slips: its final
            // steps and everything after it stay open, so it shows as late.
            const order = DEPT_TEMPLATES.map((dept) => dept.id);
            const slipped = [...order].reverse().find((id) => job.deptDeadlines[id] < today);

            if (slipped) {
                const held = new Set(
                    job.steps
                        .filter((step) => step.deptId === slipped)
                        .slice(-sample.holdBack)
                        .map((step) => step.id),
                );
                done = done.filter((step) => !held.has(step.id) && order.indexOf(step.deptId) <= order.indexOf(slipped));
            }
        }

        for (const step of done) {
            job = completeStep(job, step.id, `${step.end}T16:00:00.000Z`);
        }

        return { ...job, closed: jobProgress(job) >= 1 };
    });
}

export interface EpcState {
    users: User[];
    jobs: Job[];
}

export function seedEpc(today: string): EpcState {
    const users = seedUsers();

    return { users, jobs: seedJobs(today, users) };
}
