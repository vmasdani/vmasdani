<script lang="ts">
    import '../app.css';

    let { children } = $props();

    /**
     * Bare root: the blog/utilities shell lives in (site)/+layout.svelte and
     * each portfolio demo app has its own shell in (demo)/portfolio/{slug}.
     */
</script>

{@render children()}
