# @qdrant/js-client-grpc

## 1.21.1

### Patch Changes

- Rate-limited requests now surface `QdrantClientResourceExhaustedError`, with `retry_after` using the whole `retry-after` header instead of only its first digit
- Aborting a request through its own `signal` now works when a client timeout is set
- Updated `@bufbuild/protobuf` to 2.17 and `@connectrpc/connect`, `@connectrpc/connect-node` to 2.4

## 1.21.0

### Minor Changes

- Qdrant v1.21.0 API: `IndexingAlgorithm`/`IndexingEffort` on `HnswConfigDiff`, `StrictModeConfig.require_tenant_filter`, `RescoringStrategy` on create/update collection and
  `CollectionConfig`, `QueryPoints.with_prefetch_scores` and `ScoredPoint.prefetch` (`PrefetchResult`), `SearchParams.max_sparse_dims`,
  weighted `Dbsf` query, `QueryBatchPoints.on_error` and `BatchResult.error` (`QueryBatchError`), `wait` on snapshot create/delete requests
- `HardwareUsage` fields are now `optional` upstream, so they are typed `bigint | undefined`; new `remoteIoCachedRead`, `remoteIoNonCachedRead`, `updatedBytes`, `updatedIndexedBytes`
- `CreateSnapshotResponse.snapshotDescription` is unset when the snapshot is requested with `wait: false`
- The package index re-exported a stale `common_pb` (left over from `common.proto`, renamed to `qdrant_common.proto` in 1.17), so the exported `Match` type and `MatchSchema` lacked
  `substring`, and `SliceCondition` was not exported at all. It now re-exports `qdrant_common_pb`, and the stale file is removed

## 1.20.0

### Minor Changes

- Qdrant v1.20.0 API: BM25 `TextQuery` and `TextScoringParams`, `Match.substring`, `nested` index params, `max`/`min`/`acosh` expressions,
  `Datatype.Turbo8`/`Turbo16`, `TurboQuantBitSize.Bits8`, `IdTrackerParams`, `CollectionInfo.created_at`, `TokenizerType.Code`

## 1.19.0

### Minor Changes

- Qdrant v1.19.0 API
- The `Search`, `SearchBatch`, `SearchGroups`, `Recommend`, `RecommendBatch`, `RecommendGroups`, `Discover` and `DiscoverBatch` RPCs are marked deprecated upstream. Use `Query`, `QueryBatch` and `QueryGroups` instead.
- `StrictModeConfig.max_disk_usage_percent` is gone, superseded by the cluster-wide quota config, and `max_resident_memory_percent` is deprecated with removal planned for 1.21. The quota API itself is REST-only for now.

## 1.18.0

### Minor Changes

- Qdrant v1.18.0 API

## 1.17.0

### Minor Changes

- Qdrant v1.17.0 API

## 1.16.2

### Patch Changes

- Add provenance statement for this package

## 1.16.1

### Patch Changes

- No changes

## 1.16.0

### Minor Changes

- Qdrant v1.16.0 API
- Breaking: removed `/locks` API
- Breaking: removed `init_from` parameter from collection creation
- Breaking: removed `vectors_count` from collection info
- Breaking: Updated `@connectrpc/connect` dependency to v2
- Added option to disable gRPC channel compression

## 1.15.1

### Minor Changes

- no changes

## 1.15.0

### Minor Changes

- Qdrant v1.15.0 API

## 1.14.1

### Minor Changes

- no changes

## 1.14.0

### Minor Changes

- Qdrant v1.14.0 API

## 1.13.0

### Minor Changes

- Qdrant v1.13.0 API

## 1.12.0

### Minor Changes

- Qdrant v1.12.0 API

## 1.11.0

### Minor Changes

- Qdrant v1.11.0 API

## 1.10.0

### Minor Changes

- Qdrant v1.10.0 API

## 1.9.0

### Minor Changes

- Qdrant v1.9.0 API

## 1.8.0

### Minor Changes

- Qdrant v1.8.0 API
- [#62](https://github.com/qdrant/qdrant-js/pull/62) Thanks [@Rendez](https://github.com/Rendez) and [@kartik-gupta-ij](https://github.com/kartik-gupta-ij)! - Implement BigInt support

## 1.7.0

### Minor Changes

- Qdrant v1.7.0 API
- [#54](https://github.com/qdrant/qdrant-js/pull/54) Thanks Mohamed Morad (Morad-m11)! - recommendBatch mispell

## 1.6.0

### Minor Changes

- Qdrant v1.6.0 API

## 1.5.0

### Minor Changes

- Qdrant v1.5.0 API

## 1.4.0

### Minor Changes

- Qdrant v1.4.0 API

## 1.3.0

### Minor Changes

- Qdrant v1.3.0 API

## 1.2.2

### Patch Changes

- [#27](https://github.com/qdrant/qdrant-js/pull/27) [`1e849ae`](https://github.com/qdrant/qdrant-js/commit/1e849aea8596c2f972ee602f604fe77adf136dbf) Thanks [@Rendez](https://github.com/Rendez)! - gRPC with direct NPM dependency to avoid local .tgz problems

## 1.2.1

### Patch Changes

- [#24](https://github.com/qdrant/qdrant-js/pull/24) [`fb009e1`](https://github.com/qdrant/qdrant-js/commit/fb009e1efec42b6383a6f0e764312a39808ee932) Thanks [@Rendez](https://github.com/Rendez)! - Added gRPC client

- [`38419ae`](https://github.com/qdrant/qdrant-js/commit/38419ae6b030f0535c74050cc73bd4a02f755028) Thanks [@Rendez](https://github.com/Rendez)! - Re-export custom errors on entry files
