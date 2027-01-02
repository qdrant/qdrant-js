import {expect, test, vi} from 'vitest';
import {QdrantClient} from '../../src/qdrant-client.js';
import type {Schemas} from '../../src/types.js';

test.each(['majority', 'quorum', 'all', 2] satisfies Schemas['ReadConsistency'][])(
    'count forwards read consistency %s as a query parameter',
    async (consistency) => {
        const fetch = vi
            .spyOn(globalThis, 'fetch')
            .mockResolvedValue(Response.json({result: {count: 42}, status: 'ok'}));
        try {
            const client = new QdrantClient({checkCompatibility: false});
            const filter = {must: [{key: 'category', match: {value: 'books'}}]};

            expect(await client.count('articles', {consistency, timeout: 7, filter, exact: false})).toEqual({
                count: 42,
            });
            expect(fetch).toHaveBeenCalledOnce();
            const [url, init] = fetch.mock.calls[0];
            const query = new URL(String(url)).searchParams;
            expect(query.get('consistency')).toBe(String(consistency));
            expect(query.get('timeout')).toBe('7');
            expect(await new Response(init?.body).json()).toEqual({filter, exact: false});
        } finally {
            fetch.mockRestore();
        }
    },
);

test('count preserves the existing default when consistency is omitted', async () => {
    const fetch = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(Response.json({result: {count: 0}, status: 'ok'}));
    try {
        const client = new QdrantClient({checkCompatibility: false});

        expect(await client.count('articles')).toEqual({count: 0});
        const [url, init] = fetch.mock.calls[0];
        expect(new URL(String(url)).searchParams.has('consistency')).toBe(false);
        expect(await new Response(init?.body).json()).toEqual({exact: true});
    } finally {
        fetch.mockRestore();
    }
});
