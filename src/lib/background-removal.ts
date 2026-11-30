/**
 * Helpers for the Background Remover tool. The actual inference runs in the
 * browser via @imgly/background-removal, which is imported at runtime from
 * jsDelivr (not bundled, not an npm dependency), so this module stays
 * framework-free and node-testable. It only knows about model metadata,
 * config and where to load the library from.
 */

import { MODEL_URLS } from '#lib/model-cdn.ts';

export type BackgroundRemovalModel = 'isnet_fp16' | 'isnet_quint8';

export interface BackgroundRemovalModelOption {
    value: BackgroundRemovalModel;
    label: string;
    description: string;
    sizeLabel: string;
}

/**
 * Both models are ISNet variants. fp16 is the higher-quality default, quint8
 * is roughly half the download for slightly rougher edges.
 */
export const BACKGROUND_REMOVAL_MODELS: BackgroundRemovalModelOption[] = [
    {
        value: 'isnet_fp16',
        label: 'High quality',
        description: 'Best edges, larger one-time download.',
        sizeLabel: '~84 MB',
    },
    {
        value: 'isnet_quint8',
        label: 'Faster download',
        description: 'Quantised model, nearly as good, roughly half the size.',
        sizeLabel: '~42 MB',
    },
];

/**
 * Model chunks and the WASM runtime come straight from IMG.LY's CDN, pinned to
 * the installed package version. The library builds request URLs with
 * `new URL(chunk, publicPath)`, so this must stay absolute.
 */
export function backgroundRemovalPublicPath(): string {
    return MODEL_URLS.backgroundRemovalPublicPath;
}

/** Reject absurd uploads before the model has to crunch them. */
export const MAX_IMAGE_BYTES = 25 * 1024 * 1024;

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif', 'image/bmp'];

export function isSupportedImageType(type: string): boolean {
    return ALLOWED_TYPES.includes(type.toLowerCase());
}

/**
 * Validate a picked file. Returns an error message, or null when it can be
 * handed to the model.
 */
export function validateImageFile(file: { type: string; size: number }): string | null {
    if (!isSupportedImageType(file.type)) {
        return 'That file type is not supported. Use a PNG, JPEG, WebP, AVIF, GIF or BMP image.';
    }

    if (file.size > MAX_IMAGE_BYTES) {
        return `That image is larger than ${Math.round(MAX_IMAGE_BYTES / 1024 / 1024)} MB. Please use a smaller one.`;
    }

    return null;
}

export { formatBytes } from '#lib/format.ts';

export type BackgroundRemovalConfig = ReturnType<typeof backgroundRemovalConfig>;

/** The slice of the @imgly/background-removal API the tools use. */
export interface BackgroundRemovalModule {
    removeBackground: (image: Blob, config?: BackgroundRemovalConfig) => Promise<Blob>;
}

/** Import the library from its upstream CDN (browser only). */
export function loadBackgroundRemoval(): Promise<BackgroundRemovalModule> {
    return import(/* @vite-ignore */ MODEL_URLS.backgroundRemovalModule) as Promise<BackgroundRemovalModule>;
}

/**
 * Build the config passed to removeBackground(). Purely a factory so the model
 * choice and the upstream asset path live in one place.
 */
export function backgroundRemovalConfig(model: BackgroundRemovalModel = 'isnet_fp16'): {
    publicPath: string;
    model: BackgroundRemovalModel;
    device: 'cpu';
    output: { format: 'image/png' };
    progress?: (key: string, current: number, total: number) => void;
} {
    return {
        publicPath: backgroundRemovalPublicPath(),
        model,
        device: 'cpu',
        output: {
            format: 'image/png',
        },
    };
}

/** Strip the extension so the cutout reuses the original filename. */
export function resultFileName(originalName: string): string {
    const base = originalName.replace(/\.[^/.]+$/, '');

    return `${base || 'image'}-transparent.png`;
}
