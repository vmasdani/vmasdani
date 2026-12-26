import type { Icon } from '#lib/tools.ts';
import {
    BankIcon,
    BellIcon,
    BuildingsIcon,
    CalculatorIcon,
    CashRegisterIcon,
    ChartBarHorizontalIcon,
    ChartBarIcon,
    ChartLineIcon,
    ChartPieSliceIcon,
    CircuitryIcon,
    ClipboardTextIcon,
    ClockIcon,
    CreditCardIcon,
    DropIcon,
    FactoryIcon,
    GaugeIcon,
    GearSixIcon,
    KanbanIcon,
    ListBulletsIcon,
    PackageIcon,
    QrCodeIcon,
    ReceiptIcon,
    ShoppingCartIcon,
    SquaresFourIcon,
    StorefrontIcon,
    TableIcon,
    TerminalIcon,
    UsersThreeIcon,
} from 'phosphor-svelte';

/**
 * Portfolio registry: the interactive demos (one route each under
 * /portfolio/{slug}) and the list of projects they represent. The home page,
 * /portfolio, the sidebar, the header title and the sitemap all read from here.
 */

export type DemoAccent = 'blue' | 'orange' | 'green' | 'red' | 'violet';

/** A page of a demo app, shown in its own sidebar. '' is the app's landing page. */
export interface DemoSection {
    slug: string;
    title: string;
    icon: Icon;
    /** Sidebar group label; sections without one go under "Menu". */
    group?: string;
}

export interface PortfolioDemo {
    slug: string;
    title: string;
    /** One line for cards. */
    tagline: string;
    description: string;
    icon: Icon;
    /** Colour theme of the demo (see [data-accent] in app.css). */
    accent: DemoAccent;
    /** Pages of the demo app, one route each under /portfolio/{slug}/{section}. */
    sections: DemoSection[];
}

export const portfolioDemos: PortfolioDemo[] = [
    {
        slug: 'erp',
        title: 'EPC ERP',
        tagline: 'Jobs, department progress, Gantt timeline, people and purchasing.',
        description:
            'ERP for an engineering, procurement and construction panel maker: jobs flow through department templates (PPC, engineering, procurement, fabrication, assembly, QC, installation) with weighted steps, deadlines, a department progress matrix, a Gantt timeline, a user directory, and purchasing with approvals and stock. Runs entirely in your browser with fake data.',
        icon: FactoryIcon,
        accent: 'blue',
        sections: [
            { slug: '', title: 'Overview', icon: ChartPieSliceIcon, group: 'Projects' },
            { slug: 'jobs', title: 'Jobs', icon: ClipboardTextIcon, group: 'Projects' },
            { slug: 'progress', title: 'Dept progress', icon: SquaresFourIcon, group: 'Projects' },
            { slug: 'timeline', title: 'Timeline', icon: ChartBarHorizontalIcon, group: 'Projects' },
            { slug: 'users', title: 'Users', icon: UsersThreeIcon, group: 'Organization' },
            { slug: 'purchasing', title: 'Purchasing', icon: ShoppingCartIcon, group: 'Supply chain' },
            { slug: 'inventory', title: 'Inventory', icon: PackageIcon, group: 'Supply chain' },
            { slug: 'production', title: 'Production', icon: GearSixIcon, group: 'Supply chain' },
            { slug: 'ledger', title: 'Stock ledger', icon: ListBulletsIcon, group: 'Supply chain' },
        ],
    },
    {
        slug: 'construction',
        title: 'Construction PPIC',
        tagline: 'Tender pipeline, contract tax, budget vs actual, billing terms.',
        description:
            'Project control for a contractor: a register of 150+ projects with search, filters and paging, tender pipeline, contract value with PPN and final PPh, projected vs realized budget, progress billing terms and a portfolio recap. Runs entirely in your browser with fake data.',
        icon: BuildingsIcon,
        accent: 'orange',
        sections: [
            { slug: '', title: 'Dashboard', icon: ChartBarIcon, group: 'Overview' },
            { slug: 'register', title: 'Project register', icon: TableIcon, group: 'Overview' },
            { slug: 'pipeline', title: 'Tender pipeline', icon: KanbanIcon, group: 'Overview' },
            { slug: 'projects', title: 'Project detail', icon: BuildingsIcon, group: 'Selected project' },
            { slug: 'budget', title: 'Budget', icon: CalculatorIcon, group: 'Selected project' },
            { slug: 'billing', title: 'Billing', icon: ReceiptIcon, group: 'Selected project' },
        ],
    },
    {
        slug: 'iot',
        title: 'Smart house IoT',
        tagline: 'Simulated sensors on an in-browser MQTT-style bus.',
        description:
            'A simulated house: temperature, humidity, soil moisture and power meters publishing to an MQTT-style topic bus, a garden valve with schedule, auto mode and manual override, threshold alerts and live charts. No hardware, no network.',
        icon: CircuitryIcon,
        accent: 'green',
        sections: [
            { slug: '', title: 'Dashboard', icon: GaugeIcon },
            { slug: 'garden', title: 'Garden valve', icon: DropIcon },
            { slug: 'alerts', title: 'Alerts', icon: BellIcon },
            { slug: 'log', title: 'Topic log', icon: TerminalIcon },
        ],
    },
    {
        slug: 'pos',
        title: 'Practical POS',
        tagline: 'Cart, PPN, cash change, shifts, 58 mm receipts. Works offline.',
        description:
            'A point of sale built for a small shop counter: product grid, cart, discount, PPN 11%, quick cash tenders and change, shift open and close with cash reconciliation, and a printable 58 mm receipt. Works offline.',
        icon: CashRegisterIcon,
        accent: 'red',
        sections: [
            { slug: '', title: 'Register', icon: CashRegisterIcon },
            { slug: 'shift', title: 'Shift', icon: ClockIcon },
            { slug: 'sales', title: 'Sales', icon: ReceiptIcon },
        ],
    },
    {
        slug: 'payments',
        title: 'Payment gateway',
        tagline: 'Merchant aggregator: transactions, fees, settlement, QR checkout.',
        description:
            'A merchant aggregator dashboard: merchants, a transaction list with filters, per-method fees, D+1 settlement batches and a QRIS-style checkout page with a countdown. All transactions are fake and the QR code cannot be paid.',
        icon: CreditCardIcon,
        accent: 'violet',
        sections: [
            { slug: '', title: 'Dashboard', icon: ChartLineIcon },
            { slug: 'transactions', title: 'Transactions', icon: ListBulletsIcon },
            { slug: 'settlement', title: 'Settlement', icon: BankIcon },
            { slug: 'merchants', title: 'Merchants', icon: StorefrontIcon },
            { slug: 'checkout', title: 'QR checkout', icon: QrCodeIcon },
        ],
    },
];

