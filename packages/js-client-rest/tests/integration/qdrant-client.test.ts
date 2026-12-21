/* eslint-disable @typescript-eslint/no-non-null-assertion -- results of calls that just succeeded */
import {test, describe, expect} from 'vitest';
import semver from 'semver';
import {QdrantClient} from '../../src/qdrant-client.js';
import {components} from '../../src/openapi/generated_schema.js';

describe('QdrantClient', () => {
    const semverRegEx =
        /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;
    const client = new QdrantClient();
    const collectionName = 'test_collection';
    const paramsCollectionName = 'test_collection_params';
    const sparseCollectionName = 'test_collection_sparse';
    const textCollectionName = 'test_collection_text';
    const hybridCollectionName = 'test_collection_hybrid';
    const bigInt = BigInt(String(Number.MAX_SAFE_INTEGER + 2)) as unknown as number;
    const maxSafeInteger = Number.MAX_SAFE_INTEGER;
    const supportsJSONBigInt = semver.satisfies(process.versions.node, '>=21');

    test('Qdrant service check', async () => {
        const {data} = await client.api().telemetry({});
        expect(data).toMatchObject({
            time: expect.any(Number) as unknown,
            status: 'ok',
            result: {
                app: {
                    name: 'qdrant',
                    version: expect.stringMatching(semverRegEx) as unknown,
                },
            },
        });
    });

    test('cleanup if collection exists', async () => {
        expect(await client.deleteCollection(collectionName)).toBeTypeOf('boolean');
    });

    test('create collection', async () => {
        expect(
            await client.createCollection(collectionName, {
                vectors: {size: 4, distance: 'Dot'},
                optimizers_config: {default_segment_number: 2},
                replication_factor: 2,
            }),
        ).toBe(true);
    });

    test('list collections', async () => {
        expect(await client.getCollections()).toEqual({
            collections: [{name: collectionName}],
        });
    });

    test('create collection alias', async () => {
        expect(
            await client.updateCollectionAliases({
                actions: [{create_alias: {alias_name: `${collectionName}_alias`, collection_name: collectionName}}],
            }),
        ).toBe(true);
    });

    test('create indexes', async () => {
        let result = await client.createPayloadIndex(collectionName, {field_name: 'city', field_schema: 'keyword'});
        expect(result).toMatchObject<typeof result>({
            operation_id: expect.any(Number) as number,
            status: 'acknowledged',
        });

        result = await client.createPayloadIndex(collectionName, {field_name: 'count', field_schema: 'integer'});
        expect(result).toMatchObject<typeof result>({
            operation_id: expect.any(Number) as number,
            status: 'acknowledged',
        });

        result = await client.createPayloadIndex(collectionName, {
            field_name: 'coords',
            field_schema: 'geo',
            wait: true,
        });
        expect(result).toMatchObject<typeof result>({operation_id: expect.any(Number) as number, status: 'completed'});
    });

    test('get collection', async () => {
        await expect(client.getCollection(collectionName)).resolves.toBeDefined();
    });

    test('insert points', async () => {
        const result = await client.upsert(collectionName, {
            wait: true,
            points: [
                {
                    id: 1,
                    vector: [0.05, 0.61, 0.76, 0.74],
                    payload: {
                        city: 'Berlin',
                        country: 'Germany',
                        count: 1000000,
                        square: 12.5,
                        coords: {lat: 1.0, lon: 2.0},
                    },
                },
                {id: 2, vector: [0.19, 0.81, 0.75, 0.11], payload: {city: ['Berlin', 'London']}},
                {id: 3, vector: [0.36, 0.55, 0.47, 0.94], payload: {city: ['Berlin', 'Moscow']}},
                {id: 4, vector: [0.18, 0.01, 0.85, 0.8], payload: {city: ['London', 'Moscow']}},
                {id: maxSafeInteger, vector: [0.19, 0.81, 0.75, 0.11]},
                {id: '98a9a4b1-4ef2-46fb-8315-a97d874fe1d7', vector: [0.24, 0.18, 0.22, 0.44], payload: {count: [0]}},
                {id: 'f0e09527-b096-42a8-94e9-ea94d342b925', vector: [0.35, 0.08, 0.11, 0.44]},
            ].concat(supportsJSONBigInt ? [{id: bigInt, vector: [0.19, 0.81, 0.75, 0.11]}] : []),
        });
        expect(result).toMatchObject<typeof result>({operation_id: expect.any(Number) as number, status: 'completed'});
    });

    test('retrieve point', async () => {
        const result = (await client.api().getPoint({collection_name: collectionName, id: 2})).data.result!;
        expect(result).toMatchObject<typeof result>({
            id: 2,
            payload: {city: ['Berlin', 'London']},
            vector: [0.19, 0.81, 0.75, 0.11],
        });
    });

    test.skipIf(!supportsJSONBigInt)('retrieve point by uint64 id (BigInt)', async () => {
        const result = (await client.api().getPoint({collection_name: collectionName, id: bigInt})).data.result!;
        expect(result).toMatchObject<typeof result>({
            id: bigInt,
            vector: [0.19, 0.81, 0.75, 0.11],
        });
    });

    test('retrieve points', async () => {
        const result = await client.retrieve(collectionName, {ids: [1, 2]});
        expect(result).toHaveLength(2);
    });

    test('retrieve all points', async () => {
        const result = await client.getCollection(collectionName);
        expect(result, 'check failed - 6 points expected').toMatchObject<Pick<typeof result, 'points_count'>>({
            points_count: 7 + (supportsJSONBigInt ? 1 : 0),
        });
    });

    test('query points without a filter', async () => {
        const result = await client.query(collectionName, {
            query: {nearest: [0.2, 0.1, 0.9, 0.7]},
            limit: 3,
        });
        expect(result.points).toHaveLength(3);
    });

    test('upsert with timeout', async () => {
        const result = await client.upsert(collectionName, {
            wait: true,
            timeout: 10,
            points: [
                {
                    id: 5,
                    vector: [0.05, 0.61, 0.76, 0.74],
                    payload: {
                        city: 'Berlin',
                        country: 'Germany',
                        count: 1000000,
                        square: 12.5,
                        coords: {lat: 1.0, lon: 2.0},
                    },
                },
            ],
        });
        expect(result).toMatchObject<typeof result>({operation_id: expect.any(Number) as number, status: 'completed'});
    });

    test('query points batch', async () => {
        const result = await client.queryBatch(collectionName, {
            searches: [
                {
                    query: {nearest: [0.2, 0.1, 0.9, 0.7]},
                    limit: 3,
                    with_payload: true,
                },
                {
                    query: {nearest: [0.2, 0.1, 0.9, 0.7]},
                    limit: 3,
                    with_payload: true,
                },
            ],
        });
        expect(result).toHaveLength(2);
    });

    test('query nearest points', async () => {
        const result = await client.query(collectionName, {
            query: {
                nearest: [0.2, 0.1, 0.9, 0.7],
            },
            limit: 3,
            filter: {
                should: [
                    {
                        key: 'city',
                        match: {
                            value: 'London',
                        },
                    },
                ],
            },
            with_payload: true,
            with_vector: true,
        });
        expect(result.points).toHaveLength(2);
    });

    test('query points with formula scoring', async () => {
        // First, let's add some points with tag payloads
        await client.upsert(collectionName, {
            wait: true,
            points: [
                {
                    id: 100,
                    vector: [0.4, 0.6, 0.3, 0.7],
                    payload: {tag: 'h1'},
                },
                {
                    id: 101,
                    vector: [0.4, 0.6, 0.3, 0.7],
                    payload: {tag: 'p'},
                },
                {
                    id: 102,
                    vector: [0.4, 0.6, 0.3, 0.7],
                    payload: {tag: 'li'},
                },
            ],
        });

        const result = await client.query(collectionName, {
            prefetch: {
                query: [0.2, 0.8, 0.1, 0.9],
                limit: 50,
            },
            query: {
                formula: {
                    sum: [
                        '$score',
                        {
                            mult: [
                                0.5,
                                {
                                    key: 'tag',
                                    match: {any: ['h1', 'h2', 'h3', 'h4']},
                                },
                            ],
                        },
                        {
                            mult: [
                                0.25,
                                {
                                    key: 'tag',
                                    match: {any: ['p', 'li']},
                                },
                            ],
                        },
                    ],
                },
            },
        });

        expect(result.points).toBeDefined();
        expect(result.points.length).toBeGreaterThan(0);

        // Verify that points with h1 tag have higher scores than p/li tags
        const h1Point = result.points.find((p: components['schemas']['ScoredPoint']) => p.payload?.tag === 'h1');
        const pPoint = result.points.find((p: components['schemas']['ScoredPoint']) => p.payload?.tag === 'p');
        const liPoint = result.points.find((p: components['schemas']['ScoredPoint']) => p.payload?.tag === 'li');

        if (h1Point && pPoint) {
            expect(h1Point.score).toBeGreaterThan(pPoint.score);
        }
        if (h1Point && liPoint) {
            expect(h1Point.score).toBeGreaterThan(liPoint.score);
        }
    });

    test('batch query nearest points', async () => {
        const result = await client.queryBatch(collectionName, {
            searches: [
                {
                    query: {
                        nearest: [0.2, 0.1, 0.9, 0.7],
                    },
                    limit: 3,
                    filter: {
                        should: [
                            {
                                key: 'city',
                                match: {
                                    value: 'London',
                                },
                            },
                        ],
                    },
                },
            ],
        });
        console.log(result);
        expect(result[0].points).toHaveLength(2);
    });

    test('create collection with memory placement and payload storage params', async () => {
        await client.deleteCollection(paramsCollectionName);
        expect(
            await client.createCollection(paramsCollectionName, {
                vectors: {size: 4, distance: 'Dot', memory: 'cached'},
                hnsw_config: {memory: 'cold'},
                payload: {memory: 'cold'},
                metadata: {owner: 'integration-test'},
                strict_mode_config: {enabled: false, max_resident_memory_percent: 95},
            }),
        ).toBe(true);

        const {config} = await client.getCollection(paramsCollectionName);
        expect(config.params.payload).toMatchObject({memory: 'cold'});
        expect(config.metadata).toMatchObject({owner: 'integration-test'});
    });

    test('keyword index with prefix matching', async () => {
        const result = await client.createPayloadIndex(paramsCollectionName, {
            field_name: 'city',
            field_schema: {type: 'keyword', prefix: true},
            wait: true,
        });
        expect(result.status).toBe('completed');

        await client.upsert(paramsCollectionName, {
            wait: true,
            points: [
                {id: 1, vector: [0.05, 0.61, 0.76, 0.74], payload: {city: 'Berlin'}},
                {id: 2, vector: [0.19, 0.81, 0.75, 0.11], payload: {city: 'Bergamo'}},
                {id: 3, vector: [0.36, 0.55, 0.47, 0.94], payload: {city: 'Moscow'}},
                {id: 4, vector: [0.18, 0.01, 0.85, 0.8], payload: {city: 'London'}},
            ],
        });

        const {points} = await client.scroll(paramsCollectionName, {
            filter: {must: [{key: 'city', match: {prefix: 'Ber'}}]},
            limit: 10,
        });
        expect(points.map((point) => point.payload?.city).sort()).toEqual(['Bergamo', 'Berlin']);
    });

    test('slice condition splits the id space', async () => {
        const slices = await Promise.all(
            [0, 1].map((index) =>
                client.scroll(paramsCollectionName, {filter: {must: [{slice: {total: 2, index}}]}, limit: 10}),
            ),
        );
        const ids = slices.flatMap(({points}) => points.map((point) => point.id));

        // Slices are disjoint and together cover every point.
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.sort()).toEqual([1, 2, 3, 4]);
    });

    test('text index with stemming explicitly disabled', async () => {
        const result = await client.createPayloadIndex(paramsCollectionName, {
            field_name: 'description',
            field_schema: {type: 'text', stemmer: {type: 'none'}},
            wait: true,
        });
        expect(result.status).toBe('completed');
    });

    test('per-request IDF corpus', async () => {
        await client.deleteCollection(sparseCollectionName);
        await client.createCollection(sparseCollectionName, {
            vectors: {},
            sparse_vectors: {text: {modifier: 'idf'}},
        });
        await client.upsert(sparseCollectionName, {
            wait: true,
            points: [
                {id: 1, vector: {text: {indices: [1, 3], values: [1.0, 0.5]}}, payload: {city: 'Berlin'}},
                {id: 2, vector: {text: {indices: [1, 5], values: [0.7, 0.9]}}, payload: {city: 'Moscow'}},
            ],
        });

        const query = {indices: [1, 3], values: [1.0, 1.0]};
        const global = await client.query(sparseCollectionName, {query, using: 'text', params: {idf: 'global'}});
        const scoped = await client.query(sparseCollectionName, {
            query,
            using: 'text',
            params: {idf: {corpus: {must: [{key: 'city', match: {value: 'Berlin'}}]}}},
        });

        expect(global.points).toHaveLength(2);
        expect(scoped.points).toHaveLength(2);
        // Narrowing the corpus changes the document frequencies, and with them the scores.
        expect(scoped.points[0].score).not.toBe(global.points[0].score);
    });

    test('cluster-wide quotas', async () => {
        const before = await client.getQuotas();
        expect(before.config).toBeDefined();
        expect(before.usage).toBeDefined();

        expect(
            await client.updateQuotas({
                enabled: true,
                max_resident_memory_percent: 95,
                max_disk_usage_percent: 95,
                release_margin_percent: 5,
                wait: true,
            }),
        ).toBe(true);

        const after = await client.getQuotas();
        expect(after.config).toMatchObject({
            enabled: true,
            max_resident_memory_percent: 95,
            max_disk_usage_percent: 95,
            release_margin_percent: 5,
        });

        // Put it back so the rest of the suite is not run against an enforcing node.
        expect(await client.updateQuotas({enabled: false, wait: true})).toBe(true);
    });

    test('create collection with id tracker params and turbo8 vectors', async () => {
        await client.deleteCollection(textCollectionName);
        expect(
            await client.createCollection(textCollectionName, {
                vectors: {size: 4, distance: 'Dot', datatype: 'turbo8'},
                id_tracker: {memory: 'cached'},
            }),
        ).toBe(true);

        const info = await client.getCollection(textCollectionName);
        expect(info.config.params.id_tracker).toMatchObject({memory: 'cached'});
        expect(info.created_at).toEqual(expect.any(String));
    });

    test('BM25 text query', async () => {
        await client.createPayloadIndex(textCollectionName, {
            field_name: 'title',
            field_schema: {type: 'text', scoring: true},
            wait: true,
        });
        await client.upsert(textCollectionName, {
            wait: true,
            points: [
                {id: 1, vector: [0.05, 0.61, 0.76, 0.74], payload: {title: 'vector search engine'}},
                {id: 2, vector: [0.19, 0.81, 0.75, 0.11], payload: {title: 'search search search'}},
                {id: 3, vector: [0.36, 0.55, 0.47, 0.94], payload: {title: 'relational database'}},
            ],
        });

        const {points} = await client.query(textCollectionName, {query: {text: 'vector search'}, using: 'title'});
        expect(points.map((point) => point.id)).toEqual([1, 2]);

        const tuned = await client.query(textCollectionName, {
            query: {text: {query: 'vector search', scoring: {bm25: {k: 2.0, b: 0.5}}}},
            using: 'title',
        });
        expect(tuned.points).toHaveLength(2);
        expect(tuned.points[0].score).not.toBe(points[0].score);
    });

    test('keyword index with substring matching', async () => {
        await client.createPayloadIndex(textCollectionName, {
            field_name: 'sku',
            field_schema: 'keyword',
            wait: true,
        });
        await client.setPayload(textCollectionName, {points: [1], payload: {sku: 'AB-1234-XY'}, wait: true});
        await client.setPayload(textCollectionName, {points: [2], payload: {sku: 'CD-5678-XY'}, wait: true});

        const {points} = await client.scroll(textCollectionName, {
            filter: {must: [{key: 'sku', match: {substring: '1234'}}]},
        });
        expect(points.map((point) => point.id)).toEqual([1]);
    });

    test('code tokenizer matches across naming conventions', async () => {
        await client.createPayloadIndex(textCollectionName, {
            field_name: 'source',
            field_schema: {type: 'text', tokenizer: 'code'},
            wait: true,
        });
        await client.upsert(textCollectionName, {
            wait: true,
            points: [
                {id: 10, vector: [0.1, 0.2, 0.3, 0.4], payload: {source: 'fn getUserName() {}'}},
                {id: 11, vector: [0.5, 0.6, 0.7, 0.8], payload: {source: 'fn deleteFile() {}'}},
            ],
        });

        const {points} = await client.scroll(textCollectionName, {
            filter: {must: [{key: 'source', match: {text: 'get_user_name'}}]},
        });
        expect(points.map((point) => point.id)).toEqual([10]);
    });

    test('nested payload index', async () => {
        expect(
            (
                await client.createPayloadIndex(textCollectionName, {
                    field_name: 'offers[].price',
                    field_schema: {type: 'float', nested: 'offers'},
                    wait: true,
                })
            ).status,
        ).toBe('completed');
    });

    test('max, min and acosh formula expressions', async () => {
        const {points} = await client.query(textCollectionName, {
            prefetch: {query: [0.2, 0.1, 0.9, 0.7], limit: 3},
            query: {formula: {sum: [{max: ['$score', 0.5]}, {min: ['$score', 0.0]}, {acosh: 1.0}]}},
        });
        expect(points).toHaveLength(3);
        // acosh(1) = 0 and min(score, 0) = 0 for positive scores, so the score is max(score, 0.5).
        points.forEach((point) => expect(point.score).toBeGreaterThanOrEqual(0.5));
    });

    test('create collection with indexing effort, rescoring strategy and tenant filter requirement', async () => {
        await client.deleteCollection(hybridCollectionName);
        expect(
            await client.createCollection(hybridCollectionName, {
                vectors: {dense: {size: 4, distance: 'Dot'}},
                sparse_vectors: {text: {}},
                hnsw_config: {indexing_algorithm: 'hnsw', indexing_effort: 'low'},
                rescoring_strategy: 'by_shard',
            }),
        ).toBe(true);

        let {config} = await client.getCollection(hybridCollectionName);
        expect(config.hnsw_config).toMatchObject({indexing_algorithm: 'hnsw', indexing_effort: 'low'});
        expect(config.rescoring_strategy).toBe('by_shard');

        expect(
            await client.updateCollection(hybridCollectionName, {
                hnsw_config: {indexing_effort: 'xhigh'},
                rescoring_strategy: 'by_segment',
                strict_mode_config: {enabled: true, require_tenant_filter: true},
            }),
        ).toBe(true);

        ({config} = await client.getCollection(hybridCollectionName));
        expect(config.hnsw_config.indexing_effort).toBe('xhigh');
        expect(config.rescoring_strategy).toBe('by_segment');
        expect(config.strict_mode_config).toMatchObject({enabled: true, require_tenant_filter: true});

        // No tenant index exists yet, so the requirement has nothing to enforce; turn strict mode off for the rest.
        expect(await client.updateCollection(hybridCollectionName, {strict_mode_config: {enabled: false}})).toBe(true);
    });

    test('per-prefetch scores', async () => {
        await client.upsert(hybridCollectionName, {
            wait: true,
            points: [
                {id: 1, vector: {dense: [0.05, 0.61, 0.76, 0.74], text: {indices: [1, 2], values: [1.0, 0.5]}}},
                {id: 2, vector: {dense: [0.19, 0.81, 0.75, 0.11], text: {indices: [2, 3], values: [0.3, 1.0]}}},
                {id: 3, vector: {dense: [0.36, 0.55, 0.47, 0.94], text: {indices: [7], values: [1.0]}}},
            ],
        });

        const {points} = await client.query(hybridCollectionName, {
            prefetch: [
                {query: [0.2, 0.1, 0.9, 0.7], using: 'dense', limit: 1},
                {query: {indices: [1, 2], values: [1.0, 1.0]}, using: 'text', limit: 10},
            ],
            query: {fusion: 'rrf'},
            with_prefetch_scores: true,
        });
        expect(points.length).toBeGreaterThan(1);
        for (const point of points) {
            expect(point.prefetch).toHaveLength(2);
        }
        // The dense prefetch only keeps one point, so the others did not come out of it.
        expect(points.filter((point) => point.prefetch?.[0] === null)).toHaveLength(points.length - 1);
        const fromSparse = points.filter((point) => point.prefetch?.[1] !== null);
        fromSparse.forEach((point) => expect(point.prefetch?.[1]?.score).toEqual(expect.any(Number)));

        const plain = await client.query(hybridCollectionName, {
            prefetch: [{query: [0.2, 0.1, 0.9, 0.7], using: 'dense'}],
            query: {fusion: 'rrf'},
        });
        plain.points.forEach((point) => expect(point.prefetch ?? null).toBeNull());
    });

    test('weighted DBSF', async () => {
        const {points} = await client.query(hybridCollectionName, {
            prefetch: [
                {query: [0.2, 0.1, 0.9, 0.7], using: 'dense'},
                {query: {indices: [1, 2], values: [1.0, 1.0]}, using: 'text'},
            ],
            query: {dbsf: {weights: [0.0, 1.0]}},
        });
        // With the dense prefetch weighted out, only points matched by the sparse prefetch score above zero.
        expect(points.filter((point) => point.score > 0).map((point) => point.id)).toEqual([1, 2]);
    });

    test('approximate sparse search with max_sparse_dims', async () => {
        const {points} = await client.query(hybridCollectionName, {
            query: {indices: [1, 2, 3], values: [1.0, 0.1, 0.1]},
            using: 'text',
            params: {max_sparse_dims: 1},
        });
        expect(points.map((point) => point.id)).toEqual([1]);
    });

    test('query batch with per-query errors', async () => {
        const searches = [
            {query: [0.2, 0.1, 0.9, 0.7], using: 'dense', limit: 2},
            {query: {recommend: {positive: [1000]}}, using: 'dense'},
        ];

        await expect(client.queryBatch(hybridCollectionName, {searches})).rejects.toThrow();

        const results = await client.queryBatch(hybridCollectionName, {searches, on_error: 'fail_query'});
        expect(results).toHaveLength(2);
        expect(results[0].points).toHaveLength(2);
        expect(results[0].error ?? null).toBeNull();
        expect(results[1].points).toHaveLength(0);
        expect(results[1].error).toMatchObject({code: 'point_not_found', point_id: 1000});
    });

    test('shard history in collection cluster info', async () => {
        const info = await client.collectionClusterInfo(hybridCollectionName);
        expect(info.local_shards.length).toBeGreaterThan(0);
        // `history` is only reported in distributed mode.
        for (const shard of info.local_shards) {
            // openapi-typescript 6 widens nullable refs with `Record<string, unknown>`, hence the cast.
            const history = shard.history as components['schemas']['ShardHistory'] | null | undefined;
            if (history) {
                expect(history.version).toEqual(expect.any(Number));
                history.generations.forEach((generation) => expect(generation.id).toEqual(expect.any(String)));
            }
        }
    });

    test('snapshot create and delete with and without waiting', async () => {
        const snapshotName = (await client.createSnapshot(hybridCollectionName, {wait: true}))?.name ?? '';
        expect(snapshotName).not.toBe('');
        expect(await client.deleteSnapshot(hybridCollectionName, snapshotName, {wait: false})).toBe(true);
        expect(await client.createSnapshot(hybridCollectionName, {wait: false})).toBeNull();

        const fullSnapshotName = (await client.createFullSnapshot({wait: true}))?.name ?? '';
        expect(fullSnapshotName).not.toBe('');
        expect(await client.deleteFullSnapshot(fullSnapshotName, {wait: false})).toBe(true);
        expect(await client.createFullSnapshot({wait: false})).toBeNull();
    });

    test('shared indexing switch', async () => {
        const status = await client.getSharedIndexing();
        expect(status).toMatchObject({
            configured: expect.any(Boolean) as unknown,
            enabled: expect.any(Boolean) as unknown,
        });
        if (!status.configured) {
            // Without an indexing service configured on the peer, the switch cannot be turned on.
            await expect(client.updateSharedIndexing({enabled: true, wait: true})).rejects.toThrow();
        }
    });

    test('cleanup', async () => {
        expect(await client.deleteCollection(paramsCollectionName)).toBe(true);
        expect(await client.deleteCollection(sparseCollectionName)).toBe(true);
        expect(await client.deleteCollection(textCollectionName)).toBe(true);
        expect(await client.deleteCollection(hybridCollectionName)).toBe(true);
    });
});
