# ADR 0003: Activate immutable, profile-scoped releases

## Decision

Every release carries a profile, source hash and expected production parent. A candidate is verified before activation; the active pointer changes only after candidate health passes. Post-activation failure restores the previous pointer.

Release identifiers are immutable. Reusing an identifier is valid only for an identical manifest. Retention must protect current and previous releases.

## Why

The deployment process becomes a testable state transition rather than a sequence of shell commands. Independent profile pointers prevent a shared-code change from coupling two production releases.

