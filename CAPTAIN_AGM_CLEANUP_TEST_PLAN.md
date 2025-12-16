# Captain/AGM Role Cleanup - Production Testing Plan

## Overview
This document outlines how to test the Captain and AGM role cleanup functionality in production to ensure leadership roles are properly removed when players leave their teams.

## What Was Fixed
When a player with a Captain or AGM role gets dropped from their team, the system now:
1. Automatically removes all Captain records from the `team_to_captain` table
2. Clears AGM, GM, FM, and PR Support roles from the `team` table
3. Prevents stale leadership data from persisting in the database

## Test Scenarios

### Scenario 1: Manual Release of a Captain
**Setup:**
1. Assign a player as Captain of a team using the bot command
2. Note the player's ID and team name

**Test Steps:**
1. Use the `/release @player` command to release the Captain from their team
2. Verify the player is moved to Waivers or FA

**Verification Queries:**
```sql
-- Check player's current team (should be Waivers or FA)
SELECT id, name, team, role FROM player WHERE id = <player_id>;

-- Check Captain records (should have NO records for this player)
SELECT * FROM team_to_captain WHERE player = <player_id>;

-- Check team's staff positions (should not reference this player)
SELECT
    name,
    franchise_manager,
    general_manager,
    doubles_assistant_general_manager,
    standard_assistant_general_manager,
    pr_support
FROM team WHERE name = '<team_name>';
```

**Expected Results:**
- Player's team is "Waivers" or "FA"
- No records in `team_to_captain` for this player
- Team's staff columns do not reference this player

---

### Scenario 2: Manual Release of an AGM
**Setup:**
1. Assign a player as AGM (Standard or Doubles) using the bot command
2. Note the player's ID and team name

**Test Steps:**
1. Use the `/release @player` command to release the AGM from their team
2. Verify the player is moved to Waivers or FA

**Verification Queries:**
```sql
-- Check player's current team (should be Waivers or FA)
SELECT id, name, team, role FROM player WHERE id = <player_id>;

-- Check team's AGM positions (should be NULL for this player)
SELECT
    name,
    doubles_assistant_general_manager,
    standard_assistant_general_manager
FROM team WHERE name = '<team_name>';
```

**Expected Results:**
- Player's team is "Waivers" or "FA"
- Team's AGM columns (doubles/standard) are NULL or reference different players

---

### Scenario 3: Eligibility Drop of Captain/AGM
**Setup:**
1. Find or create a player with Captain or AGM role who is about to fail eligibility
2. Note the player's ID and team name

**Test Steps:**
1. Wait for or trigger the eligibility job to run
2. Verify the ineligible player is dropped to Waivers

**Verification Queries:**
```sql
-- Check player's current team (should be Waivers)
SELECT id, name, team, role FROM player WHERE id = <player_id>;

-- Check Captain records (should be removed)
SELECT * FROM team_to_captain WHERE player = <player_id>;

-- Check team's staff positions (should not reference this player)
SELECT
    name,
    franchise_manager,
    general_manager,
    doubles_assistant_general_manager,
    standard_assistant_general_manager
FROM team WHERE name = '<team_name>';
```

**Expected Results:**
- Player moved to "Waivers"
- All leadership roles removed from database

---

### Scenario 4: Player with Multiple Leadership Roles
**Setup:**
1. Assign a player as both Captain AND PR Support (or other valid combination)
2. Note the player's ID and team name

**Test Steps:**
1. Release the player using `/release @player`
2. Verify ALL leadership roles are removed

**Verification Queries:**
```sql
-- Check player's current team
SELECT id, name, team, role FROM player WHERE id = <player_id>;

-- Check ALL leadership positions are cleared
SELECT * FROM team_to_captain WHERE player = <player_id>;

SELECT
    name,
    franchise_manager,
    general_manager,
    doubles_assistant_general_manager,
    standard_assistant_general_manager,
    pr_support
FROM team
WHERE franchise_manager = <player_id>
   OR general_manager = <player_id>
   OR doubles_assistant_general_manager = <player_id>
   OR standard_assistant_general_manager = <player_id>
   OR pr_support = <player_id>;
```

