import { site } from '@/lib/site';
import { robotsTxt } from '@/lib/sitemap';

export function loader() {
    return new Response(robotsTxt(site.url), { headers: { 'Content-Type': 'text/plain; charset=UTF-8' } });
}
