import { site } from '@/lib/site';
import { useLocation } from 'react-router';

interface SeoProps {
    title: string;
    description: string;
    type?: 'website' | 'article';
    image?: string;
    publishedTime?: string;
    tags?: string[];
    jsonLd?: Record<string, unknown>;
}

/**
 * Central place for per-page meta tags. React 19 hoists <title>, <meta> and
 * <link> into <head>, and the pages are prerendered, so crawlers get them in
 * the static HTML. Site-wide defaults come from lib/site.ts.
 */
export default function Seo({ title, description, type = 'website', image, publishedTime, tags, jsonLd }: SeoProps) {
    const { pathname } = useLocation();

    const canonical = `${site.url}${pathname}`;
    const imagePath = image ?? site.image;
    const ogImage = imagePath.startsWith('http') ? imagePath : `${site.url}${imagePath}`;
    const fullTitle = `${title} - ${site.name}`;

    return (
        <>
            <title>{fullTitle}</title>
            <meta name="description" content={description} />
            <link rel="canonical" href={canonical} />

            <meta property="og:type" content={type} />
            <meta property="og:site_name" content={site.name} />
            <meta property="og:title" content={title} />
            <meta property="og:description" content={description} />
            <meta property="og:url" content={canonical} />
            <meta property="og:image" content={ogImage} />

            <meta name="twitter:card" content="summary_large_image" />
            <meta name="twitter:title" content={title} />
            <meta name="twitter:description" content={description} />
            <meta name="twitter:image" content={ogImage} />
            {site.twitter && <meta name="twitter:site" content={site.twitter} />}

            {type === 'article' && publishedTime && <meta property="article:published_time" content={publishedTime} />}
            {type === 'article' && tags?.map((tag) => <meta key={tag} property="article:tag" content={tag} />)}

            {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />}
        </>
    );
}
