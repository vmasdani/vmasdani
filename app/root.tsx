import { initializeTheme } from '@/hooks/use-appearance';
import { useEffect } from 'react';
import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration } from 'react-router';
import type { Route } from './+types/root';
import stylesheet from './app.css?url';

export const links: Route.LinksFunction = () => [
    { rel: 'stylesheet', href: stylesheet },
    { rel: 'icon', href: '/logo.svg', type: 'image/svg+xml' },
    { rel: 'apple-touch-icon', href: '/logo.svg' },
    { rel: 'preconnect', href: 'https://fonts.bunny.net' },
    { rel: 'stylesheet', href: 'https://fonts.bunny.net/css?family=instrument-sans:400,500,600' },
];

/** Applies the saved light/dark choice before first paint so prerendered pages don't flash. */
const themeScript = `(function(){try{var a=localStorage.getItem('appearance')||'system';var d=a==='dark'||(a==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})();`;

export function Layout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <meta charSet="utf-8" />
                <meta name="viewport" content="width=device-width, initial-scale=1" />
                <meta name="author" content="Valian Masdani" />
                <meta name="robots" content="index, follow, max-image-preview:large" />
                <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />
                <meta name="theme-color" content="#0a0a0a" media="(prefers-color-scheme: dark)" />
                <script dangerouslySetInnerHTML={{ __html: themeScript }} />
                <Meta />
                <Links />
            </head>
            <body className="font-sans antialiased">
                {children}
                <ScrollRestoration />
                <Scripts />
            </body>
        </html>
    );
}

export default function App() {
    useEffect(() => initializeTheme(), []);

    return <Outlet />;
}

export function HydrateFallback() {
    return null;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
    const title = isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : 'Something went wrong';
    const detail = isRouteErrorResponse(error) ? error.data : error instanceof Error ? error.message : null;

    return (
        <main className="mx-auto max-w-xl space-y-3 p-8">
            <h1 className="text-2xl font-semibold">{title}</h1>
            {detail && <p className="text-muted-foreground text-sm">{String(detail)}</p>}
            <a href="/" className="text-primary text-sm underline-offset-4 hover:underline">
                Back home
            </a>
        </main>
    );
}
