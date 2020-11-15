export const TYPES = {
    // Services
    MatchService: Symbol.for("MatchService"),
    FixtureService: Symbol.for("FixtureService"),
    DivisionService: Symbol.for("DivisionService"),
    LeagueService: Symbol.for("LeagueService"),
    PlayerService: Symbol.for("PlayerService"),
    PlayerAccountService: Symbol.for("PlayerAccountService"),
    TeamService: Symbol.for("TeamService"),

    // Singletons
    ORM: Symbol.for("ORM"),
    Redis: Symbol.for("REDIS")
}