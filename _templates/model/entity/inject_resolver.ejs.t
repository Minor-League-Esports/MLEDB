---
inject: true
to: src/models/Resolvers.ts
after: \[any, ...any\[\]\] = \[
skip_if: <%= Name %>Resolver,
---

    <%= Name %>Resolver,