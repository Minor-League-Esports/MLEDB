import { FilterQuery, MikroORM, Populate } from "@mikro-orm/core";
import { inject, injectable } from "inversify";
import { DraftOrder } from "../../models/db/DraftOrder/DraftOrder.type";
import { TYPES } from "../types";

export interface IDraftOrderService {
    getDraftOrders(q: FilterQuery<DraftOrder>, populate?: Populate<DraftOrder>): Promise<Array<DraftOrder>>;
}

@injectable()
export class DraftOrderService implements IDraftOrderService {
    @inject(TYPES.ORM) orm: MikroORM;

    getDraftOrders(q: FilterQuery<DraftOrder>, populate?: Populate<DraftOrder>): Promise<Array<DraftOrder>> {
        return this.orm.em.find(DraftOrder, q, { populate });
    }
}
