import Seo from '@/components/seo';
import { Button } from '@/components/ui/button';
import SiteLayout from '@/layouts/site-layout';
import { Link } from 'react-router';

/** Catch-all route. Prerendered to /404 and served as 404.html by the static assets Worker. */
export default function NotFound() {
    return (
        <SiteLayout>
            <Seo title="Page not found" description="This page does not exist." />

            <div className="space-y-4 py-16 text-center">
                <p className="text-6xl" aria-hidden>
                    🧭
                </p>
                <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
                <p className="text-muted-foreground">The page you are looking for does not exist or has moved.</p>
                <div className="flex justify-center gap-2">
                    <Button asChild>
                        <Link to="/">Home</Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link to="/tools">Utilities</Link>
                    </Button>
                </div>
            </div>
        </SiteLayout>
    );
}
