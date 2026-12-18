<script lang="ts">
    import { sparklinePath } from '#lib/portfolio/iot.ts';

    interface Props {
        values: number[];
        width?: number;
        height?: number;
        label: string;
    }

    /** Tiny SVG line chart in the current accent colour. */
    let { values, width = 240, height = 48, label }: Props = $props();

    const path = $derived(sparklinePath(values, width, height));
</script>

<svg viewBox="0 0 {width} {height}" class="h-12 w-full text-primary" preserveAspectRatio="none" role="img" aria-label={label}>
    <path
        d={path}
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        vector-effect="non-scaling-stroke"
        stroke-linejoin="round"
        stroke-linecap="round"
    />
</svg>
