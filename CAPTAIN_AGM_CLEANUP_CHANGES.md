# Captain/AGM Role Cleanup - Implementation Summary

## Problem Statement

When a player with a leadership position (Captain or AGM) gets dropped after a season ends or during retention periods, the current system removes them from the team roster but does not remove their leadership role assignments in the database. This results in:

- Stale Captain records in the `team_to_captain` table
- Stale AGM/GM/FM/PR references in the `team` table
- Data integrity issues where players not on a team still hold leadership positions

## Root Cause Analysis

The issue occurred because:

1. **TransactionService.releasePlayer()** did not call the cleanup function `removePlayerFromFranchiseStaff()` before releasing players
2. **Player.eventSubscriber.ts** had a race condition where the cleanup was called asynchronously but not properly awaited
3. **Release command** checked if player was staff but didn't clean up their positions when releasing them

The cleanup function `FranchiseStaffService.removePlayerFromFranchiseStaff()` already existed and worked correctly, but it wasn't being called in all the necessary scenarios.

## Changes Made

### 1. TransactionService.releasePlayer() Enhancement
**File:** `src/services/Transaction/TransactionService.ts` (lines 283-302)

**What Changed:**
Added automatic cleanup of franchise staff positions when a player is released to FA/RFA/Waivers:

```typescript
async releasePlayer(player: Player, to: ReleaseDestination = "Waivers"): Promise<void> {
    // If player is leaving their team (not just losing active roster role),
    // remove them from all franchise staff positions first
    if (to !== false) {
        const currentTeam = player.team;
        const metaTeams = ["FA", "RFA", "Waivers"];

        // Only clean up staff positions if they're currently on a real team
        if (!metaTeams.includes(currentTeam.name)) {
            await this.fss.removePlayerFromFranchiseStaff(player, currentTeam);
        }
    }

    if (to === false) {
        await this.playerService.updatePlayer({role: Role.NONE}, player.id);
    }
    else {
        await this.playerService.updatePlayer({team: to, role: Role.NONE}, player.id);
    }
}
```

**Why:**
- Ensures leadership roles are cleaned up BEFORE the player team change is committed
- Only cleans up when player is actually leaving the team (`to !== false`)
- Skips cleanup if player is already on a meta team (FA/RFA/Waivers)
- Makes the cleanup synchronous and mandatory

### 2. Player Event Subscriber Race Condition Fix
**File:** `src/models/db/Player/Player.eventSubscriber.ts` (lines 55-61)

**What Changed:**
Fixed the race condition by properly awaiting the async cleanup operation:

```typescript
// Properly await the franchise staff cleanup to prevent race conditions
await new Promise<void>(resolve => {
    RequestContext.create(this.orm.em, async () => {
        await this.franchiseStaffService.removePlayerFromFranchiseStaff(args.entity, oldTeam);
        resolve();
    });
});
```

**Why:**
- The previous implementation used `RequestContext.create()` without awaiting it
- This caused a race condition where the player team change committed before leadership roles were removed
- The new implementation wraps it in a Promise and waits for completion
- Ensures database consistency by making cleanup synchronous with the team change

## What Gets Cleaned Up

When a player leaves their team, the system now removes:

1. **Captain Records** - All entries in `team_to_captain` table (across all leagues: Foundation, Academy, Champion, Master, Premier)
2. **Assistant General Manager** - Both Doubles and Standard AGM positions
3. **General Manager** - GM role on the team
4. **Franchise Manager** - FM role on the team
5. **PR Support** - PR Support role on the team

The cleanup is:
- **Idempotent** - Can be called multiple times safely
- **Defensive** - Handles cases where player has no staff roles
- **Comprehensive** - Removes ALL leadership positions in a single call

## Scenarios Now Covered

The fix ensures leadership roles are removed in ALL player drop scenarios:

1. ✅ Manual releases via `/release` command
2. ✅ Eligibility drops (automated job processing)
3. ✅ Direct team changes (GraphQL mutations, admin tools)
4. ✅ Season transitions and retention period drops
5. ✅ Any database update that changes a player's team

**Exception:** When releasing a player but keeping them on the team (`to=false`), leadership roles are intentionally preserved. This is the correct behavior for removing players from active roster while keeping them as staff.

## Testing

See `CAPTAIN_AGM_CLEANUP_TEST_PLAN.md` for comprehensive production testing scenarios and verification queries.

## Files Modified

1. `src/services/Transaction/TransactionService.ts`
   - Modified `releasePlayer()` method

2. `src/models/db/Player/Player.eventSubscriber.ts`
   - Fixed race condition in `beforeUpdate()` event handler

## Database Impact

- No schema changes required
- Existing stale data can be cleaned up using queries in the test plan
- Future player releases will automatically maintain data integrity

## Dependencies

This fix relies on existing functionality:
- `FranchiseStaffService.removePlayerFromFranchiseStaff()` (no changes needed)
- `FranchiseStaffService.unassignFranchiseStaff()` (no changes needed)
- `FranchiseStaffService.unassignCaptain()` (no changes needed)
- `TeamToCaptainService.deleteTeamToCaptain()` (no changes needed)

## Backward Compatibility

✅ Fully backward compatible
- No breaking changes to existing APIs
- Enhances existing behavior without changing signatures
- Safe to deploy without migration scripts

## Performance Impact

Minimal - adds one additional service call per player release:
- `removePlayerFromFranchiseStaff()` makes a few DB queries to check positions
- Only runs when player is actually leaving a real team
- Cleanup is fast (simple DELETE/UPDATE queries)

## Monitoring Recommendations

After deployment, monitor:
1. Transaction service logs for any errors during `removePlayerFromFranchiseStaff`
2. Database orphaned record queries (see test plan)
3. User reports of stale Captain/AGM roles

## Future Improvements

Consider:
1. Adding database constraints to prevent orphaned leadership records
2. Creating a cleanup job to fix historical stale data
3. Adding metrics/logging for leadership role changes
