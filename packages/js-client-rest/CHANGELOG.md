# @qdrant/js-client-rest

## v1.21.1

### Patch Changes

- `count` now accepts and forwards the optional read consistency setting.
- `recoverSnapshot` forwards `wait: false` to the server and returns `true` when recovery is queued (HTTP 202).
- `updateVectors` forwards `update_filter`, which it previously dropped
- Aborting a request through its own `signal` now works when a client timeout is set, and is no longer reported as `QdrantClientTimeoutError`
- `QdrantClientResourceExhaustedError.retry_after` uses the whole `Retry-After` header instead of only its first digit
- `QdrantClientUnexpectedResponseError` truncates long response bodies to the intended maximum length
- Updated `undici` to 7.30.5

## v1.21.0

### Minor Changes

- Qdrant v1.21.0 API
- HNSW `indexing_algorithm` (`auto`/`hnsw`) and `indexing_effort` (`low`/`medium`/`high`/`xhigh`); `ef_construct` is now optional in `HnswConfig`
- Strict mode `require_tenant_filter`
- Collection `rescoring_strategy` (`auto`/`by_segment`/`by_shard`), forwarded by `createCollection` and `recreateCollection`; `updateCollection` already spreads its args
- `query` forwards `with_prefetch_scores`; scored points then carry `prefetch` (score per prefetch, `null` if the point was not in it)
- `queryBatch` forwards `on_error` (`fail_batch`/`fail_query`); with `fail_query` each `QueryResponse` may carry an `error` (`QueryBatchError`)
- Weighted DBSF: `{dbsf: {weights}}` query
- `max_sparse_dims` search param for approximate sparse search
- `HardwareUsage` fields are all optional, plus `remote_io_cached_read`, `remote_io_non_cached_read`, `updated_bytes`, `updated_indexed_bytes`
- Added `getSharedIndexing` and `updateSharedIndexing` (`/cluster/settings/shared_indexing`)
- `queryGroups` now forwards `lookup_from`, which it previously dropped
- Snapshot methods called with `wait: false` no longer throw: the server answers 202 Accepted without a result, which the client rejected as an unexpected response.
  `createSnapshot`, `createFullSnapshot` and `createShardSnapshot` return `null` in that case (the latter two are now typed `SnapshotDescription | null`), the delete and
  shard recover methods return `true`

## v1.20.0

### Minor Changes

- Qdrant v1.20.0 API
- BM25 ranking over text indexes: `scoring` on text index params, and a `text` query for `query`/`queryBatch`/`queryGroups` (field named by `using`)
- `substring` match condition for keyword fields
- `nested` option on payload index params, to index every object of an array as its own entry
- `max`, `min` and `acosh` formula expressions
- `turbo8` and `turbo16` vector datatypes, `bits8` TurboQuant bit size
- Added `id_tracker` (point id tracker params) to `createCollection` and `recreateCollection`; collection info now reports `created_at`
- `code` tokenizer for text indexes (source-code identifier splitting)

## v1.19.0

### Breaking Changes

- Removed `search`, `searchBatch`, `searchPointGroups`, `recommend`, `recommendBatch`, `recommend_batch`, `recommendPointGroups`, `discoverPoints` and `discoverBatchPoints`,
  following Qdrant dropping the corresponding endpoints from its OpenAPI spec. Use `query`, `queryBatch` and `queryGroups` instead:

    | Removed                | Replacement                                       |
    | ---------------------- | ------------------------------------------------- |
    | `search`               | `query`                                           |
    | `searchBatch`          | `queryBatch`                                      |
    | `searchPointGroups`    | `queryGroups`                                     |
    | `recommend`            | `query` with a `recommend` query                  |
    | `recommendBatch`       | `queryBatch` with `recommend` queries             |
    | `recommendPointGroups` | `queryGroups` with a `recommend` query            |
    | `discoverPoints`       | `query` with a `discover` or `context` query      |
    | `discoverBatchPoints`  | `queryBatch` with `discover` or `context` queries |

    The request types that came with them are gone from `Schemas` as well: `SearchRequest`, `SearchRequestBatch`, `SearchGroupsRequest`, `RecommendRequest`,
    `RecommendRequestBatch`, `RecommendGroupsRequest`, `DiscoverRequest`, `DiscoverRequestBatch`, `RecommendExample`, `ContextExamplePair`, `NamedVector`,
    `NamedSparseVector`, `NamedVectorStruct` and `UsingVector`.

    Note that `query` and friends return `{points: [...]}` rather than a bare array.

### Minor Changes

