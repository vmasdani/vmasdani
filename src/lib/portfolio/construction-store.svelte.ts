import { fromDayNumber } from '#lib/portfolio/charts.ts';
import { seedPortfolio, stageForProgress, type Project } from '#lib/portfolio/construction.ts';

export const todayIso = () => fromDayNumber(Math.floor(Date.now() / 86_400_000));

/** Construction PPIC state shared by the demo's pages; persisted by its layout. */
class ConstructionStore {
    data = $state<{ projects: Project[]; selectedId: string }>({ projects: seedPortfolio(todayIso()), selectedId: 'p1' });

    get project(): Project {
        return this.data.projects.find((p) => p.id === this.data.selectedId) ?? this.data.projects[0];
    }

    /** Mutate the selected project; the stage follows physical progress and tender status. */
    update(change: (project: Project) => void): void {
        const project = this.project;
        change(project);
        project.stage = stageForProgress(project);
    }

    select(id: string): void {
        this.data.selectedId = id;
    }

    /** Select the previous or next project in register order. */
    step(offset: number): void {
        const list = this.data.projects;
        const index = list.findIndex((p) => p.id === this.data.selectedId);
        this.data.selectedId = list[(index + offset + list.length) % list.length].id;
    }

    reset(): void {
        this.data = { projects: seedPortfolio(todayIso()), selectedId: 'p1' };
    }
}

export const construction = new ConstructionStore();
