import { percentOf } from '#lib/portfolio/money.ts';

/**
 * Construction project control (PPIC): tender pipeline, contract value with
 * PPN and final PPh, budget (projected vs realized), progress billing terms
 * and a portfolio recap. Amounts are whole rupiah.
 */

export type TenderStatus = 'prospect' | 'bidding' | 'won' | 'lost';
export type ProgressStatus = 'not-started' | 'in-progress' | 'handover' | 'done';
export type CooperationType = 'own' | 'joint';
export type BudgetCategory = 'Material' | 'Labor' | 'Equipment' | 'Subcontract' | 'Overhead';

export interface BudgetItem {
    id: string;
    category: BudgetCategory;
    description: string;
    projected: number;
    realized: number;
}

export interface BillingTerm {
    id: string;
    label: string;
    /** Share of the contract value, percent. */
    percent: number;
    /** Physical progress (percent) that unlocks this term. */
    atProgress: number;
    paid: boolean;
}

export interface Project {
    id: string;
    name: string;
    client: string;
    region: string;
    tender: TenderStatus;
    progress: ProgressStatus;
    /** Physical progress, 0..100. */
    physical: number;
    /** Contract value as signed. */
    contractValue: number;
    /** True when contractValue already includes PPN. */
    includesPpn: boolean;
    ppnPercent: number;
    /** Final construction-services PPh, percent. */
    pphPercent: number;
    cooperation: CooperationType;
    /** For joint projects: our share of the profit, percent. */
    ourShare: number;
    startDate: string;
    deadline: string;
    budget: BudgetItem[];
    terms: BillingTerm[];
}

export interface ContractBreakdown {
    /** Value before PPN (DPP). */
    base: number;
    ppn: number;
    /** Billed to the client, PPN included. */
    gross: number;
    pph: number;
    projectedCost: number;
    realizedCost: number;
    /** base - PPh - projected cost. */
    projectedProfit: number;
    /** Our part of projectedProfit (all of it for own projects). */
    ourProfit: number;
    /** projectedProfit / base, 0..1. */
    margin: number;
}

export function contractBreakdown(project: Project): ContractBreakdown {
    const base = project.includesPpn ? Math.round((project.contractValue * 100) / (100 + project.ppnPercent)) : project.contractValue;
    const ppn = project.includesPpn ? project.contractValue - base : percentOf(base, project.ppnPercent);
    const pph = percentOf(base, project.pphPercent);
    const projectedCost = project.budget.reduce((n, item) => n + item.projected, 0);
    const realizedCost = project.budget.reduce((n, item) => n + item.realized, 0);
    const projectedProfit = base - pph - projectedCost;
    const ourProfit = project.cooperation === 'joint' ? percentOf(projectedProfit, project.ourShare) : projectedProfit;

    return {
        base,
        ppn,
        gross: base + ppn,
        pph,
        projectedCost,
        realizedCost,
        projectedProfit,
        ourProfit,
        margin: base === 0 ? 0 : projectedProfit / base,
    };
}

export interface CategoryRow {
    category: BudgetCategory;
    projected: number;
    realized: number;
    /** projected - realized: negative means over budget. */
    variance: number;
    /** realized / projected, 0..n. */
    usage: number;
}

export function budgetByCategory(items: BudgetItem[]): CategoryRow[] {
    const rows = new Map<BudgetCategory, CategoryRow>();

    for (const item of items) {
        const row = rows.get(item.category) ?? { category: item.category, projected: 0, realized: 0, variance: 0, usage: 0 };
        row.projected += item.projected;
        row.realized += item.realized;
        rows.set(item.category, row);
    }

    return [...rows.values()].map((row) => ({
        ...row,
        variance: row.projected - row.realized,
        usage: row.projected === 0 ? 0 : row.realized / row.projected,
    }));
}

export function validateTerms(terms: BillingTerm[]): string | null {
    const total = terms.reduce((n, term) => n + term.percent, 0);

    if (Math.abs(total - 100) > 0.001) {
        return `Billing terms add up to ${total}%, expected 100%`;
    }

    return null;
}

export interface TermRow extends BillingTerm {
    amount: number;
    /** Unlocked by physical progress and not yet paid. */
    billable: boolean;
}

