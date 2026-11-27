import type { Guide, GuideColumn, GuideItem, GuideTone } from '@/lib/blog';
import { cn } from '@/lib/utils';
import { CheckCircleIcon, WarningIcon, XCircleIcon, type Icon } from '@phosphor-icons/react';

interface ToneStyle {
    icon: Icon;
    header: string;
    badge: string;
    tip: string;
    note: string;
    border: string;
}

/** Green = always do, amber = depends on context, red = never do. Each tone has a dark-mode pair. */
const tones: Record<GuideTone, ToneStyle> = {
    do: {
        icon: CheckCircleIcon,
        header: 'bg-emerald-600 text-white dark:bg-emerald-700',
        badge: 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-emerald-950',
        tip: 'text-emerald-700 dark:text-emerald-400',
        note: 'border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40',
        border: 'border-emerald-600/30',
    },
    context: {
        icon: WarningIcon,
        header: 'bg-amber-500 text-amber-950 dark:bg-amber-600 dark:text-white',
        badge: 'bg-amber-500 text-amber-950 dark:bg-amber-400',
        tip: 'text-amber-700 dark:text-amber-400',
        note: 'border-amber-200 bg-amber-50 dark:border-amber-900 dark:bg-amber-950/40',
        border: 'border-amber-500/30',
    },
    dont: {
        icon: XCircleIcon,
        header: 'bg-rose-600 text-white dark:bg-rose-700',
        badge: 'bg-rose-600 text-white dark:bg-rose-500 dark:text-rose-950',
        tip: 'text-rose-700 dark:text-rose-400',
        note: 'border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40',
        border: 'border-rose-600/30',
    },
};

/** Poster-style infographic for a post that declares `guide:` in its front matter. */
export default function PostGuide({ guide }: { guide: Guide }) {
    return (
        <section aria-label={guide.title} className="bg-card space-y-6 rounded-2xl border p-4 shadow-xs sm:p-6">
            <header className="space-y-2 text-center">
                <h2 className="text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">{guide.title}</h2>
                <p className="text-muted-foreground text-sm sm:text-base">{guide.subtitle}</p>
            </header>

            <div className="grid gap-4 lg:grid-cols-3">
                {guide.columns.map((column) => (
                    <GuideColumnCard key={column.title} column={column} />
                ))}
            </div>

            {guide.mentalModel.length > 0 && (
                <div className="overflow-hidden rounded-xl border">
                    <h3 className="bg-foreground text-background px-4 py-2 text-center text-sm font-bold tracking-widest uppercase">
                        The mental model
                    </h3>
                    <ul className="divide-border grid divide-y sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-5 lg:divide-x">
                        {guide.mentalModel.map((point) => (
                            <li key={point.text} className="flex items-center gap-3 p-3 text-sm leading-snug">
                                <span aria-hidden className="shrink-0 text-2xl">
                                    {point.icon}
                                </span>
                                {point.text}
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <p className="text-center text-sm font-bold tracking-widest uppercase sm:text-base">{guide.motto}</p>
        </section>
    );
}

function GuideColumnCard({ column }: { column: GuideColumn }) {
    const tone = tones[column.tone] ?? tones.context;
    const ToneIcon = tone.icon;

    return (
        <div className={cn('flex flex-col overflow-hidden rounded-xl border-2', tone.border)}>
            <div className={cn('flex items-center gap-3 px-4 py-3', tone.header)}>
                <ToneIcon weight="fill" className="size-8 shrink-0" />
                <div>
                    <h3 className="text-lg leading-tight font-extrabold tracking-wide uppercase">{column.title}</h3>
                    <p className="text-sm opacity-90">{column.subtitle}</p>
                </div>
            </div>

            <ol className="divide-border flex-1 divide-y">
                {column.items.map((item, index) => (
                    <GuideItemRow key={item.title} item={item} number={index + 1} tone={tone} />
                ))}
            </ol>
        </div>
    );
}

function GuideItemRow({ item, number, tone }: { item: GuideItem; number: number; tone: ToneStyle }) {
    return (
        <li className="flex gap-3 p-4">
            <div className="flex shrink-0 flex-col items-center gap-2">
                <span className={cn('flex size-7 items-center justify-center rounded-full text-sm font-bold', tone.badge)}>{number}</span>
                <span aria-hidden className="text-3xl leading-none">
                    {item.icon}
                </span>
            </div>

            <div className="min-w-0 space-y-1.5 text-sm leading-snug">
                <h4 className="text-base font-bold">{item.title}</h4>
                <p className="text-muted-foreground">{item.body}</p>
                {item.emphasis && <p className="font-semibold">{item.emphasis}</p>}

                {item.points && item.points.length > 0 && (
                    <div>
                        {item.pointsLabel && <p className="font-semibold">{item.pointsLabel}</p>}
                        <ul
                            className={cn(
                                'text-muted-foreground grid list-disc gap-x-5 pl-4',
                                item.points.every((point) => point.length <= 18) && 'grid-cols-2',
                            )}
                        >
                            {item.points.map((point) => (
                                <li key={point}>{point}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {item.note && (
                    <div className={cn('rounded-md border p-2.5', tone.note)}>
                        <p className="font-semibold">{item.note.label}</p>
                        <p className="text-muted-foreground mt-0.5">{item.note.text}</p>
                    </div>
                )}

                {item.tip && <p className={cn('font-semibold italic', tone.tip)}>{item.tip}</p>}
            </div>
        </li>
    );
}
