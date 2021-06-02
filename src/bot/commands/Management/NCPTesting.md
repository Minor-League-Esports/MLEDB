https://app.clickup.com/t/w7e51p

This testing plan does not test the core functionality of NCPs that was implemented as part of a previous ticket. This only tests the additions due to the ticket above: winning team, progress bar, logging, and some bug fixes.

----------------------------------------

Helpful SQL:
```sql
select * from series_replay where id=99999;

select * from series_replay where series_id=6340;
select * from series where id=6340;
```

----------------------------------------

Command:
`!ncpReplay [replayId] [winningTeam]`

1. When `replayId` not given
    - Fails and responds saying `replayId` is missing
2. When `replayId` is not an integer
    - Fails and responds saying `replayId` is not an integer
3. When `winningTeam` not given
    - Fails and reponds saying `winningTeam` is missing
4. When `winningTeam` is not a valid team
    - Fails and response saying `winningTeam` isn't valid
5. When command is used with correct arguments
    - Asks for user's confirmation via DM
6. When user cancels/times out quick confirmation
    - No action takes place
    - Both DM and command channel has a notice that the command was cancelled/timed out and didn't do anything
7. When user confirms quick confirmation
    - Process begins
    - Progress bar appears
    - Progress bar updates at most once every 5 seconds
    - Log happens with each step of the progress bar
    - The command fails if the `winningTeam` does not appear in one or more of the replays
    - Sets `winning_team` and `winning_color` on the replay correctly based on `winningTeam` argument
    - Progress bar shows 100% at the end
    - Final response from bot is a confirmation of the action when it is completed


Command:
`!unNcpReplay [replayId]`

1. When `replayId` not given
    - Fails and responds saying `replayId` is missing
2. When `replayId` is not an integer
    - Fails and responds saying `replayId` is not an integer
3. `winningTeam` is not needed here
5. When command is used with correct arguments
    - Asks for user's confirmation via DM
6. When user cancels/times out quick confirmation
    - No action takes place
    - Both DM and command channel has a notice that the command was cancelled/timed out and didn't do anything
7. When user confirms quick confirmation
    - Process begins
    - Progress bar appears
    - Progress bar updates at most once every 5 seconds
    - Log happens with each step of the progress bar
    - The command fails if the `winningTeam` does not appear in one or more of the replays
    - Sets `winning_team` and `winning_color` on the replay correctly based on the goals scored in the replay
    - Progress bar shows 100% at the end
    - Final response from bot is a confirmation of the action when it is completed


Command:
`!ncpSeries [replayId] [winningTeam]`

1. When `seriesId` not given
    - Fails and responds saying `replayId` is missing
2. When `seriesId` is not an integer
    - Fails and responds saying `replayId` is not an integer
3. When `winningTeam` not given
    - Fails and reponds saying `winningTeam` is missing
4. When `winningTeam` is not a valid team
    - Fails and response saying `winningTeam` isn't valid
5. When command is used with correct arguments
    - Asks for user's confirmation via DM
6. When user cancels/times out quick confirmation
    - No action takes place
    - Both DM and command channel has a notice that the command was cancelled/timed out and didn't do anything
7. When user confirms quick confirmation
    - Process begins
    - Progress bar appears
    - Progress bar updates at most once every 5 seconds
    - Log happens with each step of the progress bar
    - The command fails if the `winningTeam` is not the home/away team on the series' fixture (FA for scrims)
    - The command fails if the `winningTeam` does not appear in one or more of the replays
    - Sets `winning_team` and `winning_color` on each replay correctly based on `winningTeam` argument
    - Progress bar shows 100% at the end
    - Final response from bot is a confirmation of the action when it is completed


Command:
`!unNcpSeries [seriesId]`

1. When `seriesId` not given
    - Fails and responds saying `seriesId` is missing
2. When `seriesId` is not an integer
    - Fails and responds saying `seriesId` is not an integer
3. `winningTeam` is not needed here
5. When command is used with correct arguments
    - Asks for user's confirmation via DM
6. When user cancels/times out quick confirmation
    - No action takes place
    - Both DM and command channel has a notice that the command was cancelled/timed out and didn't do anything
7. When user confirms quick confirmation
    - Process begins
    - Progress bar appears
    - Progress bar updates at most once every 5 seconds
    - Log happens with each step of the progress bar
    - The command fails if the `winningTeam` is not the home/away team on the series' fixture (FA for scrims)
    - The command fails if the `winningTeam` does not appear in one or more of the replays
    - Sets `winning_team` and `winning_color` on the replay correctly based on the goals scored in the replay
    - Progress bar shows 100% at the end
    - Final response from bot is a confirmation of the action when it is completed


Command:
`!isReplayNcp [replayId]`

1. When `replayId` not given
    - Fails and responds saying `replayId` is missing
2. When `replayId` is not an integer
    - Fails and responds saying `replayId` is not an integer
3. When command is used correctly
    - Responds with whether the replay is an NCP, and the winning team of the replay


Command:
`!isSeriesNcp [seriesId]`

1. When `seriesId` not given
    - Fails and responds saying `seriesId` is missing
2. When `seriesId` is not an integer
    - Fails and responds saying `seriesId` is not an integer
3. When command is used correctly
    - Responds with whether the series is an NCP, and the result of the series (games won for each team)


Command:
```
!help
!help ncpReplay
!help unNcpReplay
!help isReplayNcp
!help ncpSeries
!help unNcpSeries
!help isSeriesNcp
```

1. Should display appropriate documentation for help embed
