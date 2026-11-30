<script lang="ts" module>
    import { cva, type VariantProps } from 'class-variance-authority';

    export const alertVariants = cva(
        "group/alert relative grid w-full gap-0.5 rounded-none border px-2.5 py-2 text-left text-xs has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 *:[svg]:row-span-2 *:[svg]:translate-y-0 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4",
        {
            variants: {
                variant: {
                    default: 'bg-card text-card-foreground',
                    success:
                        'border-green-600/40 bg-green-50 text-green-700 *:data-[slot=alert-description]:text-green-700/90 *:[svg]:text-green-600 dark:border-green-500/40 dark:bg-green-950/40 dark:text-green-400 dark:*:data-[slot=alert-description]:text-green-400/90 dark:*:[svg]:text-green-500',
                    destructive: 'bg-card text-destructive *:data-[slot=alert-description]:text-destructive/90 *:[svg]:text-current',
                },
            },
            defaultVariants: { variant: 'default' },
        },
    );

    export type AlertVariant = NonNullable<VariantProps<typeof alertVariants>['variant']>;
</script>

<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import type { HTMLAttributes } from 'svelte/elements';

    let { class: className, variant = 'default', children, ...rest }: HTMLAttributes<HTMLDivElement> & { variant?: AlertVariant } = $props();
</script>

<div data-slot="alert" role="alert" class={cn(alertVariants({ variant }), className)} {...rest}>
    {@render children?.()}
</div>