export type ProjectCategory = 'ERP' | 'IoT' | 'POS' | 'Payments' | 'Infra' | 'AI' | 'Games';

export const projectCategories: ProjectCategory[] = ['ERP', 'IoT', 'POS', 'Payments', 'Infra', 'AI', 'Games'];

export interface PortfolioProject {
    title: string;
    category: ProjectCategory;
    summary: string;
    stack: string[];
    /** Public repositories only. */
    repos: { label: string; href: string }[];
    /** Client work under NDA: described generically, no code or names. */
    nda: boolean;
    /** Slug of the demo that represents it. */
    demo?: string;
    year: number;
}

const gh = (path: string) => ({ label: path, href: `https://github.com/${path}` });

export const portfolioProjects: PortfolioProject[] = [
    {
        title: 'Construction project control (PPIC)',
        category: 'ERP',
        summary:
            'Tenders, contracts, budget plans vs realization, cash flow, billing terms, memos with approvals and document generation for a contractor. Later ported to Cloudflare Workers.',
        stack: ['Laravel', 'Vue 3', 'shadcn-vue', 'Hono', 'Drizzle', 'D1'],
        repos: [],
        nda: true,
        demo: 'construction',
        year: 2026,
    },
    {
        title: 'Manufacturing ERP suite',
        category: 'ERP',
        summary:
            'Production planning and control for an EPC panel maker: jobs, department templates with weighted steps, department progress and deadlines, timelines, plus meetings, CRM and a shared auth server with a user API behind one API gateway, and an AI rescheduling board for machines and operators.',
        stack: ['Microservices', 'API gateway', 'Docker', 'PostgreSQL'],
        repos: [],
        nda: true,
        demo: 'erp',
        year: 2025,
    },
    {
        title: 'Engineering document repository',
        category: 'ERP',
        summary: 'Drive-like file repository with full revision history, compare and restore, used by engineers and by AI agents through an API key.',
        stack: ['Bun', 'Drizzle', 'React'],
        repos: [],
        nda: true,
        year: 2026,
    },
    {
        title: 'Generic approval & store management',
        category: 'ERP',
        summary: 'Multi-step approval workflow and store/inventory management apps.',
        stack: ['Laravel', 'PHP 8', 'Vue'],
        repos: [gh('vmasdani/generic-approval'), gh('vmasdani/storeman')],
        nda: false,
        demo: 'erp',
        year: 2024,
    },
    {
        title: 'Summer: BOM list manager',
        category: 'ERP',
        summary: 'Bill-of-materials calculator that saves into browser storage. The first browser-only app in this list.',
        stack: ['Svelte', 'Tailwind', 'idb-keyval', 'Elm (v1)'],
        repos: [gh('vmasdani/summer2'), gh('vmasdani/summer')],
        nda: false,
        demo: 'erp',
        year: 2021,
    },
    {
        title: 'HouseOS (formerly TWIoT)',
        category: 'IoT',
        summary:
            'A cheap, robust operating system for a house: edge relay, energy monitor, telemetry queue, CCTV recording and a smart garden valve.',
        stack: ['Rust', 'Elm', 'Orange Pi', 'ESP32', 'Bun'],
        repos: [gh('vmasdani/house-os'), gh('vmasdani/twiot-gateway'), gh('vmasdani/twiot-smart-garden-valve')],
        nda: false,
        demo: 'iot',
        year: 2026,
    },
    {
        title: 'Containment monitoring system',
        category: 'IoT',
        summary: 'Real-time monitoring and access control for data-center containment: sensors over MQTT, middleware, alerts and dashboards.',
        stack: ['.NET', 'MQTT', 'systemd', 'Web dashboard'],
        repos: [],
        nda: true,
        demo: 'iot',
        year: 2025,
    },
    {
        title: 'Orange Pi water valve & weather station',
        category: 'IoT',
        summary: 'Scheduled irrigation valves on Orange Pi, an MQTT weather station and an MQTT broker that runs on shared hosting.',
        stack: ['C', 'Node.js', 'Python', 'MQTT', 'Firebase'],
        repos: [
            gh('vmasdani/valve_service'),
            gh('vmasdani/valve_node'),
            gh('vmasdani/weather-station-firebase-mqtt'),
            gh('vmasdani/aedes-shared-host-broker'),
        ],
        nda: false,
        demo: 'iot',
        year: 2020,
    },
    {
        title: 'Pawfinder: LoRa pet tracker',
        category: 'IoT',
        summary: 'LoRa-based pet tracker, final project of a national digital talent program.',
        stack: ['LoRa', 'Arduino'],
        repos: [gh('vmasdani/pawfinder')],
        nda: false,
        year: 2019,
    },
    {
        title: 'OpenLaundry',
        category: 'POS',
        summary: 'Open-source laundry POS for phones and tablets, with a desktop app and a sync/backup backend so several devices share data.',
        stack: ['Flutter', 'Rust', 'Electron', 'Svelte', 'Tailwind'],
        repos: [gh('vmasdani/openlaundry'), gh('vmasdani/openlaundry-backend'), gh('vmasdani/openlaundry-desktop')],
        nda: false,
        demo: 'pos',
        year: 2024,
    },
    {
        title: 'Cozy PoS & PoSer',
        category: 'POS',
        summary: 'Point of sale and inventory, rewritten across stacks to compare them; PoSer adds a tablet app and a type-safe PHP 8 backend.',
        stack: ['Go', 'Deno', 'Vue 3', 'Elm', 'Flutter', 'Lumen'],
        repos: [gh('vmasdani/cozypos'), gh('vmasdani/poser')],
        nda: false,
        demo: 'pos',
        year: 2021,
    },
    {
        title: 'Laundromat web & thermal printing',
        category: 'POS',
        summary: 'Web laundromat management on SQLite and a deep-link bridge that prints receipts on Bluetooth thermal printers.',
        stack: ['C#', 'Vue', 'SQLite', 'C++'],
        repos: [gh('vmasdani/laundromat-web'), gh('vmasdani/laundryprojectprinter-deeplink')],
        nda: false,
        demo: 'pos',
        year: 2023,
    },
    {
        title: 'Payment gateway & merchant aggregator',
        category: 'Payments',
        summary: 'Merchant onboarding, QR and virtual account payments, callbacks, fees, settlement and reconciliation dashboards.',
        stack: ['Microservices', 'Docker', 'PostgreSQL'],
        repos: [],
        nda: true,
        demo: 'payments',
        year: 2026,
    },
    {
        title: 'Bank API integration',
        category: 'Payments',
        summary: 'Balance inquiry, statements and transfers against a corporate banking API, with request signing.',
        stack: ['.NET'],
        repos: [],
        nda: true,
        demo: 'payments',
        year: 2025,
    },
    {
        title: 'workerd gateway & self-hosted auth',
        category: 'Infra',
        summary: 'A gateway that load-balances self-hosted workerd instances, and auth options that run on Cloudflare Workers.',
        stack: ['TypeScript', 'workerd', 'Cloudflare Workers'],
        repos: [gh('vmasdani/workerd-gateway'), gh('vmasdani/cfworker-selfhost-auth')],
        nda: false,
        year: 2026,
    },
    {
        title: 'xrdp tuning for a $10 dev machine',
        category: 'Infra',
        summary: 'Low-latency remote desktop from an old Android tablet to a GPU-less budget VPS.',
        stack: ['Shell', 'xrdp', 'KDE Plasma'],
        repos: [gh('vmasdani/xrdp-tune')],
        nda: false,
        year: 2026,
    },
    {
        title: 'On-device AI utilities (this site)',
        category: 'AI',
        summary: 'Background removal, OCR, face blur, barcode and licence plate reading, all in the browser with WASM models.',
        stack: ['SvelteKit', 'ONNX Runtime', 'MediaPipe', 'Tesseract'],
        repos: [gh('vmasdani/vmasdani')],
        nda: false,
        year: 2026,
    },
    {
        title: 'Edge vision & Indonesian speech',
        category: 'AI',
        summary: 'Object detection on a Hailo accelerator and wav2vec fine-tuning for Indonesian speech recognition.',
        stack: ['Python', 'Hailo', 'YOLO', 'wav2vec 2.0'],
        repos: [gh('vmasdani/hailo-detect'), gh('valiangspe/wav2vec-indonesia')],
        nda: false,
        year: 2026,
    },
    {
        title: 'Touring Fun',
        category: 'Games',
        summary:
            'Motorcycle touring game in the browser: eight Indonesian regions joined by tunnels and ferries, a generated Jakarta, three circuits, traffic with turn signals, and a time of day that runs from morning to night.',
        stack: ['three.js', 'JavaScript', 'Python'],
        repos: [gh('vmasdani/touring-fun')],
        nda: false,
        year: 2026,
    },
    {
        title: '911 Hero',
        category: 'Games',
        summary: 'A superhero dispatcher game.',
        stack: ['TypeScript'],
        repos: [gh('vmasdani/911-hero')],
        nda: false,
        year: 2026,
    },
];

