// TODO: Probably want to go back to using strings here
// I was trying to do some fucky stuff with allowing re-queues if your state is above a certain value
// Hasn't worked out yet
export enum ScrimState {
    GO_TO_COLLECT_SETTINGS = 100,
    CHECK_SETTINGS = 110,
    COLLECT_SETTINGS = 120,
    CONFIRM_SETTINGS = 130,
    GO_TO_COLLECT_PLAYERS = 200,
    CHECK_PLAYERS = 210,
    COLLECT_PLAYERS = 220,
    COLLECT_PINGS = 230,
    CONFIRM_PINGS = 240,
    FULL = 250,
    EMPTY = 260,
    GO_TO_COLLECT_LOBBY_INFO = 300,
    CHECK_LOBBY_INFO = 310,
    COLLECT_LOBBY_INFO = 320,
    CHECK_REPLAYS = 400,
    COLLECT_REPLAYS = 410,
    AWAIT_BALLCHASING = 420,
    PULL_REPLAY_DATA = 430,
    CONFIRM_REPLAYS = 440,
    DONE = 500,
    CANCEL = 0
}