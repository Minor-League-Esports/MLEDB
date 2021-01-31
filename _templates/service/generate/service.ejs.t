---
to: src/services/<%= Name %>/<%= Name %>Service.ts
---
import {inject, injectable} from "inversify";
import {TYPES} from "../types";

export interface I<%= Name %>Service {

}

@injectable()
export class <%= Name %>Service implements I<%= Name %>Service {

}