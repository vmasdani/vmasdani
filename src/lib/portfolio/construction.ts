import { dayNumber, fromDayNumber } from '#lib/portfolio/charts.ts';
import { percentOf } from '#lib/portfolio/money.ts';
import { mulberry32, pick, randomInt } from '#lib/portfolio/random.ts';

/**
 * Construction project control (PPIC): tender pipeline, contract value with
 * PPN and final PPh, budget (projected vs realized), progress billing terms
 * and a portfolio recap. Amounts are whole rupiah.
 */

export type TenderStatus = 'prospect' | 'bidding' | 'won' | 'lost';
/** Project lifecycle stage, 0 (prospect) to 7 (maintenance period complete). */
export type Stage = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const STAGE_LABELS: Record<Stage, string> = {
    0: 'Prospect',
    1: 'Survey & estimate',
    2: 'Quotation / tender',
    3: 'Contract signed',
    4: 'Execution',
    5: 'Completion',
    6: 'Maintenance',
    7: 'Maintenance complete',
};

export const WORK_TYPES = ['Fabrication', 'Renovation', 'Repair', 'New build', 'Relocation & renovation', 'Civil works', 'Planning'] as const;
export type WorkType = (typeof WORK_TYPES)[number];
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
    /** Region or client area (e.g. a bank's regional office number). */
    region: string;
    /** Marketing person in charge, if any. */
    marketing: string | null;
    workType: WorkType | null;
    year: number;
    tender: TenderStatus;
    stage: Stage;
    /** Contract (SPK) date, once signed. */
    spkDate: string | null;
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

/** Stage after a change of physical progress: work starts execution, full progress means completion. */
export function stageForProgress(project: Pick<Project, 'stage' | 'physical' | 'tender'>): Stage {
    if (project.tender !== 'won') {
        return project.stage > 2 ? 2 : project.stage;
    }

    if (project.physical >= 100) {
        return project.stage < 5 ? 5 : project.stage;
    }

    if (project.physical > 0) {
        return 4;
    }

    return project.stage > 3 ? 3 : project.stage;
}

/** Planned duration in days (deadline minus start). */
export function durationDays(project: Pick<Project, 'startDate' | 'deadline'>): number {
    return dayNumber(project.deadline) - dayNumber(project.startDate);
}

export type DueStatus = { kind: 'done' } | { kind: 'late'; days: number } | { kind: 'due'; days: number };

/** Lateness against the planned end: completed work (stage 5+) and lost tenders are never late. */
export function dueStatus(project: Pick<Project, 'stage' | 'deadline' | 'tender'>, today: string): DueStatus {
    if (project.stage >= 5 || project.tender === 'lost') {
        return { kind: 'done' };
    }

    const days = dayNumber(project.deadline) - dayNumber(today);

    return days < 0 ? { kind: 'late', days: -days } : { kind: 'due', days };
}

export const TENDER_LABELS: Record<TenderStatus, string> = { prospect: 'Prospect', bidding: 'Bidding', won: 'Won', lost: 'Lost' };

/** Short due text for tables: "late 12d", "due 3d", "due today" or "done". */
export function dueLabel(due: DueStatus): string {
    if (due.kind === 'done') {
        return 'done';
    }

    return due.kind === 'late' ? `late ${due.days}d` : due.days === 0 ? 'due today' : `due ${due.days}d`;
}

export type PaymentStatus = 'paid' | 'outstanding' | null;

/** Paid once every billing term is paid; null before a contract exists. */
export function paymentStatus(project: Pick<Project, 'tender' | 'terms'>): PaymentStatus {
    if (project.tender !== 'won') {
        return null;
    }

    return project.terms.length > 0 && project.terms.every((term) => term.paid) ? 'paid' : 'outstanding';
}

