import mongoose, { Schema, models } from 'mongoose';
import { Player as PlayerType } from '@/types';

const PlayerSchema = new Schema<PlayerType>(
  {
    id: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    mobileNumber: { type: String, required: true },
    playingRole: { type: String, required: true, enum: ['Batsman', 'Bowler', 'Allrounder'] },
    wing: { type: String, required: true },
    flatNumber: { type: String, required: true },
    dateOfBirth: { type: String, required: true },
    age: { type: Number, required: true },
    // Earlier seasons' categories stay valid so old records load; the admin re-picks them.
    category: {
      type: String,
      required: true,
      enum: ['MARQUEE', 'PLATINUM', 'DIAMOND', 'GOLD', 'LEGEND', 'YOUNGSTAR', 'SILVER', 'BRONZE'],
    },
    teamId: { type: String },
    soldAmount: { type: Number },
    imageUrl: { type: String },
    battingStyle: { type: String, enum: ['Left', 'Right'] },
    bowlingStyle: { type: String, enum: ['Left', 'Right', 'None'] },
    registrationId: { type: String },
    isOwner: { type: Boolean },
  },
  {
    timestamps: true,
  }
);

const Player = models.Player || mongoose.model<PlayerType>('Player', PlayerSchema);

export default Player;
