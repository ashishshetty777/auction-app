export type PlayerCategory = "MARQUEE" | "PLATINUM" | "DIAMOND" | "GOLD";

/** Categories from earlier seasons. Players still carrying one need re-categorising. */
export type LegacyCategory = "LEGEND" | "YOUNGSTAR" | "SILVER" | "BRONZE";

export type PlayingRole = "Batsman" | "Bowler" | "Allrounder";

export interface Player {
  id: string;
  name: string;
  mobileNumber: string;
  playingRole: PlayingRole;
  wing: string;
  flatNumber: string;
  dateOfBirth: string;
  age: number;
  category: PlayerCategory;
  teamId?: string;
  soldAmount?: number;
  imageUrl?: string;
  battingStyle?: 'Left' | 'Right';
  bowlingStyle?: 'Left' | 'Right' | 'None';
  /** Set when the player came in through the registration form */
  registrationId?: string;
  /** Owner-cum-player: placed in the team before the auction for a fixed purse deduction */
  isOwner?: boolean;
}

export interface Team {
  id: string;
  name: string;
  purse: number;
  remainingPurse: number;
  players: Player[];
  categoryCount: Record<PlayerCategory, number>;
}

export interface AuctionRules {
  totalTeams: number;
  teamPurse: number;
  minPlayers: number;
  maxPlayers: number;
  categoryLimits: Record<PlayerCategory, { min: number; max: number }>;
  minBidAmount: Record<PlayerCategory, number>;
  /** Every raise of the placard adds this much */
  bidStep: number;
  /** Taken from the purse before the auction when an owner plays for their team */
  ownerDeduction: Record<PlayerCategory, number>;
}

export interface CurrentAuction {
  playerId: string | null;
  currentBid: number;
  biddingTeamId: string | null;
}

export interface LastSale {
  playerId: string;
  teamId: string;
  amount: number;
  timestamp: number;
}

/** A player as stored, which may still carry an earlier season's category. */
export type StoredPlayer = Omit<Player, "category"> & {
  category: PlayerCategory | LegacyCategory;
};
