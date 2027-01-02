# @qdrant/qdrant-js

## v1.21.1

### Patch Changes

- Updated dependencies
    - @qdrant/js-client-grpc@1.21.1
    - @qdrant/js-client-rest@1.21.1

## v1.21.0

### Minor Changes

- Qdrant v1.21.0 API
- Updated dependencies
    - @qdrant/js-client-grpc@1.21.0
    - @qdrant/js-client-rest@1.21.0

## v1.20.0

### Minor Changes

- Qdrant v1.20.0 API (including `code` tokenizer for text indexes)
- Updated dependencies
    - @qdrant/js-client-grpc@1.20.0
    - @qdrant/js-client-rest@1.20.0

## v1.19.0

### Breaking Changes

- The REST client dropped `search`, `searchBatch`, `searchPointGroups`, `recommend`, `recommendBatch`, `recommend_batch`, `recommendPointGroups`,
  `discoverPoints` and `discoverBatchPoints`. Use `query`, `queryBatch` and `queryGroups` instead — see the `@qdrant/js-client-rest` changelog for
  the full mapping. The gRPC client still exposes the corresponding RPCs, deprecated but functional.

### Minor Changes

- Qdrant v1.19.0 API
- Updated dependencies
    - @qdrant/js-client-grpc@1.19.0
    - @qdrant/js-client-rest@1.19.0

## v1.18.0

### Minor Changes

- Qdrant v1.18.0 API
- Updated dependencies
    - @qdrant/js-client-grpc@1.18.0
    - @qdrant/js-client-rest@1.18.0

## v1.17.0

### Minor Changes

- Qdrant v1.17.0 API
- Updated dependencies
    - @qdrant/js-client-grpc@1.17.0
    - @qdrant/js-client-rest@1.17.0

## v1.16.2

### Patch Changes

- Add provenance statement for this package

## v1.16.1

### Patch Changes

- rest: Patch update for Qdrant v1.16.0 API

## 1.16.0

### Minor Changes

- Qdrant v1.16.0 API
- Breaking: removed `/locks` API
- Breaking: removed `init_from` parameter from collection creation
- Breaking: removed `vectors_count` from collection info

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

### Patch Changes

- Updated dependencies []:
    - @qdrant/js-client-grpc@1.14.0
    - @qdrant/js-client-rest@1.14.0

## 1.13.0

### Minor Changes

- Qdrant v1.13.0 API

### Patch Changes

- Updated dependencies []:
    - @qdrant/js-client-grpc@1.13.0
    - @qdrant/js-client-rest@1.13.0

## 1.12.0

### Minor Changes

- Qdrant v1.12.0 API

### Patch Changes

- Updated dependencies []:
    - @qdrant/js-client-grpc@1.12.0
    - @qdrant/js-client-rest@1.12.0

## 1.11.0

### Minor Changes

- Qdrant v1.11.0 API

### Patch Changes

- Updated dependencies []:
    - @qdrant/js-client-grpc@1.11.0
    - @qdrant/js-client-rest@1.11.0

## 1.10.0

### Minor Changes

- Qdrant v1.10.0 API

### Patch Changes

- Updated dependencies []:
    - @qdrant/js-client-grpc@1.10.0
    - @qdrant/js-client-rest@1.10.0

## 1.9.0

### Minor Changes

- Qdrant v1.9.0 API

### Patch Changes

- Updated dependencies []:
    - @qdrant/js-client-grpc@1.9.0
    - @qdrant/js-client-rest@1.9.0

## 1.8.2

### Patch Changes