/** Amount per term on the PPN-inclusive value; the last term absorbs rounding. */
export function billingSchedule(project: Project): TermRow[] {
    const { gross } = contractBreakdown(project);
    let allocated = 0;

    return project.terms.map((term, index) => {
        const amount = index === project.terms.length - 1 ? gross - allocated : percentOf(gross, term.percent);
        allocated += amount;

        return { ...term, amount, billable: !term.paid && project.physical >= term.atProgress };
    });
}

export function cashPosition(project: Project): { received: number; receivable: number; outstanding: number; spent: number; net: number } {
    const rows = billingSchedule(project);
    const received = rows.filter((r) => r.paid).reduce((n, r) => n + r.amount, 0);
    const receivable = rows.filter((r) => r.billable).reduce((n, r) => n + r.amount, 0);
    const outstanding = rows.filter((r) => !r.paid).reduce((n, r) => n + r.amount, 0);
    const spent = contractBreakdown(project).realizedCost;

    return { received, receivable, outstanding, spent, net: received - spent };
}

/** Schedule health from elapsed time vs physical progress. */
export function scheduleHealth(project: Project, today: string): 'on-track' | 'behind' | 'late' | 'done' {
    if (project.progress === 'done' || project.physical >= 100) {
        return 'done';
    }

    const start = Date.parse(project.startDate);
    const end = Date.parse(project.deadline);
    const now = Date.parse(today);

    if (now > end) {
        return 'late';
    }

    const elapsed = end > start ? ((now - start) / (end - start)) * 100 : 100;

    return project.physical + 10 < elapsed ? 'behind' : 'on-track';
}

export interface Recap {
    pipelineValue: number;
    wonValue: number;
    winRate: number;
    projectedProfit: number;
    received: number;
    receivable: number;
    byTender: Record<TenderStatus, number>;
}

export function recap(projects: Project[]): Recap {
    const byTender: Record<TenderStatus, number> = { prospect: 0, bidding: 0, won: 0, lost: 0 };
    let pipelineValue = 0;
    let wonValue = 0;
    let projectedProfit = 0;
    let received = 0;
    let receivable = 0;

    for (const project of projects) {
        byTender[project.tender] += 1;

        if (project.tender === 'prospect' || project.tender === 'bidding') {
            pipelineValue += project.contractValue;
        }

        if (project.tender === 'won') {
            wonValue += project.contractValue;
            projectedProfit += contractBreakdown(project).ourProfit;
            const cash = cashPosition(project);
            received += cash.received;
            receivable += cash.receivable;
        }
    }

    const decided = byTender.won + byTender.lost;

    return { pipelineValue, wonValue, winRate: decided === 0 ? 0 : byTender.won / decided, projectedProfit, received, receivable, byTender };
}

const standardTerms = (paidUpTo: number): BillingTerm[] =>
    [
        { id: 't1', label: 'Down payment', percent: 20, atProgress: 0 },
        { id: 't2', label: 'Progress 50%', percent: 30, atProgress: 50 },
        { id: 't3', label: 'Progress 100%', percent: 45, atProgress: 100 },
        { id: 't4', label: 'Retention (after maintenance)', percent: 5, atProgress: 100 },
    ].map((term, i) => ({ ...term, paid: i < paidUpTo }));

