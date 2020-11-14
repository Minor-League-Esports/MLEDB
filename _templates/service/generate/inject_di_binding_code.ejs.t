---
inject: true
to: src/services/inversify.config.ts
at_line: 20
---

    myContainer.bind<I<%= Name %>Service>(TYPES.<%= Name %>Service).to(<%= Name %>Service);