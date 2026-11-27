import { index, route, type RouteConfig } from '@react-router/dev/routes';
import { readdirSync } from 'node:fs';

/** Every tool page file is routed at /tools/{slug}; the registry in lib/tools.ts holds its metadata. */
const toolSlugs = readdirSync(new URL('./pages/tools/', import.meta.url))
    .filter((file) => file.endsWith('.tsx') && file !== 'index.tsx')
    .map((file) => file.replace(/\.tsx$/, ''))
    .sort();

export default [
    index('pages/home.tsx'),
    route('blog', 'pages/blog/index.tsx'),
    route('blog/:slug', 'pages/blog/show.tsx'),
    route('tools', 'pages/tools/index.tsx'),
    ...toolSlugs.map((slug) => route(`tools/${slug}`, `pages/tools/${slug}.tsx`)),
    route('robots.txt', 'routes/robots.ts'),
    route('sitemap.xml', 'routes/sitemap-xml.ts'),
    route('sitemap.txt', 'routes/sitemap-txt.ts'),
    route('*', 'pages/not-found.tsx'),
] satisfies RouteConfig;
