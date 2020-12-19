---
inject: true
to: src/models/db/Resolvers.ts
at_line: 0
skip_if: \{<%= Name %>Resolver\}
---

import {<%= Name %>Resolver} from "./<%= Name %>/<%= Name %>.resolver";