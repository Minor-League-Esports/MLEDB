---
inject: true
to: src/models/Resolvers.ts
at_line: 0
skip_if: \{<%= Name %>Resolver\}
---

import {<%= Name %>Resolver} from "./db/<%= Name %>/<%= Name %>.resolver";