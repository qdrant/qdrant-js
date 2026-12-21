/* eslint-disable @typescript-eslint/no-non-null-assertion -- results of calls that just succeeded */
import {test, describe, expect} from 'vitest';
import {QdrantClient} from '../../src/qdrant-client.js';
import {
    Distance,
    FieldType,
    UpdateStatus,
    ConnectError,
    ConnectErrorCode,
    UpdateResult,
    ListCollectionsResponseSchema,
    UpdateResultSchema,
    SearchPointsSchema,
    CollectionInfoSchema,
    RetrievedPointSchema,
    Datatype,
    Memory,
    TextScoringType,
    TokenizerType,
    IndexingAlgorithm,
    IndexingEffort,
    RescoringStrategy,
    BatchErrorMode,
    QueryBatchErrorCode,
    PrefetchQuerySchema,
    Fusion,
} from '../../src/index.js';
import {create, toJson, MessageInitShape} from '@bufbuild/protobuf';

describe('QdrantClient', () => {
    const semverRegEx =
        /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;
    const client = new QdrantClient();
    const collectionName = 'test_collection';
    const bigInt = BigInt(String(Number.MAX_SAFE_INTEGER + 2));

    test('signal abort: timeout', async () => {
        const client = new QdrantClient({timeout: 0});

        try {
            await expect(client.api('service').healthCheck({})).rejects.toThrowError(ConnectError);
        } catch (e) {
            expect((e as ConnectError).code).toBe(ConnectErrorCode.Canceled);
        }
    });

    test('Qdrant service check', async () => {
        await expect(client.api('service').healthCheck({})).resolves.toMatchObject({
            title: 'qdrant - vector search engine',
            version: expect.stringMatching(semverRegEx) as unknown,
        });
    });

    test('cleanup if collection exists', async () => {
        const response = await client.api('collections').delete({collectionName});
        expect(response.result).toBeTypeOf('boolean');
    });

    test('create collection', async () => {
        const response = await client.api('collections').create({
            collectionName,
            vectorsConfig: {config: {case: 'params', value: {size: 4n, distance: Distance.Dot}}},
            optimizersConfig: {defaultSegmentNumber: 2n},
            replicationFactor: 2,
        });
        expect(response.result).toBe(true);
    });

    test('list collections', async () => {
        expect(toJson(ListCollectionsResponseSchema, await client.api('collections').list({}))).toMatchObject({
            collections: [{name: collectionName}],
        });
    });

    test('create collection alias', async () => {
        const response = await client.api('collections').updateAliases({
            actions: [
                {
                    action: {
                        case: 'createAlias',
                        value: {collectionName, aliasName: `${collectionName}_alias`},
                    },
                },
            ],
        });
        expect(response.result).toBe(true);
    });

    test('create indexes', async () => {
        let updateResult = (
            await client.api('points').createFieldIndex({
                collectionName,
                fieldName: 'city',
                fieldType: FieldType.FieldTypeKeyword,
            })
        ).result!;
        expect(updateResult).toMatchObject<UpdateResult>(
            create(UpdateResultSchema, {
                operationId: expect.any(BigInt) as bigint,
                status: UpdateStatus.Acknowledged,
            }),
        );

        updateResult = (
            await client.api('points').createFieldIndex({
                collectionName,
                fieldName: 'count',
                fieldType: FieldType.FieldTypeInteger,
            })
        ).result!;
        expect(updateResult).toMatchObject<UpdateResult>(
            create(UpdateResultSchema, {
                operationId: expect.any(BigInt) as bigint,
                status: UpdateStatus.Acknowledged,
            }),
        );

        updateResult = (
            await client.api('points').createFieldIndex({
                collectionName,
                fieldName: 'coords',
                fieldType: FieldType.FieldTypeGeo,
                wait: true,
            })
        ).result!;
        expect(updateResult).toMatchObject<UpdateResult>(
            create(UpdateResultSchema, {
                operationId: expect.any(BigInt) as bigint,
                status: UpdateStatus.Completed,
            }),
        );
    });

    test('get collection', async () => {
        await expect(client.api('collections').get({collectionName})).resolves.toHaveProperty('result');
    });

    test('insert points', async () => {
        const updateResult = (
            await client.api('points').upsert({
                collectionName,
                wait: true,
                points: [
                    {
                        id: {
                            pointIdOptions: {case: 'num', value: 1n},
                        },
                        vectors: {
                            vectorsOptions: {case: 'vector', value: {data: [0.05, 0.61, 0.76, 0.74]}},
                        },
                        payload: {
                            city: {
                                kind: {case: 'stringValue', value: 'Berlin'},
                            },
                            country: {
                                kind: {case: 'stringValue', value: 'Germany'},
                            },
                            count: {
                                kind: {case: 'integerValue', value: 1000000n},
                            },
                            square: {
                                kind: {case: 'doubleValue', value: 12.5},
                            },
                            coords: {
                                kind: {
                                    case: 'structValue',
                                    value: {
                                        fields: {
                                            lat: {
                                                kind: {case: 'doubleValue', value: 1.0},
                                            },
                                            lon: {
                                                kind: {case: 'doubleValue', value: 2.0},
                                            },
                                        },
                                    },
                                },
                            },
                        },
                    },
                    {
                        id: {
                            pointIdOptions: {case: 'num', value: 2n},
                        },
                        vectors: {
                            vectorsOptions: {case: 'vector', value: {data: [0.19, 0.81, 0.75, 0.11]}},
                        },
                        payload: {
                            city: {
                                kind: {
                                    case: 'listValue',
                                    value: {
                                        values: [
                                            {kind: {case: 'stringValue', value: 'Berlin'}},
                                            {kind: {case: 'stringValue', value: 'London'}},
                                        ],
                                    },
                                },
                            },
                        },
                    },
                    {
                        id: {
                            pointIdOptions: {case: 'num', value: 3n},
                        },
                        vectors: {
                            vectorsOptions: {case: 'vector', value: {data: [0.36, 0.55, 0.47, 0.94]}},
                        },
                        payload: {
                            city: {
                                kind: {
                                    case: 'listValue',
                                    value: {
                                        values: [
                                            {kind: {case: 'stringValue', value: 'Berlin'}},
                                            {kind: {case: 'stringValue', value: 'Moscow'}},
                                        ],
                                    },
                                },
                            },
                        },
                    },
                    {
                        id: {
                            pointIdOptions: {case: 'num', value: 4n},
                        },
                        vectors: {
                            vectorsOptions: {case: 'vector', value: {data: [0.18, 0.01, 0.85, 0.8]}},
                        },
                        payload: {
                            city: {
                                kind: {
                                    case: 'listValue',
                                    value: {
                                        values: [
                                            {kind: {case: 'stringValue', value: 'London'}},
                                            {kind: {case: 'stringValue', value: 'Moscow'}},
                                        ],
                                    },
                                },
                            },
                        },
                    },
                    {
                        id: {
                            pointIdOptions: {case: 'num', value: bigInt},
                        },
                        vectors: {
                            vectorsOptions: {case: 'vector', value: {data: [0.18, 0.01, 0.85, 0.8]}},
                        },
                    },
                    {
                        id: {
                            pointIdOptions: {case: 'uuid', value: '98a9a4b1-4ef2-46fb-8315-a97d874fe1d7'},
                        },
                        vectors: {
                            vectorsOptions: {case: 'vector', value: {data: [0.24, 0.18, 0.22, 0.44]}},
                        },
                        payload: {
                            count: {
                                kind: {
                                    case: 'listValue',
                                    value: {
                                        values: [{kind: {case: 'integerValue', value: 0n}}],
                                    },
                                },
                            },
                        },
                    },
                    {
                        id: {
                            pointIdOptions: {case: 'uuid', value: '98a9a4b1-4ef2-46fb-8315-a97d874fe1d7'},
                        },
                        vectors: {
                            vectorsOptions: {case: 'vector', value: {data: [0.24, 0.18, 0.22, 0.44]}},
                        },
                        payload: {
                            count: {
                                kind: {
                                    case: 'listValue',
                                    value: {
                                        values: [{kind: {case: 'integerValue', value: 0n}}],
                                    },
                                },
                            },
                        },
                    },
                    {
                        id: {
                            pointIdOptions: {case: 'uuid', value: 'f0e09527-b096-42a8-94e9-ea94d342b925'},
                        },
                        vectors: {
                            vectorsOptions: {case: 'vector', value: {data: [0.35, 0.08, 0.11, 0.44]}},
                        },
                        payload: {
                            count: {
                                kind: {
                                    case: 'listValue',
                                    value: {
                                        values: [{kind: {case: 'integerValue', value: 0n}}],
                                    },
                                },
                            },
                        },
                    },
                ],
            })
        ).result!;
        expect(updateResult).toMatchObject<UpdateResult>(
            create(UpdateResultSchema, {
                operationId: expect.any(BigInt) as bigint,
                status: UpdateStatus.Completed,
            }),
        );
    });

    test('retrieve point', async () => {
        const points = (
            await client.api('points').get({
                collectionName,
                ids: [
                    {
                        pointIdOptions: {case: 'num', value: 2n},
                    },
                ],
                withPayload: {
                    selectorOptions: {case: 'enable', value: true},
                },
            })
        ).result;
        expect(toJson(RetrievedPointSchema, points[0])).toMatchObject({
            id: {
                num: '2',
            },
            payload: {
                city: {
                    listValue: {
                        values: [
                            {
                                stringValue: 'Berlin',
                            },
                            {
                                stringValue: 'London',
                            },
                        ],
                    },
                },
            },
        });
    });

    test('retrieve point by uint64 id (BigInt)', async () => {
        const points = (
            await client.api('points').get({
                collectionName,
                ids: [
                    {
                        pointIdOptions: {case: 'num', value: bigInt},
                    },
                ],
            })
        ).result;
        expect(toJson(RetrievedPointSchema, points[0])).toMatchObject({
            id: {
                num: bigInt.toString(),
            },
        });
    });

    test('retrieve points', async () => {
        const points = (
            await client.api('points').get({
                collectionName,
                ids: [
                    {
                        pointIdOptions: {case: 'num', value: 1n},
                    },
                    {
                        pointIdOptions: {case: 'num', value: 2n},
                    },
                ],
            })
        ).result;
        expect(points).toHaveLength(2);
    });

    test('retrieve all points', async () => {
        const result = (await client.api('collections').get({collectionName})).result!;
        expect(toJson(CollectionInfoSchema, result), 'check failed - 7 points expected').toMatchObject({
            pointsCount: '7',
        });
    });

    test('search points', async () => {
        const result = (
            await client
                .api('points')
                .search(create(SearchPointsSchema, {collectionName, vector: [0.2, 0.1, 0.9, 0.7], limit: BigInt(3)}))
        ).result;
        expect(result).toHaveLength(3);
    });

    test('search points filter', async () => {
        const result = (
            await client.api('points').search({
                collectionName,
                filter: {
                    should: [
                        {
                            conditionOneOf: {
                                case: 'field',
                                value: {
                                    key: 'city',
                                    match: {
                                        matchValue: {case: 'keyword', value: 'London'},
                                    },
                                },
                            },
                        },
                    ],
                },
                vector: [0.2, 0.1, 0.9, 0.7],
                limit: 3n,
            })
        ).result;
        expect(result).toHaveLength(2);
    });

    test('search points batch', async () => {
        const result = (
            await client.api('points').searchBatch({
                collectionName,
                searchPoints: [
                    {
                        collectionName,
                        vector: [0.2, 0.1, 0.9, 0.7],
                        limit: 3n,
                        withPayload: {selectorOptions: {case: 'enable', value: true}},
                    },
                    {
                        collectionName,
                        vector: [0.2, 0.1, 0.9, 0.7],
                        limit: 3n,
                        withPayload: {selectorOptions: {case: 'enable', value: true}},
                    },
                ],
            })
        ).result;
        expect(result).toHaveLength(2);
    });

    test('query points filter', async () => {
        const result = (
            await client.api('points').query({
                collectionName,
                filter: {
                    should: [
                        {
                            conditionOneOf: {
                                case: 'field',
                                value: {
                                    key: 'city',
                                    match: {
                                        matchValue: {case: 'keyword', value: 'London'},
                                    },
                                },
                            },
                        },
                    ],
                },
                limit: 3n,
                query: {
                    variant: {
                        case: 'nearest',
                        value: {
                            variant: {
                                case: 'dense',
                                value: {
                                    data: [0.2, 0.1, 0.9, 0.7],
                                },
                            },
                        },
                    },
                },
            })
        ).result;
        expect(result).toHaveLength(2);
    });

    test('BM25 text query on a collection with id tracker params', async () => {
        const textCollectionName = 'test_collection_text';
        await client.api('collections').delete({collectionName: textCollectionName});
        await client.api('collections').create({
            collectionName: textCollectionName,
            vectorsConfig: {
                config: {case: 'params', value: {size: 4n, distance: Distance.Dot, datatype: Datatype.Turbo8}},
            },
            idTracker: {memory: Memory.Cached},
        });

        const info = (await client.api('collections').get({collectionName: textCollectionName})).result;
        expect(info?.config?.params?.idTracker?.memory).toBe(Memory.Cached);
        expect(info?.createdAt).toBeDefined();

        await client.api('points').createFieldIndex({
            collectionName: textCollectionName,
            fieldName: 'title',
            fieldType: FieldType.FieldTypeText,
            fieldIndexParams: {
                indexParams: {
                    case: 'textIndexParams',
                    value: {tokenizer: TokenizerType.Word, scoring: {type: TextScoringType.Bm25}},
                },
            },
            wait: true,
        });
        await client.api('points').upsert({
            collectionName: textCollectionName,
            wait: true,
            points: ['vector search engine', 'relational database'].map((title, i) => ({
                id: {pointIdOptions: {case: 'num', value: BigInt(i + 1)}},
                vectors: {vectorsOptions: {case: 'vector', value: {data: [0.1, 0.2, 0.3, 0.4]}}},
                payload: {title: {kind: {case: 'stringValue', value: title}}},
            })),
        });

        const {result} = await client.api('points').query({
            collectionName: textCollectionName,
            using: 'title',
            query: {variant: {case: 'text', value: {query: 'vector search', scoring: {case: 'bm25', value: {k: 1.5}}}}},
        });
        expect(result.map((point) => point.id?.pointIdOptions.value)).toEqual([1n]);

        await client.api('collections').delete({collectionName: textCollectionName});
    });

    test('code tokenizer matches across naming conventions', async () => {
        const codeCollectionName = 'test_collection_code';
        await client.api('collections').delete({collectionName: codeCollectionName});
        await client.api('collections').create({
            collectionName: codeCollectionName,
            vectorsConfig: {
                config: {case: 'params', value: {size: 4n, distance: Distance.Dot}},
            },
        });

        await client.api('points').createFieldIndex({
            collectionName: codeCollectionName,
            fieldName: 'source',
            fieldType: FieldType.FieldTypeText,
            fieldIndexParams: {
                indexParams: {
                    case: 'textIndexParams',
                    value: {tokenizer: TokenizerType.Code},
                },
            },
            wait: true,
        });
        await client.api('points').upsert({
            collectionName: codeCollectionName,
            wait: true,
            points: [
                {
                    id: {pointIdOptions: {case: 'num', value: 1n}},
                    vectors: {vectorsOptions: {case: 'vector', value: {data: [0.1, 0.2, 0.3, 0.4]}}},
                    payload: {source: {kind: {case: 'stringValue', value: 'fn getUserName() {}'}}},
                },
                {
                    id: {pointIdOptions: {case: 'num', value: 2n}},
                    vectors: {vectorsOptions: {case: 'vector', value: {data: [0.5, 0.6, 0.7, 0.8]}}},
                    payload: {source: {kind: {case: 'stringValue', value: 'fn deleteFile() {}'}}},
                },
            ],
        });

        const {result} = await client.api('points').scroll({
            collectionName: codeCollectionName,
            filter: {
                must: [
                    {
                        conditionOneOf: {
                            case: 'field',
                            value: {
                                key: 'source',
                                match: {matchValue: {case: 'text', value: 'get_user_name'}},
                            },
                        },
                    },
                ],
            },
        });
        expect(result?.map((point) => point.id?.pointIdOptions.value)).toEqual([1n]);

        await client.api('collections').delete({collectionName: codeCollectionName});
    });

    describe('v1.21 API', () => {
        const hybridCollectionName = 'test_collection_hybrid';
        const id = (num: number) => ({pointIdOptions: {case: 'num' as const, value: BigInt(num)}});
        const dense = (data: number[]) => ({variant: {case: 'dense' as const, value: {data}}});
        const sparse = (indices: number[], values: number[]) => ({
            variant: {case: 'sparse' as const, value: {indices, values}},
        });
        const prefetch: MessageInitShape<typeof PrefetchQuerySchema>[] = [
            {query: {variant: {case: 'nearest', value: dense([0.2, 0.1, 0.9, 0.7])}}, using: 'dense', limit: 1n},
            {query: {variant: {case: 'nearest', value: sparse([1, 2], [1.0, 1.0])}}, using: 'text', limit: 10n},
        ];

        test('create collection with indexing effort and rescoring strategy', async () => {
            await client.api('collections').delete({collectionName: hybridCollectionName});
            await client.api('collections').create({
                collectionName: hybridCollectionName,
                vectorsConfig: {
                    config: {case: 'paramsMap', value: {map: {dense: {size: 4n, distance: Distance.Dot}}}},
                },
                sparseVectorsConfig: {map: {text: {}}},
                hnswConfig: {
                    indexingAlgorithm: IndexingAlgorithm.IndexingAlgorithmHnsw,
                    indexingEffort: IndexingEffort.IndexingEffortLow,
                },
                rescoringStrategy: RescoringStrategy.RescoringByShard,
            });
            await client.api('collections').update({
                collectionName: hybridCollectionName,
                strictModeConfig: {enabled: true, requireTenantFilter: true},
            });

            const config = (await client.api('collections').get({collectionName: hybridCollectionName})).result?.config;
            expect(config?.hnswConfig?.indexingEffort).toBe(IndexingEffort.IndexingEffortLow);
            expect(config?.hnswConfig?.indexingAlgorithm).toBe(IndexingAlgorithm.IndexingAlgorithmHnsw);
            expect(config?.rescoringStrategy).toBe(RescoringStrategy.RescoringByShard);
            expect(config?.strictModeConfig?.requireTenantFilter).toBe(true);

            await client.api('collections').update({
                collectionName: hybridCollectionName,
                strictModeConfig: {enabled: false},
            });
            await client.api('points').upsert({
                collectionName: hybridCollectionName,
                wait: true,
                points: [
                    [1, [0.05, 0.61, 0.76, 0.74], [1, 2], [1.0, 0.5]],
                    [2, [0.19, 0.81, 0.75, 0.11], [2, 3], [0.3, 1.0]],
                    [3, [0.36, 0.55, 0.47, 0.94], [7], [1.0]],
                ].map(([num, data, indices, values]) => ({
                    id: id(num as number),
                    vectors: {
                        vectorsOptions: {
                            case: 'vectors',
                            value: {
                                vectors: {
                                    dense: {vector: {case: 'dense', value: {data: data as number[]}}},
                                    text: {
                                        vector: {
                                            case: 'sparse',
                                            value: {indices: indices as number[], values: values as number[]},
                                        },
                                    },
                                },
                            },
                        },
                    },
                })),
            });
        });

        test('per-prefetch scores and weighted DBSF', async () => {
            const {result} = await client.api('points').query({
                collectionName: hybridCollectionName,
                prefetch,
                query: {variant: {case: 'fusion', value: Fusion.RRF}},
                withPrefetchScores: {selectorOptions: {case: 'enable', value: true}},
            });
            expect(result.length).toBeGreaterThan(1);
            result.forEach((point) => expect(point.prefetch).toHaveLength(2));
            // kind unset means the point did not come out of that prefetch; the dense one keeps a single point.
            expect(result.filter((point) => point.prefetch[0].kind.case === 'score')).toHaveLength(1);

            const weighted = await client.api('points').query({
                collectionName: hybridCollectionName,
                prefetch: prefetch.map((p) => ({...p, limit: 10n})),
                query: {variant: {case: 'dbsf', value: {weights: [0.0, 1.0]}}},
            });
            expect(
                weighted.result.filter((point) => point.score > 0).map((point) => point.id?.pointIdOptions.value),
            ).toEqual([1n, 2n]);
        });

        test('approximate sparse search with max_sparse_dims', async () => {
            const {result} = await client.api('points').query({
                collectionName: hybridCollectionName,
                query: {variant: {case: 'nearest', value: sparse([1, 2, 3], [1.0, 0.1, 0.1])}},
                using: 'text',
                params: {maxSparseDims: 1n},
            });
            expect(result.map((point) => point.id?.pointIdOptions.value)).toEqual([1n]);
        });

        test('query batch with per-query errors', async () => {
            const {result} = await client.api('points').queryBatch({
                collectionName: hybridCollectionName,
                queryPoints: [
                    {
                        collectionName: hybridCollectionName,
                        query: {variant: {case: 'nearest', value: dense([0.2, 0.1, 0.9, 0.7])}},
                        using: 'dense',
                        limit: 2n,
                    },
                    {
                        collectionName: hybridCollectionName,
                        query: {
                            variant: {case: 'recommend', value: {positive: [{variant: {case: 'id', value: id(1000)}}]}},
                        },
                        using: 'dense',
                    },
                ],
                onError: BatchErrorMode.FailQuery,
            });
            expect(result).toHaveLength(2);
            expect(result[0].result).toHaveLength(2);
            expect(result[0].error).toBeUndefined();
            expect(result[1].error?.code).toBe(QueryBatchErrorCode.PointNotFound);
            expect(result[1].error?.pointId?.pointIdOptions.value).toBe(1000n);
        });

        test('snapshots without waiting', async () => {
            const created = await client.api('snapshots').create({collectionName: hybridCollectionName, wait: true});
            const snapshotName = created.snapshotDescription?.name ?? '';
            expect(snapshotName).not.toBe('');
            await client.api('snapshots').delete({collectionName: hybridCollectionName, snapshotName, wait: false});

            const pending = await client.api('snapshots').create({collectionName: hybridCollectionName, wait: false});
            expect(pending.snapshotDescription).toBeUndefined();
        });

        test('shard history in collection cluster info', async () => {
            const {localShards} = await client.api('collections').collectionClusterInfo({
                collectionName: hybridCollectionName,
            });
            expect(localShards.length).toBeGreaterThan(0);
            // `history` is only reported in distributed mode.
            localShards.forEach((shard) => shard.history?.generations.forEach((g) => expect(g.id).not.toBe('')));

            await client.api('collections').delete({collectionName: hybridCollectionName});
        });
    });
});
