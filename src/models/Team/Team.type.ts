import {Field, ObjectType} from "type-graphql";
import {Collection, Entity, ManyToOne, OneToMany, OneToOne, PrimaryKey} from "@mikro-orm/core";
import {TeamInput} from "./Team.inputs";
import {Player} from "../Player/Player.type";
import {Division} from "../Division/Division.type";

@Entity()
@ObjectType()
export class Team {
    constructor(input: TeamInput) {
        /*
            Assign all values from your CreateTeamInput here
        */
        Object.assign(this, input);
    }

    /*
        Put your properties here
    */
    @PrimaryKey()
    @Field(() => String)
    name: string;

    @OneToMany(() => Player, p => p.team)
    @Field(() => [Player], {defaultValue: []})
    players = new Collection<Player>(this);

    @ManyToOne(() => Division, {default: "N/A"})
    @Field(() => Division)
    division: Division

    @OneToOne({entity: () => Player, nullable: true})
    @Field(() => Player, {nullable: true})
    generalManager: Player

    @OneToOne({entity: () => Player, nullable: true})
    @Field(() => Player, {nullable: true})
    assistantGeneralManager: Player

    @OneToMany(()=>Player)
    @Field(()=>[Player])
    captains = new Collection<Player>(this);

    @OneToOne({entity: () => Player, nullable: true})
    @Field(() => Player, {nullable: true})
    prSupport: Player

    @Field(() => Number, {defaultValue: 0})
    averageSalary: number

    @Field(() => Number, {defaultValue: 0})
    totalSalary: number
}