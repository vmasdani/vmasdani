import { seedProjects, type Project } from '#lib/portfolio/construction.ts';

/** Construction PPIC state shared by the demo's pages; persisted by its layout. */
class ConstructionStore {
    data = $state<{ projects: Project[]; selectedId: string }>({ projects: seedProjects(), selectedId: 'p1' });

    get project(): Project {
        return this.data.projects.find((p) => p.id === this.data.selectedId) ?? this.data.projects[0];
    }

    /** Mutate the selected project; progress status follows physical progress. */
    update(change: (project: Project) => void): void {
        const project = this.project;
        change(project);
        project.progress = project.physical >= 100 ? 'handover' : project.physical > 0 ? 'in-progress' : 'not-started';
    }

    reset(): void {
        this.data = { projects: seedProjects(), selectedId: 'p1' };
    }
}

export const construction = new ConstructionStore();
