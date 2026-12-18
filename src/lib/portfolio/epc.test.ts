import {
    assignPic,
    completeStep,
    createJob,
    currentStage,
    DEPT_TEMPLATES,
    deptProgress,
    deptStatus,
    endAfterWorkDays,
    expectedProgress,
    extUser,
    jobProgress,
    lateDepartments,
    nextWorkDay,
    openStepsByUser,
    planSteps,
    reopenStep,
    seedEpc,
    seedUsers,
} from '#lib/portfolio/epc.ts';
import { describe, expect, it } from 'vitest';

const TODAY = '2026-12-18'; // a Friday

describe('work-day calendar', () => {
    it('skips Sundays', () => {
        expect(nextWorkDay('2026-12-20')).toBe('2026-12-21'); // Sunday -> Monday
        expect(nextWorkDay('2026-12-19')).toBe('2026-12-19'); // Saturday works
        expect(endAfterWorkDays('2026-12-18', 1)).toBe('2026-12-18');
        expect(endAfterWorkDays('2026-12-18', 3)).toBe('2026-12-21'); // Fri, Sat, (Sun), Mon
    });
});

describe('planning', () => {
    const users = seedUsers();

    it('runs steps in sequence and departments after their dependencies', () => {
        const { steps, deptDeadlines } = planSteps('2026-12-01', 4, users);
        const byId = Object.fromEntries(steps.map((s) => [s.id, s]));

        expect(steps).toHaveLength(DEPT_TEMPLATES.reduce((n, d) => n + d.steps.length, 0));
        expect(byId['s-ppc-0'].start).toBe('2026-12-01');
        expect(byId['s-eng-0'].start > byId['s-ppc-1'].end).toBe(true);
        // Procurement overlaps engineering: it starts after the design review.
        expect(byId['s-proc-0'].start > byId['s-eng-1'].end).toBe(true);
        expect(byId['s-proc-0'].start < deptDeadlines.eng).toBe(true);
        // Fabrication waits for both engineering and materials.
        expect(byId['s-fab-0'].start > deptDeadlines.eng && byId['s-fab-0'].start > deptDeadlines.proc).toBe(true);
        expect(deptDeadlines.close).toBe(byId['s-close-1'].end);
        expect(steps.every((s) => s.start <= s.end)).toBe(true);
    });

    it('stretches per-panel steps with the panel count', () => {
        const small = planSteps('2026-12-01', 4, users).deptDeadlines.close;
        const big = planSteps('2026-12-01', 12, users).deptDeadlines.close;

        expect(big > small).toBe(true);
    });

    it('assigns PICs from the owner department, never the head', () => {
        const { steps } = planSteps('2026-12-01', 1, users);
        const wiring = steps.find((s) => s.name === 'Wiring')!;
        const pic = users.find((u) => u.id === wiring.picId)!;

        expect(pic.departmentId).toBe('asm');
        expect(pic.isHead).toBe(false);
    });

    it('creates jobs with codes and validates input', () => {
        const job = createJob([], users, { name: 'Panel', customer: 'X', category: 'LV', panels: 2, priority: 'Normal', start: TODAY });

        expect(job.code).toBe('JOB-2026-001');
        expect(job.deadline).toBe(job.deptDeadlines.close);
        expect(() => createJob([], users, { name: ' ', customer: 'X', category: 'LV', panels: 1, priority: 'Low', start: TODAY })).toThrow();
    });
});

describe('progress and status', () => {
    const users = seedUsers();
    const fresh = createJob([], users, { name: 'Panel', customer: 'X', category: 'LV', panels: 1, priority: 'Normal', start: '2026-12-01' });

    it('weights progress by step weight', () => {
        let job = completeStep(fresh, 'j1-ppc-0', '2026-12-01T10:00:00Z');

        expect(deptProgress(job, 'ppc')).toBeCloseTo(2 / 3);
        expect(currentStage(job)).toBe('PPC');
        job = completeStep(job, 'j1-ppc-1', '2026-12-02T10:00:00Z');
        expect(deptProgress(job, 'ppc')).toBe(1);
        expect(currentStage(job)).toBe('Engineering');
        expect(jobProgress(job)).toBeGreaterThan(0);
        expect(deptProgress(reopenStep(job, 'j1-ppc-1'), 'ppc')).toBeCloseTo(2 / 3);
    });

    it('rates departments late, at risk, in progress or not started', () => {
        const eng = fresh.deptDeadlines.eng;

        expect(deptStatus(fresh, 'eng', '2026-11-30')).toBe('not-started');
        expect(deptStatus(fresh, 'ppc', '2026-12-01')).toBe('in-progress');
        expect(deptStatus(fresh, 'eng', eng)).toBe('at-risk');
        expect(deptStatus(fresh, 'eng', '2027-02-01')).toBe('late');
        expect(lateDepartments(fresh, '2027-06-01')).toHaveLength(DEPT_TEMPLATES.length);
        expect(expectedProgress('2026-12-01', '2026-12-10', '2026-12-05')).toBe(0.4);
        expect(expectedProgress('2026-12-01', '2026-12-10', '2026-12-01')).toBe(0);
    });

    it('assigns PICs and counts open steps per user', () => {
        const job = assignPic(fresh, 'j1-ppc-0', 999);

        expect(openStepsByUser([job]).get(999)).toBe(1);
    });
});

describe('sample data', () => {
    const { users, jobs } = seedEpc(TODAY);

    it('builds an org with heads reporting to the director', () => {
        expect(users.filter((u) => u.reportToId === null)).toHaveLength(1);
        expect(users.every((u) => u.email.endsWith('@example.com'))).toBe(true);
        expect(extUser(users[1]).department?.name).toBe('PPC');
    });

    it('mixes late, on-plan, upcoming and closed jobs', () => {
        expect(jobs).toHaveLength(36);
        expect(users.length).toBeGreaterThan(70);
        expect(new Set(users.map((u) => u.username)).size).toBe(users.length);
        expect(jobs.some((j) => j.closed)).toBe(true);
        expect(jobs.some((j) => lateDepartments(j, TODAY).length > 0)).toBe(true);
        expect(jobs.some((j) => jobProgress(j) === 0)).toBe(true);
        expect(new Set(jobs.map((j) => currentStage(j))).size).toBeGreaterThanOrEqual(4);
    });
});
