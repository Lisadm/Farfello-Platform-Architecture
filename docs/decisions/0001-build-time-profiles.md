# ADR 0001: Select product profiles at build time

## Decision

One neutral application host builds one product profile at a time. The selected profile is represented by a static generated import. Requests, cookies, URLs, browser storage and runtime environment values cannot change the profile.

## Why

Runtime switching turns isolation into a branch inside one process. Build-time selection makes the boundary inspectable: each artifact has one runtime, one capability map and one release identity.

## Consequences

- shared UI and contracts remain profile-neutral;
- persistence, credentials and adapters remain inside the selected runtime;
- CI builds every profile and checks that bundles do not contain the other runtime;
- products can be released and rolled back independently.

