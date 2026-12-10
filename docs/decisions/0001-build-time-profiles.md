# ADR 0001 — Build each product from its own application

## Decision

Each product has its own Next.js application and build entry point in the monorepo. The application owns its product profile and runtime. Both applications import the shared mail contracts and validation rules.

## Why

Each build has one runtime, one capability map and one release identity. The application path identifies the product at build time.

## Consequences

- Each application owns its domain code, workers, persistence and credentials.
- Each product has its own build, verification and rollback targets.
- The public demo lists the inputs of each build with synthetic paths.

