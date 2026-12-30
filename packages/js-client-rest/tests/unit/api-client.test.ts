import http from 'node:http';
import {createApis, createClient} from '../../src/api-client.js';
import {QdrantClientTimeoutError, QdrantClientUnexpectedResponseError} from '../../src/errors.js';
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

    test('pre-aborted caller signal rejects before invoking fetch', async () => {
        const fetchMock = vi.fn().mockResolvedValue(createFetchResponse(200));
        global.fetch = fetchMock;

        const apis = createApis('http://my-domain.com', {
            timeout: 500,
            headers,
        });
        const controller = new AbortController();
        const reason = new Error('caller cancelled before send');
        controller.abort(reason);

        const init: RequestInit = {signal: controller.signal};
        await expect(apis.telemetry({}, init)).rejects.toBe(reason);
        expect(fetchMock).not.toHaveBeenCalled();
        expect(init.signal).toBe(controller.signal);
    });

    test('caller signal listener is cleaned up after request completes', async () => {
        global.fetch = vi.fn().mockResolvedValue(createFetchResponse(200));

        const apis = createApis('http://my-domain.com', {
            timeout: 500,
            headers,
        });
        const controller = new AbortController();
        const addSpy = vi.spyOn(controller.signal, 'addEventListener');
        const removeSpy = vi.spyOn(controller.signal, 'removeEventListener');

        await expect(apis.telemetry({}, {signal: controller.signal})).resolves.toMatchObject({status: 200});
        expect(addSpy).toHaveBeenCalledTimes(1);
        expect(removeSpy).toHaveBeenCalledTimes(1);
        expect(removeSpy.mock.calls[0]?.[1]).toBe(addSpy.mock.calls[0]?.[1]);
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

    test('SDK timeout retains ownership if caller aborts after deadline fires', async () => {
        const callerController = new AbortController();
        global.fetch = vi.fn().mockImplementation(
            (_url: string, init?: RequestInit) =>
                new Promise((_resolve, reject) => {
                    init?.signal?.addEventListener('abort', () => {
                        // Caller aborts after the SDK timeout already triggered abort
                        callerController.abort(new Error('late caller cancel'));
                        const err = new Error('The operation was aborted');
                        err.name = 'AbortError';
                        reject(err);
                    });
                }),
        );

        const apis = createApis('http://my-domain.com', {
            timeout: 20,
            headers,
        });

        await expect(apis.telemetry({}, {signal: callerController.signal})).rejects.toThrowError(
            QdrantClientTimeoutError,
        );
    });
});

describe('apiClient bounded execution and caller cancellation (local HTTP)', () => {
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

    test('stalled body after committed write rejects with QdrantClientTimeoutError without retrying', async () => {
        let writesCommitted = 0;
        const srv = await startServer((req, res) => {
            req.resume();
            req.on('end', () => {
                writesCommitted += 1;
                res.writeHead(200, {'content-type': 'application/json', 'content-length': '500'});
                res.write('{"result":{"operation_id":1,');
            });
        });
        try {
            const apis = createApis(srv.baseUrl, {
                timeout: 120,
                headers: new Headers(),
            });
            await expect(
                apis.upsertPoints({
                    collection_name: 'test',
                    wait: true,
                    points: [{id: 1, vector: [0.1, 0.2]}],
                }),
            ).rejects.toThrowError(QdrantClientTimeoutError);
            expect(writesCommitted).toBe(1);
        } finally {
            await srv.close();
        }
    });

    test('drip-feeding response body enforces end-to-end deadline', async () => {
        const srv = await startServer((_req, res) => {
            res.writeHead(200, {'content-type': 'application/json', 'transfer-encoding': 'chunked'});
            const iv = setInterval(() => {
                if (!res.destroyed && !res.writableEnded) {
                    res.write(' ');
                }
            }, 30);
            res.on('close', () => clearInterval(iv));
        });
        try {
            const apis = createApis(srv.baseUrl, {
                timeout: 130,
                headers: new Headers(),
            });
            await expect(apis.telemetry({})).rejects.toThrowError(QdrantClientTimeoutError);
        } finally {
            await srv.close();
        }
    });

    test('slow but completing request succeeds within configured timeout', async () => {
        const srv = await startServer((_req, res) => {
            const t1 = setTimeout(() => {
                if (res.destroyed) return;
                res.writeHead(200, {'content-type': 'application/json', 'transfer-encoding': 'chunked'});
                res.write('{"status":"ok",');
                const t2 = setTimeout(() => {
                    if (!res.destroyed) {
                        res.end('"time":0.08,"result":{"collections":[]}}');
                    }
                }, 40);
                res.on('close', () => clearTimeout(t2));
            }, 40);
            res.on('close', () => clearTimeout(t1));
        });
        try {
            const apis = createApis(srv.baseUrl, {
                timeout: 500,
                headers: new Headers(),
            });
            await expect(apis.getCollections({})).resolves.toMatchObject({
                status: 200,
                data: {result: {collections: []}},
            });
        } finally {
            await srv.close();
        }
    });
});
