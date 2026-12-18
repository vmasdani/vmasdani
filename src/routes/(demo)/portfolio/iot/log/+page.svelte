<script lang="ts">
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { iot } from '#lib/portfolio/iot-store.svelte.ts';
</script>

<Card>
    <CardHeader>
        <CardTitle>Topic log</CardTitle>
        <CardDescription>
            Everything on the in-memory broker, subscribed with the <code>#</code> wildcard. Valve commands and alerts travel the same bus.
        </CardDescription>
    </CardHeader>
    <CardContent>
        <div class="max-h-[60vh] overflow-y-auto rounded-xl bg-muted/50 p-4 font-mono text-xs leading-relaxed">
            {#each iot.log as message, index (index)}
                <p class="truncate">
                    <span class="text-muted-foreground">{new Date(message.at).toLocaleTimeString('en-GB')}</span>
                    <span class="text-primary">{message.topic}</span>
                    {message.payload}{message.retain ? ' [retained]' : ''}
                </p>
            {/each}
        </div>
    </CardContent>
</Card>
