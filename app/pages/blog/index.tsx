import Seo from '@/components/seo';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import SiteLayout from '@/layouts/site-layout';
import { filterPosts, toSummary } from '@/lib/blog';
import { getPosts } from '@/lib/posts.server';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { FormEvent, useState } from 'react';
import { Link, useLoaderData, useSearchParams } from 'react-router';

/** Every published post summary; filtering happens in the browser via ?q=. */
export async function loader() {
    return { posts: (await getPosts()).map(toSummary) };
}

export default function BlogIndex() {
    const { posts: allPosts } = useLoaderData<typeof loader>();
    const [searchParams, setSearchParams] = useSearchParams();
    const search = searchParams.get('q') ?? '';
    const [term, setTerm] = useState(search);
    const visible = filterPosts(allPosts, search);

    const submit = (event: FormEvent) => {
        event.preventDefault();
        setSearchParams(term.trim() ? { q: term.trim() } : {}, { replace: true, preventScrollReset: true });
    };

    return (
        <SiteLayout>
            <Seo title="Blog" description="Notes, tutorials and things I build. Written in Markdown." />

            <div className="space-y-8">
                <div className="space-y-2">
                    <h1 className="text-3xl font-semibold tracking-tight">Blog</h1>
                    <p className="text-muted-foreground">Notes, tutorials and things I build. Written in Markdown.</p>
                </div>

                <form onSubmit={submit} className="relative max-w-sm">
                    <MagnifyingGlassIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                    <Input
                        value={term}
                        onChange={(event) => setTerm(event.target.value)}
                        placeholder="Search posts..."
                        className="pl-9"
                        aria-label="Search posts"
                    />
                </form>

                {visible.length === 0 ? (
                    <p className="text-muted-foreground rounded-md border border-dashed p-8 text-center text-sm">
                        No posts found{search ? ` for "${search}"` : ''}.
                    </p>
                ) : (
                    <ul className="divide-border divide-y">
                        {visible.map((post) => (
                            <li key={post.slug}>
                                <Link
                                    to={`/blog/${post.slug}`}
                                    className="group hover:bg-muted/50 -mx-4 flex flex-col gap-2 rounded-md px-4 py-5 transition-colors sm:flex-row sm:items-start sm:justify-between"
                                >
                                    <div className="space-y-1.5">
                                        <h2 className="group-hover:text-primary font-medium">
                                            <span aria-hidden>{post.emoji} </span>
                                            {post.title}
                                        </h2>
                                        <p className="text-muted-foreground max-w-2xl text-sm">{post.description}</p>
                                        {post.tags.length > 0 && (
                                            <div className="flex flex-wrap gap-1.5 pt-1">
                                                {post.tags.map((tag) => (
                                                    <Badge key={tag} variant="secondary">
                                                        {tag}
                                                    </Badge>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <div className="text-muted-foreground flex shrink-0 items-center gap-3 text-xs sm:flex-col sm:items-end sm:gap-1">
                                        <time dateTime={post.date}>{post.formattedDate}</time>
                                        <span>{post.readingTime} min read</span>
                                    </div>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </SiteLayout>
    );
}