- Qdrant v1.19.0 API
- Added `getQuotas` and `updateQuotas` for the cluster-wide quota API
- Added `payload` (payload storage params) and `metadata` parameters to `createCollection` and `recreateCollection`
- `max_disk_usage_percent` moved off `strict_mode_config` — it is now a cluster-wide setting on `updateQuotas`, alongside `max_resident_memory_percent` and `release_margin_percent`

## v1.18.0

### Minor Changes

- Qdrant v1.18.0 API
- Added `createVectorName` method
- Added `deleteVectorName` method
- Added `per_collection` parameter to `clusterTelemetry`

## v1.17.0

### Minor Changes

- Qdrant v1.17.0 API
- Added `listShardKeys` method
- Added `clusterTelemetry` method
- Added `getOptimizations` method
- Added `timeout` parameter to write operations: `updateVectors`, `deleteVectors`, `setPayload`, `overwritePayload`, `deletePayload`, `clearPayload`, `batchUpdate`

## v1.16.2

### Patch Changes

- Add provenance statement for this package

## v1.16.1

### Patch Changes

- Patch update for Qdrant v1.16.0 API
- Use `Schemas["MyType"]` in arguments for better navigability.

## 1.16.0

### Minor Changes

- Qdrant v1.16.0 API
- Breaking: removed `/locks` API
- Breaking: removed `init_from` parameter from collection creation
- Breaking: removed `vectors_count` from collection info
- Added explicit return types for all API methods

## 1.15.1

### Minor Changes

- Implement missing `updateCollectionCluster` API

## 1.15.0

### Minor Changes

- Qdrant v1.15.0 API

## 1.14.1

### Minor Changes

- Update undici to ^6.0.0
- Drop support for Node.js < 18.17.0 (because of undici)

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

## 1.8.2

### Patch Changes

- [#70](https://github.com/qdrant/qdrant-js/pull/70) Bump undici from 5.28.3 to 5.28.4

## 1.8.1

### Patch Changes

- [#67](https://github.com/qdrant/qdrant-js/pull/67) Update dependencies for @qdrant/openapi-typescript-fetch to 1.2.6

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

## 1.2.0

### Minor Changes

- [`5413e88`](https://github.com/qdrant/qdrant-js/commit/5413e887a687c90cdc53569207f9fee616552e0c) Thanks [@IvanPleshkov](https://github.com/IvanPleshkov)! - v1.2.0 API (#18)

## 1.1.6

### Patch Changes

- [`1f0605a`](https://github.com/qdrant/qdrant-js/commit/1f0605ab455d4dadf5940dbe2760c5d4092fddd6) Thanks [@Rendez](https://github.com/Rendez)! - Use @qdrant/openapi-typescript-fetch as dependency

## 1.1.5

### Patch Changes

- [#13](https://github.com/qdrant/qdrant-js/pull/13) [`a483121`](https://github.com/qdrant/qdrant-js/commit/a483121091a36bffa9b5b894a7e7aa0c2ad66e0b) Thanks [@Rendez](https://github.com/Rendez)! - Fix npm install script of dependency for Windows envs

## 1.1.4

### Patch Changes

- [#10](https://github.com/qdrant/qdrant-js/pull/10) [`cbc27fa`](https://github.com/qdrant/qdrant-js/commit/cbc27fa3b75b5ff81effa8e0170e4ecc76fa5ea6) Thanks [@generall](https://github.com/generall)! - Add missing offset param in scroll

## 1.1.2

### Patch Changes

- [#6](https://github.com/qdrant/qdrant-js/pull/6) [`4420c5f`](https://github.com/qdrant/qdrant-js/commit/4420c5f5bb2a8f2cebc56b34c80c003ad77f5805) Thanks [@Rendez](https://github.com/Rendez)! - Move examples into another folder and expanded documentation

- [#6](https://github.com/qdrant/qdrant-js/pull/6) [`4420c5f`](https://github.com/qdrant/qdrant-js/commit/4420c5f5bb2a8f2cebc56b34c80c003ad77f5805) Thanks [@Rendez](https://github.com/Rendez)! - Fixes issue on Webpack and potentially other bundles to target ESM files when bundling.

- [#6](https://github.com/qdrant/qdrant-js/pull/6) [`4420c5f`](https://github.com/qdrant/qdrant-js/commit/4420c5f5bb2a8f2cebc56b34c80c003ad77f5805) Thanks [@Rendez](https://github.com/Rendez)! - Fixes default parameter host=localhost resolving to ipv6 ::1 since Node 17 by using 127.0.0.1 instead.
