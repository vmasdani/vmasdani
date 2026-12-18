<script lang="ts">
    import { goto } from '$app/navigation';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Sheet, SheetContent, SheetDescription, SheetTitle } from '#lib/components/ui/sheet/index.ts';
    import {
        cashPosition,
        contractBreakdown,
        dueLabel,
        dueStatus,
        durationDays,
        paymentStatus,
        STAGE_LABELS,
        TENDER_LABELS,
        type Project,
        type Stage,
    } from '#lib/portfolio/construction.ts';
    import { construction, todayIso } from '#lib/portfolio/construction-store.svelte.ts';
    import { formatRupiah } from '#lib/portfolio/money.ts';
    import { cn } from '#lib/utils.ts';
    import { Dialog } from 'bits-ui';
    import { CalculatorIcon, CaretLeftIcon, CaretRightIcon, PrinterIcon, ReceiptIcon, SignInIcon, XIcon } from 'phosphor-svelte';

    interface Props {
        open: boolean;
        /** Projects in the order the caller shows them, for previous / next. */
        order: Project[];
    }

    /** Side sheet with a project's register entry: stage, money, dates, and shortcuts to its pages. */
    let { open = $bindable(), order }: Props = $props();

    const today = todayIso();
    const project = $derived(construction.project);
    const b = $derived(contractBreakdown(project));
    const cash = $derived(cashPosition(project));
    const due = $derived(dueStatus(project, today));
    const index = $derived(order.findIndex((p) => p.id === project.id));
    const stages = Object.entries(STAGE_LABELS).map(([stage, label]) => ({ stage: Number(stage) as Stage, label }));

    function step(offset: number) {
        const next = order[index + offset];

        if (next) {
            construction.select(next.id);
        }
    }

    function go(section: string) {
        open = false;
        goto(`/portfolio/construction/${section}`);
    }

    function onkeydown(event: KeyboardEvent) {
        if (open && (event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !(event.target as HTMLElement).closest('input, textarea')) {
            step(event.key === 'ArrowLeft' ? -1 : 1);
        }
    }

    const rows = $derived<[string, string, string?][]>([
        ['Contract (as signed)', formatRupiah(project.contractValue)],
        ['Net after PPN & PPh', formatRupiah(b.base - b.pph)],
        ['Budget (RAB)', formatRupiah(b.projectedCost)],
        ['Realized cost', formatRupiah(b.realizedCost)],
        ['Budget variance', formatRupiah(b.projectedCost - b.realizedCost), b.projectedCost - b.realizedCost < 0 ? 'text-destructive' : ''],
        ['Projected profit (our share)', formatRupiah(b.ourProfit), b.ourProfit < 0 ? 'text-destructive' : 'text-primary'],
        ['Received', formatRupiah(cash.received)],
        ['Outstanding', formatRupiah(cash.outstanding)],
    ]);
</script>

<svelte:window {onkeydown} />

<Sheet bind:open>
    <SheetContent class="print-sheet w-full gap-0 overflow-y-auto text-sm sm:max-w-xl">
        <Dialog.Close
            class="no-print absolute top-4 right-4 rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Close"
        >
            <XIcon class="size-4" />
        </Dialog.Close>
        <div class="space-y-1 border-b p-5 pr-12">
            <p class="font-mono text-xs text-muted-foreground">{project.id.toUpperCase()} · {project.year}</p>
            <SheetTitle class="text-lg leading-snug font-semibold">{project.name}</SheetTitle>
            <SheetDescription class="text-muted-foreground">
                {project.client} · {project.region}{project.marketing ? ` · marketing: ${project.marketing}` : ''}
            </SheetDescription>
            <div class="flex flex-wrap gap-1.5 pt-1">
                <Badge variant={project.tender === 'won' ? 'default' : project.tender === 'lost' ? 'destructive' : 'secondary'}>
                    {TENDER_LABELS[project.tender]}
                </Badge>
                {#if project.workType}<Badge variant="outline">{project.workType}</Badge>{/if}
                <Badge variant="outline">{project.cooperation === 'joint' ? `Joint, our share ${project.ourShare}%` : 'Own project'}</Badge>
                {#if paymentStatus(project)}<Badge variant={paymentStatus(project) === 'paid' ? 'default' : 'secondary'}>
                        {paymentStatus(project) === 'paid' ? 'Paid' : 'Outstanding'}
                    </Badge>{/if}
                <Badge variant={due.kind === 'late' ? 'destructive' : 'outline'}>{dueLabel(due)}</Badge>
            </div>
        </div>

        <div class="space-y-5 p-5">
            <section class="space-y-2">
                <h3 class="text-xs font-medium text-muted-foreground">Stage {project.stage} of 7 · {project.physical}% physical progress</h3>
                <ol class="grid grid-cols-8 gap-1">
                    {#each stages as s (s.stage)}
                        <li title="{s.stage} · {s.label}" class={cn('h-2 rounded-full', s.stage <= project.stage ? 'bg-primary' : 'bg-muted')}></li>
                    {/each}
                </ol>
                <p class="font-medium">{STAGE_LABELS[project.stage]}</p>
            </section>

            <section class="grid grid-cols-3 gap-3 rounded-xl border p-3 text-xs">
                <div>
                    <p class="text-muted-foreground">Start</p>
                    <p class="font-medium tabular-nums">{project.startDate}</p>
                </div>
                <div>
                    <p class="text-muted-foreground">Planned end</p>
                    <p class="font-medium tabular-nums">{project.deadline}</p>
                </div>
                <div>
                    <p class="text-muted-foreground">Contract (SPK)</p>
                    <p class="font-medium tabular-nums">{project.spkDate ?? '—'}</p>
                </div>
                <div>
                    <p class="text-muted-foreground">Duration</p>
                    <p class="font-medium tabular-nums">{durationDays(project)} days</p>
                </div>
                <div>
                    <p class="text-muted-foreground">PPN</p>
                    <p class="font-medium">{project.ppnPercent}% {project.includesPpn ? 'included' : 'added'}</p>
                </div>
                <div>
                    <p class="text-muted-foreground">Final PPh</p>
                    <p class="font-medium">{String(project.pphPercent).replace('.', ',')}%</p>
                </div>
            </section>

            <dl class="divide-y rounded-xl border">
                {#each rows as [label, value, tone] (label)}
                    <div class="flex justify-between gap-3 px-3 py-2">
                        <dt class="text-muted-foreground">{label}</dt>
                        <dd class={cn('font-medium tabular-nums', tone)}>{value}</dd>
                    </div>
                {/each}
            </dl>

            <div class="no-print grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Button variant="outline" size="sm" onclick={() => go('projects')}><SignInIcon /> Open</Button>
                <Button variant="outline" size="sm" onclick={() => go('budget')}><CalculatorIcon /> Budget</Button>
                <Button variant="outline" size="sm" onclick={() => go('billing')}><ReceiptIcon /> Billing</Button>
                <Button variant="outline" size="sm" onclick={() => window.print()}><PrinterIcon /> Print</Button>
            </div>

            <div class="no-print flex items-center justify-between border-t pt-4 text-xs text-muted-foreground">
                <Button variant="ghost" size="sm" onclick={() => step(-1)} disabled={index <= 0}><CaretLeftIcon /> Previous</Button>
                <span>{index + 1} of {order.length} · <kbd class="font-mono">←</kbd> <kbd class="font-mono">→</kbd> keys</span>
                <Button variant="ghost" size="sm" onclick={() => step(1)} disabled={index < 0 || index >= order.length - 1}>
                    Next <CaretRightIcon />
                </Button>
            </div>
        </div>
    </SheetContent>
</Sheet>
