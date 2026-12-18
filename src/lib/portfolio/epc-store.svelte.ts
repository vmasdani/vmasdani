import { fromDayNumber } from '#lib/portfolio/charts.ts';
import { assignPic, completeStep, createJob, reopenStep, seedEpc, type EpcState, type Job, type NewJob } from '#lib/portfolio/epc.ts';

export const todayIso = () => fromDayNumber(Math.floor(Date.now() / 86_400_000));

/** EPC jobs and users shared by the ERP demo's pages; persisted by its layout. */
class EpcStore {
    data = $state<EpcState & { selectedJobId: number; actingUserId: number }>({ ...seedEpc(todayIso()), selectedJobId: 1, actingUserId: 103 });
    error = $state<string | null>(null);

    get job(): Job | undefined {
        return this.data.jobs.find((job) => job.id === this.data.selectedJobId);
    }

    get actingUser() {
        return this.data.users.find((user) => user.id === this.data.actingUserId);
    }

    #update(jobId: number, change: (job: Job) => Job): void {
        this.data.jobs = this.data.jobs.map((job) => {
            if (job.id !== jobId) {
                return job;
            }

            const next = change(job);

            return { ...next, closed: next.steps.every((step) => step.completedAt) };
        });
    }

    complete(jobId: number, stepId: string): void {
        this.#update(jobId, (job) => completeStep(job, stepId, new Date().toISOString(), this.data.actingUserId));
    }

    reopen(jobId: number, stepId: string): void {
        this.#update(jobId, (job) => reopenStep(job, stepId));
    }

    assign(jobId: number, stepId: string, picId: number | null): void {
        this.#update(jobId, (job) => assignPic(job, stepId, picId));
    }

    create(input: NewJob): boolean {
        try {
            const job = createJob(this.data.jobs, this.data.users, input);
            this.data.jobs = [...this.data.jobs, job];
            this.data.selectedJobId = job.id;
            this.error = null;

            return true;
        } catch (err) {
            this.error = err instanceof Error ? err.message : String(err);

            return false;
        }
    }

    reset(): void {
        this.data = { ...seedEpc(todayIso()), selectedJobId: 1, actingUserId: 103 };
        this.error = null;
    }
}

export const epc = new EpcStore();
