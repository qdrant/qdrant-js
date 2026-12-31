import http from 'node:http';
import {createApis, createClient} from '../../src/api-client.js';
import {
    QdrantClientResourceExhaustedError,
    QdrantClientTimeoutError,
    QdrantClientUnexpectedResponseError,
} from '../../src/errors.js';
import {vi, describe, test, expect, beforeEach, afterEach} from 'vitest';

describe('apiClient', () => {
    const headers = new Headers();
    headers.set('content-type', 'application/json');
    const createFetchResponse = (status: number) => ({
        headers,
        ok: true,
        status,
        json: () => new Promise((resolve) => resolve({error_message: 'response error'})),
        text: () => new Promise((resolve) => resolve(JSON.stringify({error_message: 'response error'}))),
    });
    let originalFetch: typeof global.fetch;

    beforeEach(() => {
        originalFetch = global.fetch;
    });

    afterEach(() => {
        global.fetch = originalFetch;
    });

    test('status 200', async () => {
        global.fetch = vi.fn().mockResolvedValue(createFetchResponse(200));

        const apis = createApis('http://my-domain.com', {
            timeout: Infinity,
            headers,
        });

        await expect(apis.collectionExists({collection_name: 'my-collection'})).resolves.toMatchObject({
            data: {error_message: 'response error'},
        });

        expect(global.fetch).toBeCalledWith(
            expect.stringMatching('http://my-domain.com/collections/my-collection/exists'),
            expect.objectContaining({
                method: 'GET',
            }),
        );
    });

    test('status 202', async () => {
        global.fetch = vi.fn().mockResolvedValue(createFetchResponse(202));

        const apis = createApis('http://my-domain.com', {
            timeout: Infinity,
            headers,
        });

        await expect(apis.createSnapshot({collection_name: 'my-collection', wait: false})).resolves.toMatchObject({
            status: 202,
        });
    });

    test('status 400', async () => {
        global.fetch = vi.fn().mockResolvedValue(createFetchResponse(400));

        const client = createClient('http://my-domain.com', {
            timeout: Infinity,
            headers,
        });
        const telemetry = client.path('/telemetry').method('get').create();

        await expect(telemetry({})).rejects.toThrowError(QdrantClientUnexpectedResponseError);
    });

    test('status 429 with multi-digit Retry-After header', async () => {
        const rateLimitHeaders = new Headers({
            'content-type': 'application/json',
            'retry-after': '15',
        });
        global.fetch = vi.fn().mockResolvedValue({
            headers: rateLimitHeaders,
            ok: false,
            status: 429,
            statusText: 'Too Many Requests',
            json: () => Promise.resolve({status: {error: 'rate limited'}}),
            text: () => Promise.resolve(JSON.stringify({status: {error: 'rate limited'}})),
        });

        const apis = createApis('http://my-domain.com', {
            timeout: Infinity,
            headers,
        });

        const error = await apis.telemetry({}).catch((e: unknown) => e);
        expect(error).toBeInstanceOf(QdrantClientResourceExhaustedError);
        expect(error).toMatchObject({retry_after: 15});
    });

    test('status 429 without Retry-After header rethrows ApiError', async () => {
        const rateLimitHeaders = new Headers({
            'content-type': 'application/json',
        });
        global.fetch = vi.fn().mockResolvedValue({
            headers: rateLimitHeaders,
            ok: false,
            status: 429,
            statusText: 'Too Many Requests',
            json: () => Promise.resolve({status: {error: 'rate limited'}}),
            text: () => Promise.resolve(JSON.stringify({status: {error: 'rate limited'}})),
        });

        const apis = createApis('http://my-domain.com', {
            timeout: Infinity,
            headers,
        });

        const error = await apis.telemetry({}).catch((e: unknown) => e);
        expect(error).not.toBeInstanceOf(QdrantClientResourceExhaustedError);
        expect(error).toMatchObject({status: 429});
    });

    test('signal abort: timeout', async () => {
        const err = new Error();
        err.name = 'AbortError';
        global.fetch = vi.fn().mockRejectedValue(err);

        const client = createClient('http://my-domain.com', {
            timeout: 0,
            headers,
        });
        const telemetry = client.path('/telemetry').method('get').create();

        await expect(telemetry({})).rejects.toThrowError(QdrantClientTimeoutError);
    });

    test('preserves arbitrary non-Error caller cancellation reason', async () => {
        global.fetch = vi.fn().mockImplementation(
            (_url: string, init?: RequestInit) =>
                new Promise((_resolve, reject) => {
                    init?.signal?.addEventListener('abort', () => {
                        reject(init.signal?.reason as Error);
                    });
                }),
        );

        const apis = createApis('http://my-domain.com', {
            timeout: 500,
            headers,
        });
        const controller = new AbortController();
        const pending = apis.telemetry({}, {signal: controller.signal});
        controller.abort('cancelled-by-caller');

        await expect(pending).rejects.toBe('cancelled-by-caller');
    });
});

