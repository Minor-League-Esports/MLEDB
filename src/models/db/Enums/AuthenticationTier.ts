import {Field, InputType, registerEnumType} from "type-graphql";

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
     * Franchise Manager, General Managers, Assistant General Managers
     */
    FRANCHISE_MANAGER,
    /**
     * Franchise Manager, General Managers, Assistant General Managers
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
    COMMUNITY_MEMBER
}

@InputType()
class AuthenticationTierInput {
    @Field(type => AuthenticationTier)
    authenticationTier: AuthenticationTier;
}

registerEnumType(AuthenticationTier, {
    name: "AuthenticationTier"
})