export interface FeaturedProject {
    title: string;
    summary: string;
    stack: string[];
    /** A GitHub repository, or a path on this site when `play` is set. */
    href: string;
    /**
     * Runs on this site as static files outside the SvelteKit routes (copied
     * into build/ by build.sh), so the link must not be crawled or routed.
     */
    play?: boolean;
    /** The GitHub repository of a project whose `href` is not its repository. Shown as a second link below the card. */
    source?: string;
    image: string;
    imageAlt: string;
}

/** Featured on the home page and on /portfolio, in this order. */
export const featuredProjects: FeaturedProject[] = [
    {
        title: 'Touring Fun',
        summary:
            'A free motorcycle touring game that runs in your browser: twisty Indonesian roads from Puncak to Lombok, Jakarta at night, three circuits, traffic and a full day and night. Plain three.js with no build step. Best on a desktop with a keyboard or a gamepad.',
        stack: ['three.js', 'JavaScript', 'WebGL'],
        href: '/touring-fun',
        play: true,
        source: 'https://github.com/vmasdani/touring-fun',
        image: '/portfolio/touring-fun.webp',
        imageAlt: 'A rider on a sport bike passes the Puncak Pass rest stop at dusk, the headlamp lighting the road',
    },
    {
        title: 'KOTOR × DMC',
        summary:
            'Unofficial, non-commercial fan mod: play as Revan with Devil May Cry movesets against Knights of the Old Republic enemies, in your browser on three.js. Only code and conversion tools are shared; game content is built locally from your own copies.',
        stack: ['three.js', 'JavaScript', 'Python'],
        href: 'https://github.com/vmasdani/kotor-dmc',
        image: '/portfolio/kotor-dmc.webp',
        imageAlt: "Revan facing Darth Malak on the Star Forge with Vergil's Force Edge style: purple and blue sabers",
    },
];

export function demoPath(slug: string, section = ''): string {
    return section === '' ? `/portfolio/${slug}` : `/portfolio/${slug}/${section}`;
}

export function demoForPath(path: string): PortfolioDemo | undefined {
    const match = /^\/portfolio\/([^/?#]+)/.exec(path);

    return match ? portfolioDemos.find((demo) => demo.slug === match[1]) : undefined;
}

/** The demo section a path points at ('' = landing page), or undefined. */
export function sectionForPath(demo: PortfolioDemo, path: string): DemoSection | undefined {
    const rest = path.replace(/\/$/, '').slice(`/portfolio/${demo.slug}`.length).replace(/^\//, '');

    return demo.sections.find((section) => section.slug === rest);
}
