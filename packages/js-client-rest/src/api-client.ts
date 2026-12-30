import {ApiError, Fetcher, Middleware} from '@qdrant/openapi-typescript-fetch';
import {paths} from './openapi/generated_schema.js';
import {createDispatcher} from './dispatcher.js';
import {
    QdrantClientResourceExhaustedError,
    QdrantClientTimeoutError,
    QdrantClientUnexpectedResponseError,
} from './errors.js';
import {RestArgs} from './types.js';
import {createClientApi} from './openapi/generated_api_client.js';
import {ClientApi} from './openapi/generated_client_type.js';
import {getContextHeaders} from './context-headers.js';

export type Client = ReturnType<typeof Fetcher.for<paths>>;

export function createApis(baseUrl: string, args: RestArgs): ClientApi {
    const client = createClient(baseUrl, args);
    return createClientApi(client);
}

export type OpenApiClient = ReturnType<typeof createApis>;

export function createClient(baseUrl: string, {headers, timeout, connections}: RestArgs): Client {
    const use: Middleware[] = [];
    use.push((url, init, next) => {
        const ctx = getContextHeaders();
        const entries = Object.entries(ctx);
        if (entries.length === 0) return next(url, init);
        const merged = new Headers(init.headers);
        for (const [key, value] of entries) merged.set(key, value);
        return next(url, {...init, headers: merged});
    });
    if (Number.isFinite(timeout)) {
        use.push(async (url, init, next) => {
            const callerSignal = init.signal;
            if (callerSignal?.aborted) {
                if (typeof callerSignal.throwIfAborted === 'function') {
                    callerSignal.throwIfAborted();
                }
                throw new DOMException('This operation was aborted', 'AbortError');
            }

            const controller = new AbortController();
            let callerAborted = false;
            let timedOut = false;

            const onCallerAbort = () => {
                if (timedOut) {
                    return;
                }
                callerAborted = true;
                clearTimeout(id);
                controller.abort(callerSignal?.reason);
            };

            const id = setTimeout(() => {
                if (callerAborted) {
                    return;
                }
                timedOut = true;
                callerSignal?.removeEventListener('abort', onCallerAbort);
                controller.abort();
            }, timeout);

            callerSignal?.addEventListener('abort', onCallerAbort, {once: true});

            try {
                return await next(url, {...init, signal: controller.signal});
            } catch (e) {
                if (!callerAborted && e instanceof Error && e.name === 'AbortError') {
                    throw new QdrantClientTimeoutError(e.message);
                }
                throw e;
            } finally {
                clearTimeout(id);
                callerSignal?.removeEventListener('abort', onCallerAbort);
            }
        });
    }

    use.push(async (url, init, next) => {
        let response;
        try {
            response = await next(url, init);

            // 202 Accepted: the operation was queued, e.g. a snapshot operation called with `wait: false`
            if (response.status === 200 || response.status === 201 || response.status === 202) {
                return response;
            }
        } catch (error) {
            if (error instanceof ApiError && error.status === 429) {
                const retryAfterHeader = error.headers.get('retry-after')?.[0];
                if (retryAfterHeader) {
                    throw new QdrantClientResourceExhaustedError(error.message, retryAfterHeader);
                }
            }
            throw error;
        }

        throw QdrantClientUnexpectedResponseError.forResponse(response);
    });

    const client = Fetcher.for<paths>();
    // Configure client with 'undici' agent which is used in Node 18+
    client.configure({
        baseUrl,
        init: {
            headers,

            dispatcher:
                typeof process !== 'undefined' && process.versions?.node ? createDispatcher(connections) : undefined,
        },
        use,
    });

    return client;
}
