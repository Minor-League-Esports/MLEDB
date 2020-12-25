import {Arg, Mutation, Query, Resolver} from "type-graphql";
import {Division} from "./Division.type";
import {DivisionInput, DivisionQuery} from "./Division.inputs";
import {lazyInject} from "../../../services/inversify.config";
import {TYPES} from "../../../services/types";
import {injectable} from "inversify";
import {IDivisionService} from "../../../services/Division/DivisionService";


@Resolver(of => Division)
@injectable()
export class DivisionResolver {
    @lazyInject(TYPES.DivisionService) divisionService: IDivisionService;

    // Return all instances of Division
    @Query(() => [Division])
    async allDivisions() {
        return this.divisionService.getAllDivisions()
    }

    @Query(() => Division)
    async division(@Arg("name") name: string) {
        return this.divisionService.getDivisionByName(name, true);
    }

    @Query(() => [Division])
    async divisions(@Arg("q") q: DivisionQuery) {
        return this.divisionService.getDivisions(q, true);
    }

    @Mutation(() => Division)
    async createDivision(@Arg("data") data: DivisionInput) {
        return this.divisionService.createDivision(data);
    }

    @Mutation(() => Division)
    async updateDivision(@Arg("data") data: DivisionInput, @Arg("name") name: string) {
        return this.divisionService.updateDivision(data, name);
    }
}