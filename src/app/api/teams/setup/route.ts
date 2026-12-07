import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Team from '@/models/Team';
import { AUCTION_RULES, TEAMS } from '@/lib/constants';
import { isAdmin } from '@/lib/server-auth';

// Create this season's teams with full purses and empty squads. Players are
// untouched. Refuses once any team has a player, so it can't wipe a squad.
export async function POST(request: NextRequest) {
  if (!isAdmin(request)) {
    return NextResponse.json({ success: false, error: 'Admins only' }, { status: 401 });
  }
  try {
    await connectDB();
    if (await Team.exists({ 'players.0': { $exists: true } })) {
      return NextResponse.json(
        { success: false, error: 'Teams already have players.' },
        { status: 409 },
      );
    }
    await Team.deleteMany({});
    await Team.insertMany(
      TEAMS.map(({ id, name }) => ({
        id,
        name,
        purse: AUCTION_RULES.teamPurse,
        remainingPurse: AUCTION_RULES.teamPurse,
        players: [],
        categoryCount: { MARQUEE: 0, PLATINUM: 0, DIAMOND: 0, GOLD: 0 },
      })),
    );
    const teams = await Team.find({}).lean();
    return NextResponse.json({ success: true, data: teams });
  } catch (error) {
    console.error('Error setting up teams:', error);
    return NextResponse.json({ success: false, error: 'Failed to set up teams' }, { status: 500 });
  }
}
