
import {inject, injectable} from "inversify";
import {Fixture} from "../../models/db/Fixture/Fixture.type";
import {FixtureInput, FixtureQuery} from "../../models/db/Fixture/Fixture.inputs";
import {TYPES} from "../types";
import {MikroORM, Populate} from "@mikro-orm/core";


export interface IFranchiseStaffService {

}

// @injectable()
// export class FranchiseStaffService implements IFranchiseStaffService {

// }