import { Field, InputType, registerEnumType } from "type-graphql";

// Do not assign strings to these enum values, they must be numbers for auth level comparison
export enum AuthenticationTier {
    /**
     * MLEDB Developer Team
     */
    ADMIN,
    /**
     * MLE Council and Leadership Members
     */
    COUNCIL,
    /**
     * League Operations
     */
    LO,
    /**
     * Franchise Manager
     */
    FRANCHISE_MANAGER,
    /**
     * General Managers, Assistant General Managers
     */
    FRANCHISE_STAFF,
    /**
     * Team Captains
     */
    CAPTAIN,
    /**
     * MLE Players (Post FA Processing)
     */
    PLAYER,
    /**
     * Former Players, New Players (Pre FA Processing)
     */
    COMMUNITY_MEMBER,
}

export function authenticationTierToString(authTier: AuthenticationTier): string {
    switch (authTier) {
        case AuthenticationTier.ADMIN:
            return "Admin";
        case AuthenticationTier.COUNCIL:
            return "Council";
        case AuthenticationTier.LO:
            return "League Operations";
        case AuthenticationTier.FRANCHISE_MANAGER:
            return "Franchise Manager";
        case AuthenticationTier.FRANCHISE_STAFF:
            return "Franchise Staff";
        case AuthenticationTier.CAPTAIN:
            return "Captain";
        case AuthenticationTier.PLAYER:
            return "Player";
        case AuthenticationTier.COMMUNITY_MEMBER:
            return "Community Member";
    }
}

@InputType()
export class AuthenticationTierInput {
    @Field(() => AuthenticationTier)
    authenticationTier: AuthenticationTier;
}

registerEnumType(AuthenticationTier, {
    name: "AuthenticationTier",
});
