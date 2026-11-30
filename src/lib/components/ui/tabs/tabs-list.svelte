<script lang="ts" module>
    import { cva, type VariantProps } from 'class-variance-authority';

    export const tabsListVariants = cva(
        'group/tabs-list inline-flex w-fit items-center justify-center rounded-none p-[3px] text-muted-foreground group-data-horizontal/tabs:h-8 group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=line]:rounded-none',
        {
            variants: { variant: { default: 'bg-muted', line: 'gap-1 bg-transparent' } },
            defaultVariants: { variant: 'default' },
        },
    );

    export type TabsListVariant = NonNullable<VariantProps<typeof tabsListVariants>['variant']>;
</script>

<script lang="ts">
    import { cn } from '#lib/utils.ts';
    import { Tabs as TabsPrimitive } from 'bits-ui';

    let { class: className, variant = 'default', ...rest }: TabsPrimitive.ListProps & { variant?: TabsListVariant } = $props();
</script>

<TabsPrimitive.List data-slot="tabs-list" data-variant={variant} class={cn(tabsListVariants({ variant }), className)} {...rest} />
