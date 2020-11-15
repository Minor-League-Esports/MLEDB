---
inject: true
to: src/services/inversify.config.ts
after: \/\/ Service bindings
---

    myContainer.bind<I<%= Name %>Service>(TYPES.<%= Name %>Service).to(<%= Name %>Service);