- [#70](https://github.com/qdrant/qdrant-js/pull/70) Bump undici from 5.28.3 to 5.28.4
- Updated dependencie []:
    - @qdrant/js-client-rest@1.8.2

## 1.8.1

### Patch Changes

- [#67](https://github.com/qdrant/qdrant-js/pull/67) Update dependencies for @qdrant/openapi-typescript-fetch to 1.2.6
- Updated dependencie []:
    - @qdrant/js-client-rest@1.8.1

## 1.8.0

### Minor Changes

- Qdrant v1.8.0 API

### Patch Changes

- [`65`](https://github.com/qdrant/qdrant-js/pull/65) Thanks [@andreban](https://https://github.com/andreban)! - Fix typo in qdrant-js/README.md
- Updated dependencies []:
    - @qdrant/js-client-grpc@1.8.0
    - @qdrant/js-client-rest@1.8.0

## 1.7.0

### Minor Changes

- Qdrant v1.7.0 API

### Patch Changes

- Updated dependencies []:
    - @qdrant/js-client-grpc@1.7.0
    - @qdrant/js-client-rest@1.7.0

## 1.6.0

### Minor Changes

- Qdrant v1.6.0 API

### Patch Changes

- Updated dependencies []:
    - @qdrant/js-client-grpc@1.6.0
    - @qdrant/js-client-rest@1.6.0

## 1.5.0

### Minor Changes

- Qdrant v1.5.0 API

### Patch Changes

- Updated dependencies []:
    - @qdrant/js-client-grpc@1.5.0
    - @qdrant/js-client-rest@1.5.0

## 1.4.0

### Minor Changes

- Qdrant v1.4.0 API

### Patch Changes

- Updated dependencies []:
    - @qdrant/js-client-grpc@1.4.0
    - @qdrant/js-client-rest@1.4.0

## 1.3.0

### Minor Changes

- Qdrant v1.3.0 API

### Patch Changes

- Updated dependencies []:
    - @qdrant/js-client-grpc@1.3.0
    - @qdrant/js-client-rest@1.3.0

## 1.2.2

### Patch Changes

- Updated dependencies [[`1e849ae`](https://github.com/qdrant/qdrant-js/commit/1e849aea8596c2f972ee602f604fe77adf136dbf)]:
    - @qdrant/js-client-grpc@1.2.2
    - @qdrant/js-client-rest@1.2.2

## 1.2.1

### Patch Changes

- [#24](https://github.com/qdrant/qdrant-js/pull/24) [`fb009e1`](https://github.com/qdrant/qdrant-js/commit/fb009e1efec42b6383a6f0e764312a39808ee932) Thanks [@Rendez](https://github.com/Rendez)! - Added gRPC client

- Updated dependencies [[`fb009e1`](https://github.com/qdrant/qdrant-js/commit/fb009e1efec42b6383a6f0e764312a39808ee932), [`38419ae`](https://github.com/qdrant/qdrant-js/commit/38419ae6b030f0535c74050cc73bd4a02f755028)]:
    - @qdrant/js-client-grpc@1.2.1
    - @qdrant/js-client-rest@1.2.1

## 1.2.0

### Minor Changes

- Updated dependencies [[`5413e88`](https://github.com/qdrant/qdrant-js/commit/5413e887a687c90cdc53569207f9fee616552e0c)]:
    - @qdrant/js-client-rest@1.2.0

## 1.1.6

### Patch Changes

- Updated dependencies [[`1f0605a`](https://github.com/qdrant/qdrant-js/commit/1f0605ab455d4dadf5940dbe2760c5d4092fddd6)]:
    - @qdrant/js-client-rest@1.1.6

## 1.1.5

### Patch Changes

- Updated dependencies [[`a483121`](https://github.com/qdrant/qdrant-js/commit/a483121091a36bffa9b5b894a7e7aa0c2ad66e0b)]:
    - @qdrant/js-client-rest@1.1.5

## 1.1.4

### Patch Changes

- [#10](https://github.com/qdrant/qdrant-js/pull/10) [`cbc27fa`](https://github.com/qdrant/qdrant-js/commit/cbc27fa3b75b5ff81effa8e0170e4ecc76fa5ea6) Thanks [@generall](https://github.com/generall)! - Add missing offset param in scroll

- Updated dependencies [[`cbc27fa`](https://github.com/qdrant/qdrant-js/commit/cbc27fa3b75b5ff81effa8e0170e4ecc76fa5ea6)]:
    - @qdrant/js-client-rest@1.1.4

## 1.1.2

### Patch Changes

- [#6](https://github.com/qdrant/qdrant-js/pull/6) [`4420c5f`](https://github.com/qdrant/qdrant-js/commit/4420c5f5bb2a8f2cebc56b34c80c003ad77f5805) Thanks [@Rendez](https://github.com/Rendez)! - Fixes issue on Webpack and potentially other bundles to target ESM files when bundling.

- Updated dependencies [[`4420c5f`](https://github.com/qdrant/qdrant-js/commit/4420c5f5bb2a8f2cebc56b34c80c003ad77f5805), [`4420c5f`](https://github.com/qdrant/qdrant-js/commit/4420c5f5bb2a8f2cebc56b34c80c003ad77f5805), [`4420c5f`](https://github.com/qdrant/qdrant-js/commit/4420c5f5bb2a8f2cebc56b34c80c003ad77f5805)]:
    - @qdrant/js-client-rest@1.1.2