/** Schedule health from elapsed time vs physical progress. */
export function scheduleHealth(project: Project, today: string): 'on-track' | 'behind' | 'late' | 'done' {
    if (project.stage >= 5 || project.physical >= 100) {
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
            marketing: 'Rina',
            workType: 'New build',
            year: 2026,
            stage: 4,
            spkDate: '2026-07-20',
            tender: 'won',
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
            marketing: 'Dimas',
            workType: 'Renovation',
            year: 2026,
            stage: 6,
            spkDate: '2026-02-20',
            tender: 'won',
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
            marketing: null,
            workType: 'Civil works',
            year: 2026,
            stage: 4,
            spkDate: '2026-09-01',
            tender: 'won',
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
            marketing: 'Fajar',
            workType: 'New build',
            year: 2027,
            stage: 2,
            spkDate: null,
            tender: 'bidding',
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
            marketing: 'Sari',
            workType: 'Fabrication',
            year: 2027,
            stage: 0,
            spkDate: null,
            tender: 'prospect',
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
            marketing: 'Rina',
            workType: 'Renovation',
            year: 2026,
            stage: 2,
            spkDate: null,
            tender: 'lost',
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

// ---- Generated register ---------------------------------------------------------

const CITIES = [
    'Serpong',
    'Kemang',
    'Tebet',
    'Menteng',
    'Bogor',
    'Depok',
    'Bekasi',
    'Tangerang',
    'Cibubur',
    'Padang',
    'Bukittinggi',
    'Manado',
    'Bandung',
    'Cirebon',
    'Semarang',
    'Surabaya',
    'Medan',
    'Makassar',
    'Denpasar',
    'Balikpapan',
];
const PROVINCES: Record<string, string> = {
    Serpong: 'Banten',
    Tangerang: 'Banten',
    Kemang: 'Jakarta',
    Tebet: 'Jakarta',
    Menteng: 'Jakarta',
    Cibubur: 'Jakarta',
    Bogor: 'West Java',
    Depok: 'West Java',
    Bekasi: 'West Java',
    Bandung: 'West Java',
    Cirebon: 'West Java',
    Padang: 'West Sumatra',
    Bukittinggi: 'West Sumatra',
    Manado: 'North Sulawesi',
    Semarang: 'Central Java',
    Surabaya: 'East Java',
    Medan: 'North Sumatra',
    Makassar: 'South Sulawesi',
    Denpasar: 'Bali',
    Balikpapan: 'East Kalimantan',
};
const BANK_AREA: Record<string, string> = {
    Padang: 'Area 02',
    Bukittinggi: 'Area 02',
    Manado: 'Area 11',
    Medan: 'Area 01',
    Makassar: 'Area 07',
    Denpasar: 'Area 08',
};
const MARKETING = ['Rina', 'Dimas', 'Fajar', 'Sari', 'Yoga', null, null] as const;
const CORPORATE = [
    'PT Karya Fiktif (Persero)',
    'PT Energi Sampel (Persero)',
    'PT Logistik Contoh',
    'Universitas Contoh',
    'Kementerian Fiktif',
    'PT Properti Imajiner',
    'Yayasan Sehat Fiktif',
    'Private owner',
];

interface Template {
    type: WorkType;
    /** {n} number, {city} city name. */
    names: string[];
    /** Contract value range, rupiah. */
    min: number;
    max: number;
    /** Bank-branch work for the recurring bank client, or corporate work. */
    bank: boolean;
}

const TEMPLATES: Template[] = [
    {
        type: 'Fabrication',
        names: ['ATM booth x{n}, {city} branch', 'Office desks x{n}, {city} branch', 'Showcase & exhibition booth, {city}'],
        min: 7_500_000,
        max: 350_000_000,
        bank: true,
    },
    {
        type: 'Fabrication',
        names: ['Fence & guard post, {city}', 'Project hoarding & site fence, {city}'],
        min: 150_000_000,
        max: 3_600_000_000,
        bank: false,
    },
    {
        type: 'Renovation',
        names: [
            'Branch office renovation, {city}',
            'Toilet & pantry renovation, {city} branch',
            'Official residence renovation, {city}',
            'Money changer kiosk, {city} airport',
        ],
        min: 30_000_000,
        max: 1_950_000_000,
        bank: true,
    },
    {
        type: 'Renovation',
        names: ['Campus painting works, {city}', 'Lobby & façade refresh, {city}'],
        min: 250_000_000,
        max: 1_700_000_000,
        bank: false,
    },
    {
        type: 'Repair',
        names: [
            'Leak & ceiling repair, {city} branch',
            'Façade cleaning, {city}',
            'ATM frame repair, {city} branch',
            'Fascia replacement, {city} branch',
        ],
        min: 4_000_000,
        max: 60_000_000,
        bank: true,
    },
    {
        type: 'New build',
        names: ['Boarding house, {n} floors, {city}', 'Warehouse {n}00 m², {city}'],
        min: 450_000_000,
        max: 4_800_000_000,
        bank: false,
    },
    {
        type: 'Relocation & renovation',
        names: ['Sub-branch relocation, {city}', 'Branch relocation & renovation, {city}'],
        min: 80_000_000,
        max: 2_000_000_000,
        bank: true,
    },
    {
        type: 'Civil works',
        names: ['Road asphalting, {city}', 'Groundwater irrigation network, {city}', 'Drainage channel, {city}'],
        min: 300_000_000,
        max: 2_400_000_000,
        bank: false,
    },
    {
        type: 'Planning',
        names: ['Construction consulting, {city}', 'Heritage building documentation, {city}', 'Supervision services, {city}'],
        min: 120_000_000,
        max: 1_900_000_000,
        bank: false,
    },
];

const COST_SPLIT: Record<WorkType, [BudgetCategory, string, number][]> = {
    Fabrication: [
        ['Material', 'Steel, panels & finishing', 0.55],
        ['Labor', 'Workshop & install crew', 0.3],
        ['Overhead', 'Delivery & site supervision', 0.15],
    ],
    Renovation: [
        ['Material', 'Finishing materials', 0.45],
        ['Subcontract', 'MEP subcontractor', 0.25],
        ['Labor', 'Site crew', 0.2],
        ['Overhead', 'Supervision & permits', 0.1],
    ],
    Repair: [
        ['Material', 'Repair materials', 0.5],
        ['Labor', 'Repair crew', 0.5],
    ],
    'New build': [
        ['Material', 'Structure, concrete & rebar', 0.5],
        ['Labor', 'Site crew', 0.22],
        ['Equipment', 'Crane & scaffolding rental', 0.13],
        ['Overhead', 'Site office, permits, insurance', 0.15],
    ],
    'Relocation & renovation': [
        ['Material', 'Finishing materials', 0.45],
        ['Subcontract', 'MEP & IT relocation', 0.3],
        ['Labor', 'Site crew', 0.25],
    ],
    'Civil works': [
        ['Material', 'Asphalt, aggregate & pipes', 0.55],
        ['Equipment', 'Heavy equipment', 0.25],
        ['Labor', 'Field crew', 0.2],
    ],
    Planning: [
        ['Labor', 'Engineers & experts', 0.75],
        ['Overhead', 'Survey, travel & reports', 0.25],
    ],
};

const roundTo = (value: number, step: number) => Math.max(step, Math.round(value / step) * step);
const addDays = (date: string, days: number) => fromDayNumber(dayNumber(date) + days);

/**
 * A seeded register of invented projects shaped like a contractor's job
 * list: many small bank-branch jobs, a few large corporate ones, spread over
 * the past two years up to a couple of months ahead of `today`.
 */
export function generateProjects(today: string, count = 150, seed = 2026): Project[] {
    const rng = mulberry32(seed);
    const from = dayNumber(today) - 700;
    const projects: Project[] = [];

    for (let i = 0; i < count; i++) {
        const tpl = pick(rng, TEMPLATES);
        const city = pick(rng, CITIES);
        const name = pick(rng, tpl.names)
            .replace('{n}', String(randomInt(rng, 2, 20)))
            .replace('{city}', city);
        const value = roundTo(Math.exp(Math.log(tpl.min) + rng() * (Math.log(tpl.max) - Math.log(tpl.min))), 100_000);
        const startDate = fromDayNumber(from + Math.floor(rng() * 790));
        const duration =
            tpl.type === 'Planning' ? randomInt(rng, 60, 240) : Math.min(300, Math.max(1, Math.round(value / 8_000_000) + randomInt(rng, 0, 20)));
        const deadline = addDays(startDate, duration);
        const started = startDate <= today;
        const roll = rng();
        let tender: TenderStatus;
        let stage: Stage;
        let physical = 0;

        if (!started && roll < 0.65) {
            tender = roll < 0.3 ? 'prospect' : 'bidding';
            stage = tender === 'prospect' ? (rng() < 0.6 ? 0 : 1) : 2;
        } else if (started && roll < 0.1) {
            tender = 'lost';
            stage = 2;
        } else if (started && roll < 0.18) {
            // Stale prospects that never moved, as in any real register.
            tender = 'prospect';
            stage = rng() < 0.7 ? 0 : 1;
        } else if (started && roll < 0.24) {
            tender = 'bidding';
            stage = 2;
        } else {
            tender = 'won';
            const elapsed = started ? Math.min(1, (dayNumber(today) - dayNumber(startDate) + 1) / (duration + 1)) : 0;
            // Most jobs track the plan; some lag behind it and run late.
            const lag = rng() < 0.25 ? 0.3 + rng() * 0.4 : rng() * 0.08;
            physical = elapsed >= 1 && lag < 0.1 ? 100 : Math.max(0, Math.min(99, Math.round((elapsed - lag) * 100)));
            const sinceEnd = dayNumber(today) - dayNumber(deadline);
            stage = physical >= 100 ? (sinceEnd > 120 ? 7 : sinceEnd > 30 ? 6 : 5) : physical > 0 ? 4 : 3;
        }

        const ppnIncluded = rng() < 0.8;
        const base = ppnIncluded ? Math.round((value * 100) / 111) : value;
        const budgetRatio = 0.7 + rng() * 0.22;
        const overrun = rng() < 0.2 ? 1.05 + rng() * 0.2 : 0.85 + rng() * 0.15;
        const budget: BudgetItem[] =
            tender === 'won' || tender === 'bidding' || rng() < 0.3
                ? COST_SPLIT[tpl.type].map(([category, description, share], j) => {
                      const projected = roundTo(base * budgetRatio * share, 50_000);

                      const realized = tender === 'won' && physical > 0 ? roundTo((projected * physical * overrun) / 100, 50_000) : 0;

                      return { id: `b${j + 1}`, category, description, projected, realized };
                  })
                : [];
        const paidUpTo =
            tender !== 'won'
                ? 0
                : stage === 7 && rng() < 0.75
                  ? 4
                  : physical >= 100 && rng() < 0.7
                    ? 3
                    : physical >= 50 && rng() < 0.85
                      ? 2
                      : stage >= 4
                        ? 1
                        : 0;
        const joint = !tpl.bank && rng() < 0.35;

        projects.push({
            id: `c${String(i + 1).padStart(3, '0')}`,
            name,
            client: tpl.bank ? `Bank Nusa Contoh, ${city} branch` : pick(rng, CORPORATE),
            region: tpl.bank ? (BANK_AREA[city] ?? 'Area 10') : PROVINCES[city],
            marketing: pick(rng, MARKETING),
            workType: tender === 'prospect' && rng() < 0.4 ? null : tpl.type,
            year: Number(startDate.slice(0, 4)),
            tender,
            stage,
            spkDate: tender === 'won' ? addDays(startDate, -randomInt(rng, 0, 14)) : null,
            physical,
            contractValue: value,
            includesPpn: ppnIncluded,
            ppnPercent: 11,
            pphPercent: tpl.type === 'Planning' ? 3.5 : 2.65,
            cooperation: joint ? 'joint' : 'own',
            ourShare: joint ? pick(rng, [30, 40, 50, 60]) : 100,
            startDate,
            deadline,
            budget,
            terms: standardTerms(paidUpTo),
        });
    }

    return projects;
}

/** The demo's data: the six detailed projects plus the generated register. */
export function seedPortfolio(today: string): Project[] {
    return [...seedProjects(), ...generateProjects(today)];
}
