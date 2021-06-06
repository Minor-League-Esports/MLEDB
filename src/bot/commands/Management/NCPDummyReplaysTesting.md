https://app.clickup.com/t/rn83cm

Command:
`!ncpSeries [seriesId] [winningTeam] [numReplays]`

Expected Behavior:
- `numReplays` is a required argument, and must be an integer
- `!help` documentation for `ncpSeries` includes info on `numReplays`
- When NCPing a series, "dummy" replays are added to reach `numReplays` replays in the series
- Dummy replays have `duration=-1`, `overtime=false`, and `isDummy=true` (these fields are non-nullable and I didn't feel like changing that)
- Dummy replays are 