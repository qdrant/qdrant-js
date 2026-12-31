import {expect, test, vi} from 'vitest';
import {QdrantClient} from '../../src/qdrant-client.js';

test('updateVectors sends the update filter with the points', async () => {
    const fetch = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValue(Response.json({result: {operation_id: 1, status: 'completed'}, status: 'ok'}));
    try {
        const client = new QdrantClient({checkCompatibility: false});
        const points = [{id: 42, vector: {text: [0.2, 0.8]}}];
        const update_filter = {must: [{key: 'revision', match: {value: 3}}]};

        await client.updateVectors('articles', {points, update_filter});

        expect(fetch).toHaveBeenCalledOnce();
        const [, init] = fetch.mock.calls[0];
        const body = await new Response(init?.body).json();
        expect(body).toEqual({points, update_filter});
    } finally {
        fetch.mockRestore();
    }
});
