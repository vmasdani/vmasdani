import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';

export { default as DropdownMenuCheckboxItem } from './dropdown-menu-checkbox-item.svelte';
export { default as DropdownMenuContent } from './dropdown-menu-content.svelte';
export { default as DropdownMenuItem } from './dropdown-menu-item.svelte';
export { default as DropdownMenuLabel } from './dropdown-menu-label.svelte';
export { default as DropdownMenuSeparator } from './dropdown-menu-separator.svelte';

export const DropdownMenu = DropdownMenuPrimitive.Root;
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
