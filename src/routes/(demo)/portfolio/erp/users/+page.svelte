<script lang="ts">
    import DataTable from '#lib/components/data-table.svelte';
    import { Badge } from '#lib/components/ui/badge/index.ts';
    import { Button } from '#lib/components/ui/button/index.ts';
    import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '#lib/components/ui/card/index.ts';
    import { renderSnippet } from '#lib/components/ui/data-table/index.ts';
    import { extUser, openStepsByUser, ORG_DEPARTMENTS, type User } from '#lib/portfolio/epc.ts';
    import { epc } from '#lib/portfolio/epc-store.svelte.ts';
    import { facetFilter } from '#lib/portfolio/table.ts';
    import type { ColumnDef } from '@tanstack/table-core';
    import { CrownIcon } from 'phosphor-svelte';

    let selectedId = $state<number | null>(null);
    const load = $derived(openStepsByUser(epc.data.jobs));
    const maxLoad = $derived(Math.max(1, ...load.values()));
    const selected = $derived(epc.data.users.find((u) => u.id === selectedId));
    const deptName = (id: string) => ORG_DEPARTMENTS.find((d) => d.id === id)?.name ?? id;
    const userName = (id: number | null) => epc.data.users.find((u) => u.id === id)?.name ?? '—';

    const roleOptions = () =>
        [...new Set(epc.data.users.flatMap((u) => u.roles))]
            .sort()
            .map((value) => ({ value, count: epc.data.users.filter((u) => u.roles.includes(value)).length }));

    const columns: ColumnDef<User>[] = [
        { id: 'id', accessorFn: (u) => u.id, header: 'ID', meta: { class: 'font-mono text-xs' } },
        { id: 'name', accessorFn: (u) => u.name, header: 'Name', enableHiding: false, cell: ({ row }) => renderSnippet(nameCell, row.original) },
        { id: 'username', accessorFn: (u) => u.username, header: 'Username', meta: { class: 'font-mono text-xs' } },
        { id: 'email', accessorFn: (u) => u.email, header: 'Email', meta: { class: 'text-xs' } },
        {
            id: 'department',
            accessorFn: (u) => deptName(u.departmentId),
            header: 'Department',
            filterFn: facetFilter,
            meta: { class: 'text-muted-foreground whitespace-nowrap' },
        },
        { id: 'title', accessorFn: (u) => u.jobTitle, header: 'Job title', filterFn: facetFilter, meta: { class: 'whitespace-nowrap' } },
        {
            id: 'roles',
            accessorFn: (u) => u.roles.join(', '),
            header: 'Roles',
            // Match a row when any of its roles is selected.
            filterFn: (row, _id, value: string[] | undefined) => !value?.length || row.original.roles.some((r) => value.includes(r)),
            cell: ({ row }) => renderSnippet(rolesCell, row.original.roles),
        },
        { id: 'type', accessorFn: (u) => (u.isHead ? 'Head' : u.isSubcon ? 'Subcon' : 'Staff'), header: 'Type', filterFn: facetFilter },
        {
            id: 'reportsTo',
            accessorFn: (u) => userName(u.reportToId),
            header: 'Reports to',
            meta: { class: 'text-muted-foreground whitespace-nowrap' },
        },
        {
            id: 'open',
            accessorFn: (u) => load.get(u.id) ?? 0,
            header: 'Open steps',
            cell: ({ getValue }) => renderSnippet(loadCell, getValue<number>()),
            meta: { class: 'w-36' },
        },
    ];
</script>

{#snippet nameCell(user: User)}
    <span class="flex items-center gap-1 font-medium whitespace-nowrap">
        {user.name}
        {#if user.isHead}<CrownIcon class="size-3.5 text-primary" aria-label="Department head" />{/if}
    </span>
{/snippet}

{#snippet rolesCell(list: string[])}
    <span class="flex flex-wrap gap-1">
        {#each list as role (role)}<Badge variant="secondary">{role}</Badge>{/each}
    </span>
{/snippet}

{#snippet loadCell(open: number)}
    <div class="flex items-center gap-2">
        <div class="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div class="h-full rounded-full bg-primary" style="width: {(open / maxLoad) * 100}%"></div>
        </div>
        <span class="w-6 text-right text-xs tabular-nums">{open}</span>
    </div>
{/snippet}

<div class="grid gap-4 2xl:grid-cols-[1fr_24rem]">
    <Card>
        <CardHeader>
            <CardTitle>User directory</CardTitle>
            <CardDescription>
                {epc.data.users.length} users with departments and roles from the auth server; open steps are counted across all jobs.
            </CardDescription>
        </CardHeader>
        <CardContent>
            <DataTable
                data={epc.data.users}
                {columns}
                facets={[
                    { column: 'department', title: 'Department', order: ORG_DEPARTMENTS.map((d) => d.name) },
                    { column: 'roles', title: 'Role', options: roleOptions },
                    { column: 'type', title: 'Type', order: ['Head', 'Staff', 'Subcon'] },
                ]}
                getRowId={(u) => String(u.id)}
                activeId={selectedId === null ? undefined : String(selectedId)}
                initialSorting={[{ id: 'open', desc: true }]}
                initialHidden={['id', 'username', 'email', 'reportsTo']}
                storageKey="erp-users"
                exportName="users"
                searchPlaceholder="Search name, title, role…"
                onrowclick={(u) => (selectedId = u.id)}
            />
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
