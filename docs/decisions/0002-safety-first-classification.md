# ADR 0002: Use union for attention and intersection for side effects

## Decision

During classifier migration or redundant evaluation:

- operator attention is required when either classifier requests human review;
- automatic replies are allowed only when both classifiers explicitly agree;
- high risk always escalates;
- traces persist bounded decisions and digests, not raw email text.

## Why

False automation is more expensive than a missed convenience. This rule allows gradual classifier evolution while keeping human review conservative and observable.

