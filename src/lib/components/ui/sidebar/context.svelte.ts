import { getContext, setContext } from 'svelte';
import { MediaQuery } from 'svelte/reactivity';

const SIDEBAR_COOKIE_NAME = 'sidebar_state';
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
const KEY = Symbol('sidebar');

export const SIDEBAR_WIDTH = '16rem';
export const SIDEBAR_WIDTH_MOBILE = '18rem';
export const SIDEBAR_WIDTH_ICON = '3rem';
export const SIDEBAR_KEYBOARD_SHORTCUT = 'b';

/** Open/collapsed state shared by every sidebar part. Prerendered as desktop + expanded. */
export class SidebarState {
    open = $state(true);
    openMobile = $state(false);
    readonly #mobile = new MediaQuery('max-width: 767px', false);

    get isMobile(): boolean {
        return this.#mobile.current;
    }

    get state(): 'expanded' | 'collapsed' {
        return this.open ? 'expanded' : 'collapsed';
    }

    setOpen(value: boolean): void {
        this.open = value;
        document.cookie = `${SIDEBAR_COOKIE_NAME}=${value}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
    }

    toggle(): void {
        if (this.isMobile) {
            this.openMobile = !this.openMobile;
        } else {
            this.setOpen(!this.open);
        }
    }
}

export function setSidebar(): SidebarState {
    return setContext(KEY, new SidebarState());
}

export function useSidebar(): SidebarState {
    const sidebar = getContext<SidebarState | undefined>(KEY);

    if (!sidebar) {
        throw new Error('useSidebar must be used within a SidebarProvider.');
    }

    return sidebar;
}
