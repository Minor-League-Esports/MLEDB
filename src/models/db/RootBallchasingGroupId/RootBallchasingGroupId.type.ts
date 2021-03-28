import {Field, ObjectType} from "type-graphql";
import {Entity, Enum, PrimaryKey, Property} from "@mikro-orm/core";
import {RootBallchasingGroupIdInput} from "./RootBallchasingGroupId.inputs";
import {BaseEntity} from "../BaseEntity/BaseEntity.type";
import { RootBallchasingGroup } from "../Enums/RootBallchasingGroup";

@Entity()
@ObjectType()
export class RootBallchasingGroupId extends BaseEntity {
    constructor(input: RootBallchasingGroupIdInput){
    super();
        /*
            Assign all values from your CreateRootBallchasingGroupIdInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(()=>Number)
    id: number;

    @Enum(() => RootBallchasingGroup)
    @Field(() => RootBallchasingGroup)
    group: RootBallchasingGroup;

    @Property()
    @Field(() => String)
    groupId: string;
}