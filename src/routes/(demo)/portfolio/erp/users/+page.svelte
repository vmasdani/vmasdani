<script lang="ts">
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { Input } from '#lib/components/ui/input/index.ts';
    import { Select } from '#lib/components/ui/select/index.ts';
    import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '#lib/components/ui/table/index.ts';
    import { extUser, openStepsByUser, ORG_DEPARTMENTS } from '#lib/portfolio/epc.ts';
    import { epc } from '#lib/portfolio/epc-store.svelte.ts';
    import { CrownIcon } from 'phosphor-svelte';

    let query = $state('');
    let dept = $state('all');
    let selectedId = $state<number | null>(null);
    const deptItems = [{ value: 'all', label: 'All departments' }, ...ORG_DEPARTMENTS.map((d) => ({ value: d.id, label: d.name }))];
    const load = $derived(openStepsByUser(epc.data.jobs));
    const users = $derived(
        epc.data.users.filter(
            (u) =>
                (dept === 'all' || u.departmentId === dept) &&
                `${u.name} ${u.username} ${u.jobTitle} ${u.roles.join(' ')}`.toLowerCase().includes(query.toLowerCase()),
        ),
    );
    const selected = $derived(epc.data.users.find((u) => u.id === selectedId));
    const deptName = (id: string) => ORG_DEPARTMENTS.find((d) => d.id === id)?.name ?? id;
    const userName = (id: number | null) => epc.data.users.find((u) => u.id === id)?.name ?? '—';
    const maxLoad = $derived(Math.max(1, ...load.values()));
</script>

<div class="grid gap-4 xl:grid-cols-[1fr_24rem]">
    <Card>
        <CardHeader>
            <CardTitle>User directory</CardTitle>
            <CardDescription>Users, departments and roles from the auth server; open steps are counted across all jobs.</CardDescription>
        </CardHeader>
        <CardContent class="space-y-3">
            <div class="flex flex-wrap gap-2">
                <Input bind:value={query} placeholder="Search name, title or role" class="max-w-xs" aria-label="Search users" />
                <Select bind:value={dept} items={deptItems} class="w-48" aria-label="Department" />
            </div>
            <div class="overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Department</TableHead>
                            <TableHead>Roles</TableHead>
                            <TableHead class="w-36">Open steps</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {#each users as user (user.id)}
                            {@const open = load.get(user.id) ?? 0}
                            <TableRow class="cursor-pointer {user.id === selectedId ? 'bg-primary/10' : ''}" onclick={() => (selectedId = user.id)}>
                                <TableCell>
                                    <span class="flex items-center gap-1 font-medium">
                                        {user.name}
                                        {#if user.isHead}<CrownIcon class="size-3.5 text-primary" aria-label="Department head" />{/if}
                                        {#if user.isSubcon}<Badge variant="outline" class="ml-1">subcon</Badge>{/if}
                                    </span>
                                    <span class="text-xs text-muted-foreground">{user.jobTitle}</span>
                                </TableCell>
                                <TableCell class="text-muted-foreground">{deptName(user.departmentId)}</TableCell>
                                <TableCell>
                                    <div class="flex flex-wrap gap-1">
                                        {#each user.roles as role (role)}<Badge variant="secondary">{role}</Badge>{/each}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <div class="flex items-center gap-2">
                                        <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                                            <div class="h-full rounded-full bg-primary" style="width: {(open / maxLoad) * 100}%"></div>
                                        </div>
                                        <span class="w-6 text-right text-xs tabular-nums">{open}</span>
                                    </div>
                                </TableCell>
                            </TableRow>
                        {/each}
                    </TableBody>
                </Table>
            </div>
        </CardContent>
    </Card>

    <Card class="self-start">
        <CardHeader>
            <CardTitle>{selected ? selected.name : 'API record'}</CardTitle>
            <CardDescription>
                {selected
                    ? `Reports to ${userName(selected.reportToId)}`
                    : 'Pick a user to see the record an /ext-users style endpoint would return to the other apps.'}
            </CardDescription>
        </CardHeader>
        <CardContent class="space-y-3">
            {#if selected}
                <pre class="max-h-96 overflow-auto rounded-xl bg-muted p-3 font-mono text-xs">{JSON.stringify(extUser(selected), null, 2)}</pre>
                <Button
                    size="sm"
                    variant="outline"
                    onclick={() => (epc.data.actingUserId = selected.id)}
                    disabled={epc.data.actingUserId === selected.id}
                >
                    {epc.data.actingUserId === selected.id ? 'Acting as this user' : 'Act as this user'}
                </Button>
            {/if}
        </CardContent>
    </Card>
</div>
