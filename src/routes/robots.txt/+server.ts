import { site } from '#lib/site.ts';
import { robotsTxt } from '#lib/sitemap.ts';

export const prerender = true;

export function GET() {
    return new Response(robotsTxt(site.url), { headers: { 'Content-Type': 'text/plain; charset=UTF-8' } });
}
