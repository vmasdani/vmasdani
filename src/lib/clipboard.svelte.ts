/**
 * Copy text to the clipboard with a short "copied" confirmation window.
 * Falls back to a hidden textarea for browsers/contexts without the async
 * clipboard API (e.g. non-secure origins). Browser-only: call copy() from
 * event handlers.
 */
export class Clipboard {
    copied = $state(false);

    #timer: ReturnType<typeof setTimeout> | null = null;
    readonly #resetAfter: number;

    constructor(resetAfter = 1500) {
        this.#resetAfter = resetAfter;
    }

    async copy(text: string): Promise<boolean> {
        if (text === '') {
            return false;
        }

        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(text);
            } else {
                fallbackCopy(text);
            }

            this.copied = true;

            if (this.#timer !== null) {
                clearTimeout(this.#timer);
            }

            this.#timer = setTimeout(() => (this.copied = false), this.#resetAfter);

            return true;
        } catch {
            return false;
        }
    }
}

function fallbackCopy(text: string): void {
    const element = document.createElement('textarea');

    element.value = text;
    element.setAttribute('readonly', '');
    element.style.position = 'fixed';
    element.style.opacity = '0';

    document.body.appendChild(element);
    element.select();
    document.execCommand('copy');
    document.body.removeChild(element);
}
