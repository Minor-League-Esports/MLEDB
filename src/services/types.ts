export const TYPES = {
    // Services
    LeagueService: Symbol.for("LeagueService"),
    PlayerService: Symbol.for("PlayerService"),
    PlayerAccountService: Symbol.for("PlayerAccountService"),
    TeamService: Symbol.for("TeamService"),

    // Singletons
    ORM: Symbol.for("ORM"),
    Redis: Symbol.for("REDIS")
}