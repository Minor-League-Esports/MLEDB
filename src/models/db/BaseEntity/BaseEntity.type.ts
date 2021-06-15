import { Property } from "@mikro-orm/core";

export abstract class BaseEntity {
    @Property({ default: "Unknown" })
    created_by: string;

    @Property({
        defaultRaw: "CURRENT_TIMESTAMP",
        columnType: "timestamp",
        onCreate: () => new Date(),
    })
    created_at: Date;

    @Property({ default: "Unknown" })
    updated_by: string;

    @Property({
        defaultRaw: "CURRENT_TIMESTAMP",
        columnType: "timestamp",
        onCreate: () => new Date(),
        onUpdate: () => new Date(),
    })
    updated_at: Date;
}
