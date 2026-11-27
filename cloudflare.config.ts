import { defineConfig, triggers } from 'cf/config';

/**
 * Assets-only Worker: build/client (the React Router prerender output) is
 * uploaded as static assets with no Worker script, so nothing runs per request.
 * Deployed with `cf deploy build/client` (see build.sh).
 *
 * Served through a route on the existing proxied apex record instead of a
 * custom domain, so the zone's DNS (A record, MX, wildcard) stays untouched
 * and mail at idcloudhost keeps working.
 */
export default defineConfig({
    accountId: '57c94818093a885c93b47cdc2a812856',
    worker: {
        name: 'vmasdani',
        compatibilityDate: '2026-11-28',
        assets: {
            htmlHandling: 'drop-trailing-slash',
            notFoundHandling: '404-page',
        },
        triggers: [triggers.fetch({ pattern: 'vmasdani.my.id/*', zone: 'vmasdani.my.id' })],
    },
});