describe('apiClient caller cancellation (local HTTP)', () => {
    const startServer = async (handler: http.RequestListener) => {
        const server = http.createServer(handler);
        await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
        const address = server.address();
        if (!address || typeof address === 'string') {
            throw new Error('Failed to bind local test server');
        }
        return {
            baseUrl: `http://127.0.0.1:${address.port}`,
            close: async () => {
                server.closeAllConnections();
                await new Promise<void>((resolve) => server.close(() => resolve()));
            },
        };
    };

    test('caller cancellation with default AbortError is not misclassified as QdrantClientTimeoutError', async () => {
        const srv = await startServer(() => {
            // Stall response headers indefinitely
        });
        try {
            const apis = createApis(srv.baseUrl, {
                timeout: 600,
                headers: new Headers(),
            });
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 40);
            const started = Date.now();
            try {
                await apis.telemetry({}, {signal: controller.signal});
                expect.unreachable('Expected caller cancellation to reject');
            } catch (err) {
                const elapsed = Date.now() - started;
                expect(elapsed).toBeLessThan(350);
                expect(err).not.toBeInstanceOf(QdrantClientTimeoutError);
                expect(err).toBeInstanceOf(Error);
                expect((err as Error).name).toBe('AbortError');
            } finally {
                clearTimeout(timer);
            }
        } finally {
            await srv.close();
        }
    });

    test('caller cancellation mid-body preserves custom abort reason', async () => {
        const srv = await startServer((_req, res) => {
            res.writeHead(200, {'content-type': 'application/json', 'content-length': '500'});
            res.write('{"status":"ok","result":');
            // Never complete body
        });
        try {
            const apis = createApis(srv.baseUrl, {
                timeout: 600,
                headers: new Headers(),
            });
            const controller = new AbortController();
            const reason = new Error('cancelled mid-body');
            const timer = setTimeout(() => controller.abort(reason), 50);
            const started = Date.now();
            try {
                await apis.telemetry({}, {signal: controller.signal});
                expect.unreachable('Expected caller cancellation to reject');
            } catch (err) {
                const elapsed = Date.now() - started;
                expect(elapsed).toBeLessThan(350);
                expect(err).toBe(reason);
                expect(err).not.toBeInstanceOf(QdrantClientTimeoutError);
            } finally {
                clearTimeout(timer);
            }
        } finally {
            await srv.close();
        }
    });

    test('pre-aborted caller signal is not dispatched and keeps its reason', async () => {
        let requests = 0;
        const srv = await startServer((_req, res) => {
            requests += 1;
            res.end('{}');
        });
        try {
            const apis = createApis(srv.baseUrl, {
                timeout: 600,
                headers: new Headers(),
            });
            const controller = new AbortController();
            const reason = new Error('cancelled before send');
            controller.abort(reason);
            const init: RequestInit = {signal: controller.signal};
            await expect(apis.telemetry({}, init)).rejects.toBe(reason);
            expect(requests).toBe(0);
            expect(init.signal).toBe(controller.signal);
        } finally {
            await srv.close();
        }
    });
});