**Expected Results:**
- Player moved to FA/Waivers
- No records in `team_to_captain`
- No team has this player in any staff position

---

### Scenario 5: Release with `to=false` (Keep on Team)
**Setup:**
1. Have a player who is both a Captain and an active roster player
2. Note their ID and team

**Test Steps:**
1. Release them from active roster but keep as franchise staff
2. This happens automatically in the release command when they have a staff position

**Verification Queries:**
```sql
-- Check player's team (should remain on same team)
SELECT id, name, team, role FROM player WHERE id = <player_id>;

-- Check Captain records (should STILL exist)
SELECT * FROM team_to_captain WHERE player = <player_id>;
```

**Expected Results:**
- Player's `role` is `NONE` but `team` stays the same
- Captain/AGM records remain intact

---

### Scenario 6: Season End / Retention Period Drops
**Setup:**
1. During season transitions, identify players with leadership roles who will be dropped
2. Note their IDs and teams before the transition

**Test Steps:**
1. Allow the season transition/retention process to complete
2. Check dropped players

**Verification Queries:**
```sql
-- Get all players currently on meta teams who were recently on real teams
SELECT
    p.id,
    p.name,
    p.team,
    ph.team as previous_team,
    ph.timestamp
FROM player p
JOIN player_history ph ON p.id = ph.player
WHERE p.team IN ('FA', 'Waivers', 'RFA')
  AND ph.team NOT IN ('FA', 'Waivers', 'RFA')
  AND ph.timestamp > NOW() - INTERVAL '1 day'
ORDER BY ph.timestamp DESC;

-- For each dropped player, verify no stale leadership records
SELECT player, team, league
FROM team_to_captain
WHERE player IN (<list_of_dropped_player_ids>);
```

**Expected Results:**
- No Captain records exist for dropped players
- Team staff columns don't reference dropped players

---

## Quick Verification Script

Run this to find any potential orphaned leadership records:

```sql
-- Find Captain records for players not on the team
SELECT
    ttc.id,
    ttc.player,
    p.name as player_name,
    p.team as player_current_team,
    ttc.team as captain_team,
    ttc.league
FROM team_to_captain ttc
JOIN player p ON ttc.player = p.id
WHERE p.team != ttc.team;

-- Find team staff records for players not on that team
SELECT
    t.name as team_name,
    p.id as player_id,
    p.name as player_name,
    p.team as player_current_team,
    'FM' as position
FROM team t
JOIN player p ON t.franchise_manager = p.id
WHERE p.team != t.name

UNION ALL

SELECT
    t.name as team_name,
    p.id as player_id,
    p.name as player_name,
    p.team as player_current_team,
    'GM' as position
FROM team t
JOIN player p ON t.general_manager = p.id
WHERE p.team != t.name

UNION ALL

SELECT
    t.name as team_name,
    p.id as player_id,
    p.name as player_name,
    p.team as player_current_team,
    'Doubles AGM' as position
FROM team t
JOIN player p ON t.doubles_assistant_general_manager = p.id
WHERE p.team != t.name

UNION ALL

SELECT
    t.name as team_name,
    p.id as player_id,
    p.name as player_name,
    p.team as player_current_team,
    'Standard AGM' as position
FROM team t
JOIN player p ON t.standard_assistant_general_manager = p.id
WHERE p.team != t.name

UNION ALL

SELECT
    t.name as team_name,
    p.id as player_id,
    p.name as player_name,
    p.team as player_current_team,
    'PR Support' as position
FROM team t
JOIN player p ON t.pr_support = p.id
WHERE p.team != t.name;
```

**Expected Result After Fix:** All queries should return 0 rows (no orphaned records)

---

## Monitoring

After deploying the fix, monitor for:
1. Any errors in logs related to `removePlayerFromFranchiseStaff`
2. Transaction failures during player releases
3. User reports of leadership roles persisting after player drops

## Rollback Plan

If issues arise:
1. Checkout the previous commit: `git checkout staging`
2. Rebuild and redeploy
3. Manually clean up any orphaned records using the queries above
