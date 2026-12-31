import {describe, expect, test} from 'vitest';
import {QdrantClientUnexpectedResponseError} from '../../src/errors.js';

describe('QdrantClientUnexpectedResponseError', () => {
    const makeResponse = (data: unknown) => ({
        headers: new Headers(),
        url: 'http://127.0.0.1:6333/telemetry',
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        data,
    });

    test('bounds long response previews to 200 characters', () => {
        for (const data of [
            'a'.repeat(199),
            {message: 'x'.repeat(201)},
            {message: 'x'.repeat(500)},
            {message: 'x'.repeat(10_000)},
        ]) {
            const err = QdrantClientUnexpectedResponseError.forResponse(makeResponse(data));
            const preview = err.message.split('Raw response content:\n')[1];

            expect(preview).toHaveLength(200);
            expect(preview.endsWith(' ...')).toBe(true);
            expect(preview).toBe(JSON.stringify(data, null, 2).slice(0, 196) + ' ...');
        }
    });

    test('preserves short, boundary-length, and empty response previews', () => {
        for (const data of [null, {message: 'short'}, 'a'.repeat(198)]) {
            const err = QdrantClientUnexpectedResponseError.forResponse(makeResponse(data));
            const preview = err.message.split('Raw response content:\n')[1];
            const expected = data ? JSON.stringify(data, null, 2) : '';

            expect(preview).toBe(expected);
        }
    });
});
