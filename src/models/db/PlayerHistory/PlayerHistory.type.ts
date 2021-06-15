import { Field, ObjectType } from "type-graphql";
import { Entity, PrimaryKey, Property } from "@mikro-orm/core";
import { PlayerHistoryInput } from "./PlayerHistory.inputs";
import { Player, PlayerCore } from "../Player/Player.type";

@Entity({ tableName: "player_history" })
@ObjectType()
export class PlayerHistory extends PlayerCore {
    constructor(input?: PlayerHistoryInput) {
        /*
            Assign all values from your CreatePlayerHistoryInput here
        */
        super();
        if (input) Object.assign(this, input);
    }

    @Property({
        defaultRaw: "CURRENT_TIMESTAMP",
        columnType: "timestamp",
        onCreate: () => new Date(),
    })
    @Field(() => Date)
    timestamp: Date;

    static create(input: Player): PlayerHistory {
        let output = new PlayerHistory();
        output = Object.assign(output, input as PlayerCore) as PlayerHistory;
        return output;
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => Number)
    historyId: number;
}
