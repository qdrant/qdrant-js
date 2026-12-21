import {QdrantClientUnexpectedResponseError} from '../../src/errors.js';
import {describe, test, expect} from 'vitest';

describe('QdrantClientUnexpectedResponseError.forResponse', () => {
    const MAX_CONTENT = 200;
    const prefix = 'Unexpected Response: 500 (Internal Server Error)\nRaw response content:\n';
    // JSON.stringify of a string adds two quotes, so subtract them to get the serialized length
    const dataOfSerializedLength = (length: number) => 'x'.repeat(length - 2);
    const contentFor = (data: unknown) => {
        const error = QdrantClientUnexpectedResponseError.forResponse({
            status: 500,
            statusText: 'Internal Server Error',
            data,
        } as Parameters<typeof QdrantClientUnexpectedResponseError.forResponse>[0]);
        expect(error.message.startsWith(prefix)).toBe(true);
        return error.message.slice(prefix.length);
    };

    test.each([undefined, null])('uses empty content for %s data', (data) => {
        expect(contentFor(data)).toBe('');
    });

    test('keeps content of exactly MAX_CONTENT chars intact', () => {
        const data = dataOfSerializedLength(MAX_CONTENT);
        expect(contentFor(data)).toBe(JSON.stringify(data, null, 2));
    });

    test.each([MAX_CONTENT + 1, 5000])('truncates serialized content of %i chars to MAX_CONTENT', (length) => {
        const data = dataOfSerializedLength(length);
        const content = contentFor(data);
        expect(content).toHaveLength(MAX_CONTENT);
        expect(content.endsWith(' ...')).toBe(true);
        expect(content).toBe(JSON.stringify(data, null, 2).slice(0, MAX_CONTENT - 4) + ' ...');
    });
});