/** Invented projects: no real client, site or contract. */
export function seedProjects(): Project[] {
    return [
        {
            id: 'p1',
            name: 'Warehouse extension, 1.200 m²',
            client: 'PT Logistik Contoh',
            region: 'Cikarang',
            tender: 'won',
            progress: 'in-progress',
            physical: 62,
            contractValue: 4_662_000_000,
            includesPpn: true,
            ppnPercent: 11,
            pphPercent: 2.65,
            cooperation: 'own',
            ourShare: 100,
            startDate: '2026-08-01',
            deadline: '2027-02-28',
            budget: [
                { id: 'b1', category: 'Material', description: 'Steel structure + roofing', projected: 1_650_000_000, realized: 1_210_000_000 },
                { id: 'b2', category: 'Material', description: 'Concrete & rebar', projected: 620_000_000, realized: 655_000_000 },
                { id: 'b3', category: 'Labor', description: 'Site crew', projected: 540_000_000, realized: 310_000_000 },
                { id: 'b4', category: 'Equipment', description: 'Crane & scaffolding rental', projected: 260_000_000, realized: 170_000_000 },
                { id: 'b5', category: 'Overhead', description: 'Site office, permits, insurance', projected: 180_000_000, realized: 95_000_000 },
            ],
            terms: standardTerms(2),
        },
        {
            id: 'p2',
            name: 'Clinic renovation, 3 floors',
            client: 'Yayasan Sehat Fiktif',
            region: 'Depok',
            tender: 'won',
            progress: 'handover',
            physical: 100,
            contractValue: 1_850_000_000,
            includesPpn: false,
            ppnPercent: 11,
            pphPercent: 2.65,
            cooperation: 'joint',
            ourShare: 60,
            startDate: '2026-03-01',
            deadline: '2026-11-30',
            budget: [
                { id: 'b1', category: 'Subcontract', description: 'MEP subcontractor', projected: 520_000_000, realized: 540_000_000 },
                { id: 'b2', category: 'Material', description: 'Finishing materials', projected: 430_000_000, realized: 415_000_000 },
                { id: 'b3', category: 'Labor', description: 'Site crew', projected: 260_000_000, realized: 262_000_000 },
                { id: 'b4', category: 'Overhead', description: 'Supervision', projected: 90_000_000, realized: 88_000_000 },
            ],
            terms: standardTerms(2),
        },
        {
            id: 'p3',
            name: 'Village road paving, 2,4 km',
            client: 'Dinas PU Contoh',
            region: 'Bogor',
            tender: 'won',
            progress: 'in-progress',
            physical: 18,
            contractValue: 2_997_000_000,
            includesPpn: true,
            ppnPercent: 11,
            pphPercent: 2.65,
            cooperation: 'own',
            ourShare: 100,
            startDate: '2026-09-15',
            deadline: '2027-01-31',
            budget: [
                { id: 'b1', category: 'Material', description: 'Hotmix asphalt', projected: 1_450_000_000, realized: 260_000_000 },
                { id: 'b2', category: 'Equipment', description: 'Finisher, roller, trucks', projected: 520_000_000, realized: 140_000_000 },
                { id: 'b3', category: 'Labor', description: 'Paving crew', projected: 310_000_000, realized: 70_000_000 },
            ],
            terms: standardTerms(1),
        },
        {
            id: 'p4',
            name: 'School building, 8 classrooms',
            client: 'Pemkab Sampel',
            region: 'Karawang',
            tender: 'bidding',
            progress: 'not-started',
            physical: 0,
            contractValue: 5_400_000_000,
            includesPpn: true,
            ppnPercent: 11,
            pphPercent: 2.65,
            cooperation: 'own',
            ourShare: 100,
            startDate: '2027-02-01',
            deadline: '2027-10-31',
            budget: [{ id: 'b1', category: 'Material', description: 'Estimate (RAB draft)', projected: 3_900_000_000, realized: 0 }],
            terms: standardTerms(0),
        },
        {
            id: 'p5',
            name: 'Factory fence & guard post',
            client: 'PT Pabrik Imajiner',
            region: 'Purwakarta',
            tender: 'prospect',
            progress: 'not-started',
            physical: 0,
            contractValue: 780_000_000,
            includesPpn: false,
            ppnPercent: 11,
            pphPercent: 2.65,
            cooperation: 'own',
            ourShare: 100,
            startDate: '2027-01-15',
            deadline: '2027-04-15',
            budget: [],
            terms: standardTerms(0),
        },
        {
            id: 'p6',
            name: 'Mall façade refresh',
            client: 'PT Ritel Fiktif',
            region: 'Bekasi',
            tender: 'lost',
            progress: 'not-started',
            physical: 0,
            contractValue: 3_100_000_000,
            includesPpn: true,
            ppnPercent: 11,
            pphPercent: 2.65,
            cooperation: 'own',
            ourShare: 100,
            startDate: '2026-10-01',
            deadline: '2027-03-31',
            budget: [],
            terms: standardTerms(0),
        },
    ];
}
