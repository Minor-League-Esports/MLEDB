import {Arg, Query, Resolver} from "type-graphql";
import {Division} from "./Division.type";
import {DivisionQuery} from "./Division.inputs";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {injectable} from "inversify";
import {IDivisionService} from "../../../services/Division/DivisionService";


@Resolver(() => Division)
@injectable()
export class DivisionResolver {
    @lazyInject(TYPES.DivisionService) divisionService: IDivisionService;

    // Return all instances of Division
    @Query(() => [Division])
    async allDivisions(): Promise<Array<Division>> {
        return this.divisionService.getAllDivisions();
    }

    @Query(() => Division)
    async division(@Arg("name") name: string): Promise<Division> {
        return this.divisionService.getDivisionByName(name, true);
    }

    @Query(() => [Division])
    async divisions(@Arg("q") q: DivisionQuery): Promise<Array<Division>> {
        return this.divisionService.getDivisions(q, true);
    }
}