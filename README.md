# SCL-2026 Auction App

A comprehensive cricket player auction management system built with Next.js, TypeScript, and Tailwind CSS.

## Features

### 1. Home Page
- Overview of the auction system
- Quick access to Players and Auction screens
- Display of auction rules and team information

### 2. Players Screen
- View all players with their categories (Marquee, Platinum, Diamond, Gold)
- Search players by name
- Filter players by category
- Add new players to the database
- Remove unsold players
- View player details including role, age, location, and contact

### 3. Team Auction Screen
- Select current player for auction
- View maximum bid amount each team can make for the selected player
- Add players to teams with sold amount
- Track team budgets and remaining purse
- Monitor category limits for each team
- View team compositions with player details
- Real-time validation of team constraints

## Auction Rules

- **Total Teams**: 6
- **Team Purse**: ₹2.25 Crore
- **Players per Team**: exactly 11
- **Bid step**: ₹1 Lakh per raise of the placard

### Category places and base prices (Season 7)
| Category | Places | Base price | Owner-player deduction |
|---|---|---|---|
| Marquee | 1 | ₹20 L | ₹60 L |
| Platinum | 2 | ₹15 L | ₹30 L |
| Diamond | 4 | ₹10 L | ₹20 L |
| Gold | 4 | ₹8 L | ₹8 L |

Filling every place at base price costs ₹1.22 Cr, leaving ₹1.03 Cr for bidding above base.

### Owner-cum-player
An owner who also plays is added to their team before the auction (Players page, crown button). The deduction for their category comes off the purse and they fill one place in that category. One owner-player per team. Remove them from the squad ledger on the auction screen if needed.

## Teams
1. MI Samriddhi Paltan
2. Siddhivinayak Royal Hunters
3. Sher-E-Punjab
4. Team Lagaan RCB
5. CSK Trimurti Tigers
6. Maratha Royals

Names and logos are in `TEAMS` in `src/lib/constants.ts` (logos in `public/images/teams`). With no teams in the database, the home page shows admins a "Set up the 6 teams" button (`POST /api/teams/setup`).

## Getting Started

### Prerequisites
- Node.js 18+ installed

### Installation

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser

### Building for Production

```bash
npm run build
npm start
```

## Data Storage

The application uses browser's localStorage to persist:
- Player database
- Team compositions
- Auction state

Data is automatically saved when:
- Adding/removing players
- Assigning players to teams
- Updating player information

To reset the auction:
- Clear browser localStorage
- Refresh the page

## Project Structure

```
src/
├── app/
│   ├── page.tsx              # Home page
│   ├── players/
│   │   └── page.tsx          # Players management screen
│   ├── auction/
│   │   └── page.tsx          # Team auction screen
│   ├── layout.tsx            # Root layout with AuctionProvider
│   └── globals.css           # Global styles
├── components/
│   └── ui/                   # Reusable UI components
│       ├── button.tsx
│       ├── card.tsx
│       ├── dialog.tsx
│       ├── input.tsx
│       ├── select.tsx
│       └── badge.tsx
├── lib/
│   ├── auction-context.tsx   # State management
│   ├── constants.ts          # Auction rules and constants
│   ├── players-data.ts       # Seeded player data from PDF
│   └── utils.ts              # Utility functions
└── types/
    └── index.ts              # TypeScript type definitions
```

## Features in Detail

### Smart Bid Calculation
The app automatically calculates the maximum bid each team can make for a player based on:
- Remaining team purse
- Category limits (exactly 1 Marquee, 2 Platinum, 4 Diamond, 4 Gold)
- Total player count (exactly 11)
- Minimum budget needed to fulfill all category requirements
- Reserve budget for remaining mandatory players

### Category Management
- Real-time tracking of category counts per team
- Visual indicators for completed and maxed-out categories
- Automatic validation when adding players

### Player Management
- Add new players with complete details
- Remove unsold players
- Search and filter functionality
- Category-based organization

## Technologies Used

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Custom shadcn-inspired components
- **Icons**: Lucide React
- **State Management**: React Context API
- **Data Persistence**: Browser localStorage

## Undo Functionality

The auction screen provides an "Undo Last Sale" button that:
- Only appears when a sale can be undone
- Reverses the most recent player assignment
- Restores team purse and category counts
- Clears on page refresh for safety
- Requires confirmation before executing
- Helps correct accidental sales during live auctions
