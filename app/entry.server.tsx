import { renderToReadableStream } from 'react-dom/server';
import type { EntryContext } from 'react-router';
import { ServerRouter } from 'react-router';

/**
 * Only used at build time to prerender static HTML (ssr: false). Uses web
 * streams instead of the default Node pipeable stream so it also works when
 * the build runs on the Bun runtime (bunfig.toml), whose react-dom/server
 * build has no renderToPipeableStream. Always waits for the full document.
 */
export default async function handleRequest(request: Request, responseStatusCode: number, responseHeaders: Headers, routerContext: EntryContext) {
    let status = responseStatusCode;

    const body = await renderToReadableStream(<ServerRouter context={routerContext} url={request.url} />, {
        signal: request.signal,
        onError(error: unknown) {
            status = 500;
            console.error(error);
        },
    });

    await body.allReady;

    responseHeaders.set('Content-Type', 'text/html');

    return new Response(body, { headers: responseHeaders, status });
}
