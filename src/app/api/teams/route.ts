import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/mongodb';
import Team from '@/models/Team';
import { AUCTION_RULES, TEAMS } from '@/lib/constants';

export async function GET() {
  try {
    await connectDB();
    // The season's teams come from TEAMS in constants: an empty database gets
    // them created with full purses and empty squads on first load.
    if ((await Team.estimatedDocumentCount()) === 0) {
      await Team.bulkWrite(
        TEAMS.map(({ id, name }) => ({
          updateOne: {
            filter: { id },
            update: {
              $setOnInsert: {
                id,
                name,
                purse: AUCTION_RULES.teamPurse,
                remainingPurse: AUCTION_RULES.teamPurse,
                players: [],
                categoryCount: { MARQUEE: 0, PLATINUM: 0, DIAMOND: 0, GOLD: 0 },
              },
            },
            upsert: true,
          },
        })),
      );
    }
    const teams = await Team.find({}).lean();
    return NextResponse.json({ success: true, data: teams });
  } catch (error) {
    console.error('Error fetching teams:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch teams' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const team = await Team.create(body);
    return NextResponse.json({ success: true, data: team }, { status: 201 });
  } catch (error) {
    console.error('Error creating team:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create team' },
      { status: 500 }
    );
  }
}
