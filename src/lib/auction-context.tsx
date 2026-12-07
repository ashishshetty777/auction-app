'use client';

import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Player, PlayerCategory, Team, CurrentAuction, LastSale } from '@/types';
import { AUCTION_RULES, CATEGORY_ORDER, isCurrentCategory } from './constants';

interface AuctionContextType {
  players: Player[];
  teams: Team[];
  currentAuction: CurrentAuction;
  loading: boolean;
  addPlayer: (player: Omit<Player, 'id'>) => Promise<void>;
  removePlayer: (playerId: string) => Promise<void>;
  updatePlayer: (playerId: string, updates: Partial<Player>) => Promise<void>;
  setCurrentAuctionPlayer: (playerId: string | null) => void;
  addPlayerToTeam: (
    playerId: string,
    teamId: string,
    amount: number,
  ) => Promise<boolean>;
  getMaxBid: (teamId: string, category: Player['category']) => number;
  isLive: boolean;
  lastSale: LastSale | null;
  reverseLastSale: () => Promise<boolean>;
  removePlayerFromTeam: (playerId: string) => Promise<boolean>;
  assignOwnerPlayer: (playerId: string, teamId: string) => Promise<boolean>;
  refreshData: () => Promise<void>;
}

const AuctionContext = createContext<AuctionContextType | undefined>(undefined);

export function AuctionProvider({ children }: { children: React.ReactNode }) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentAuction, setCurrentAuction] = useState<CurrentAuction>({
    playerId: null,
    currentBid: 0,
    biddingTeamId: null,
  });
  const [lastSale, setLastSale] = useState<LastSale | null>(null);
  const [isLive, setIsLive] = useState(true);
  const revisionRef = useRef<string | null>(null);
  const pendingStateWrite = useRef(0);
  // Count of in-flight multi-step writes (sale, undo, delete); polling
  // must not refetch mid-write or it can load a half-applied squad.
  const busyWrites = useRef(0);

  // Fetch data from API
  const fetchData = async (silent = false) => {
    if (typeof window === 'undefined') return;

    try {
      if (!silent) setLoading(true);
      const [playersRes, teamsRes, lastSaleRes] = await Promise.all([
        fetch('/api/players'),
        fetch('/api/teams'),
        fetch('/api/last-sale'),
      ]);

      const playersData = await playersRes.json();
      const teamsData = await teamsRes.json();
      const lastSaleData = await lastSaleRes.json();

      if (playersData.success) {
        setPlayers(playersData.data);
      }

      if (teamsData.success) {
        setTeams(teamsData.data);
      }

      if (lastSaleData.success && lastSaleData.data) {
        setLastSale(lastSaleData.data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      fetchData();
    }
  }, []);

  // Keep every screen (admin, stage, phones) in step: poll the small
  // auction-state endpoint and refetch full data only when squads changed.
  useEffect(() => {
    let cancelled = false;

    const poll = async () => {
      try {
        const res = await fetch('/api/auction-state', { cache: 'no-store' });
        const json = await res.json();
        if (cancelled || !json.success) return;
        setIsLive(true);

        const { playerId, lastSale: latestSale, revision } = json.data;

        if (pendingStateWrite.current === 0) {
          setCurrentAuction(prev =>
            prev.playerId === playerId
              ? prev
              : { playerId, currentBid: 0, biddingTeamId: null },
          );
        }

        setLastSale(prev =>
          (prev?.timestamp ?? null) === (latestSale?.timestamp ?? null)
            ? prev
            : latestSale,
        );

        if (busyWrites.current > 0) return;
        if (revisionRef.current !== null && revisionRef.current !== revision) {
          fetchData(true);
        }
        revisionRef.current = revision;
      } catch {
        if (!cancelled) setIsLive(false);
      }
    };

    poll();
    const interval = setInterval(poll, 2000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const writeAuctionState = async (playerId: string | null) => {
    pendingStateWrite.current += 1;
    try {
      await fetch('/api/auction-state', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId }),
      });
    } catch (error) {
      console.error('Error updating auction state:', error);
    } finally {
      pendingStateWrite.current -= 1;
    }
  };

  const refreshData = async () => {
    await fetchData();
  };

  const addPlayer = async (player: Omit<Player, 'id'>) => {
    const newPlayer: Player = {
      ...player,
      id: `player-${Date.now()}`,
    };

    try {
      const res = await fetch('/api/players', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPlayer),
      });

      const data = await res.json();
      if (data.success) {
        setPlayers([...players, data.data]);
      }
    } catch (error) {
      console.error('Error adding player:', error);
    }
  };

  const removePlayer = async (playerId: string) => {
    try {
      const res = await fetch(`/api/players/${playerId}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (data.success) {
        setPlayers(players.filter(p => p.id !== playerId));
      }
    } catch (error) {
      console.error('Error removing player:', error);
    }
  };

  const updatePlayer = async (playerId: string, updates: Partial<Player>) => {
    try {
      const player = players.find(p => p.id === playerId);
      if (!player) return;

      const updatedPlayer = { ...player, ...updates };

      const res = await fetch(`/api/players/${playerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedPlayer),
      });

      const data = await res.json();
      if (data.success) {
        setPlayers(players.map(p => (p.id === playerId ? data.data : p)));
      }
    } catch (error) {
      console.error('Error updating player:', error);
    }
  };

  const setCurrentAuctionPlayer = (playerId: string | null) => {
    const player = playerId ? players.find(p => p.id === playerId) : null;
    setCurrentAuction({
      playerId,
      currentBid: player ? AUCTION_RULES.minBidAmount[player.category] ?? 0 : 0,
      biddingTeamId: null,
    });
    writeAuctionState(playerId);
  };

  // The most a team can pay for one more player in `category` while still
  // keeping the base price for every place it has left to fill.
  const getMaxBid = (teamId: string, category: Player['category']): number => {
    const team = teams.find(t => t.id === teamId);
    if (!team || !isCurrentCategory(category)) return 0;

    const count = (c: PlayerCategory) => team.categoryCount[c] ?? 0;
    if (count(category) >= AUCTION_RULES.categoryLimits[category].max) return 0;
    if (team.players.length >= AUCTION_RULES.maxPlayers) return 0;

    let placesStillNeeded = 0;
    let minBudgetNeeded = 0;
    for (const c of CATEGORY_ORDER) {
      const owned = count(c) + (c === category ? 1 : 0);
      const missing = Math.max(0, AUCTION_RULES.categoryLimits[c].min - owned);
      placesStillNeeded += missing;
      minBudgetNeeded += missing * AUCTION_RULES.minBidAmount[c];
    }

    // Any places beyond the category minimums are filled at the cheapest base price.
    const cheapest = Math.min(...CATEGORY_ORDER.map(c => AUCTION_RULES.minBidAmount[c]));
    const extraPlaces = Math.max(
      0,
      AUCTION_RULES.minPlayers - (team.players.length + 1) - placesStillNeeded,
    );
    minBudgetNeeded += extraPlaces * cheapest;

    return Math.max(0, team.remainingPurse - minBudgetNeeded);
  };

  const addPlayerToTeamUnguarded = async (
    playerId: string,
    teamId: string,
    amount: number,
  ): Promise<boolean> => {
    const player = players.find(p => p.id === playerId);
    const team = teams.find(t => t.id === teamId);

    if (!player || !team) return false;
    if (player.teamId) return false;
    if (amount < AUCTION_RULES.minBidAmount[player.category]) return false;
    if (amount % AUCTION_RULES.bidStep !== 0) return false;

    const maxBid = getMaxBid(teamId, player.category);
    if (amount > maxBid) return false;

    try {
      // Update player
      const updatedPlayer = { ...player, teamId, soldAmount: amount };
      const playerRes = await fetch(`/api/players/${playerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedPlayer),
      });

      const playerData = await playerRes.json();
      if (!playerData.success) return false;

      // Update team
      const updatedTeam = {
        ...team,
        players: [...team.players, updatedPlayer],
        remainingPurse: team.remainingPurse - amount,
        categoryCount: {
          ...team.categoryCount,
          [player.category]: team.categoryCount[player.category] + 1,
        },
      };

      const teamRes = await fetch(`/api/teams/${teamId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedTeam),
      });

      const teamData = await teamRes.json();
      if (!teamData.success) return false;

      // Store the sale for potential undo in database
      const saleData = {
        playerId,
        teamId,
        amount,
        timestamp: Date.now(),
      };

      const lastSaleRes = await fetch('/api/last-sale', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(saleData),
      });

      const lastSaleResult = await lastSaleRes.json();
      if (lastSaleResult.success) {
        setLastSale(saleData);
      }

      // Update local state
      setPlayers(prevPlayers =>
        prevPlayers.map(p => (p.id === playerId ? updatedPlayer : p)),
      );
      setTeams(prevTeams =>
        prevTeams.map(t => (t.id === teamId ? updatedTeam : t)),
      );

      setCurrentAuction({
        playerId: null,
        currentBid: 0,
        biddingTeamId: null,
      });
      writeAuctionState(null);

      return true;
    } catch (error) {
      console.error('Error adding player to team:', error);
      return false;
    }
  };

  // Owner-cum-player: joins the team before the auction, and the fixed
  // deduction for their category comes off the purse. Not a sale, so it is
  // not on the undo stack; take it back with removePlayerFromTeam.
  const assignOwnerPlayerUnguarded = async (
    playerId: string,
    teamId: string,
  ): Promise<boolean> => {
    const player = players.find(p => p.id === playerId);
    const team = teams.find(t => t.id === teamId);

    if (!player || !team || player.teamId) return false;
    if (!isCurrentCategory(player.category)) return false;
    if (team.players.some(p => p.isOwner)) return false;

    const amount = AUCTION_RULES.ownerDeduction[player.category];
    if (amount > getMaxBid(teamId, player.category)) return false;

    try {
      const updatedPlayer = { ...player, teamId, soldAmount: amount, isOwner: true };
      const playerRes = await fetch(`/api/players/${playerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedPlayer),
      });
      const playerData = await playerRes.json();
      if (!playerData.success) return false;

      const updatedTeam = {
        ...team,
        players: [...team.players, updatedPlayer],
        remainingPurse: team.remainingPurse - amount,
        categoryCount: {
          ...team.categoryCount,
          [player.category]: (team.categoryCount[player.category] ?? 0) + 1,
        },
      };
      const teamRes = await fetch(`/api/teams/${teamId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedTeam),
      });
      const teamData = await teamRes.json();
      if (!teamData.success) return false;

      setPlayers(prev => prev.map(p => (p.id === playerId ? updatedPlayer : p)));
      setTeams(prev => prev.map(t => (t.id === teamId ? updatedTeam : t)));
      return true;
    } catch (error) {
      console.error('Error assigning owner-player:', error);
      return false;
    }
  };

  const reverseLastSaleUnguarded = async (): Promise<boolean> => {
    if (!lastSale) return false;

    const player = players.find(p => p.id === lastSale.playerId);
    const team = teams.find(t => t.id === lastSale.teamId);

    if (!player || !team || player.teamId !== lastSale.teamId) {
      setLastSale(null);
      return false;
    }

    try {
      // Update player - remove team assignment
      const updatedPlayer = {
        ...player,
        teamId: null,
        soldAmount: null,
      };
      const playerRes = await fetch(`/api/players/${lastSale.playerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedPlayer),
      });

      const playerData = await playerRes.json();
      if (!playerData.success) return false;

      // Update team - remove player and restore purse
      const updatedTeam = {
        ...team,
        players: team.players.filter(p => p.id !== lastSale.playerId),
        remainingPurse: team.remainingPurse + lastSale.amount,
        categoryCount: {
          ...team.categoryCount,
          [player.category]: team.categoryCount[player.category] - 1,
        },
      };

      const teamRes = await fetch(`/api/teams/${lastSale.teamId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedTeam),
      });

      const teamData = await teamRes.json();
      if (!teamData.success) return false;

      // Update local state with data returned from API
      setPlayers(prevPlayers =>
        prevPlayers.map(p =>
          p.id === lastSale.playerId ? playerData.data : p,
        ),
      );

      setTeams(prevTeams =>
        prevTeams.map(t => (t.id === lastSale.teamId ? teamData.data : t)),
      );

      // Delete last sale from database and get next sale
      const deleteRes = await fetch('/api/last-sale', {
        method: 'DELETE',
      });

      const deleteData = await deleteRes.json();

      // Update lastSale with the next sale (if any), enabling multi-level undo
      if (deleteData.success && deleteData.data) {
        setLastSale(deleteData.data);
      } else {
        setLastSale(null);
      }

      return true;
    } catch (error) {
      console.error('Error reversing sale:', error);
      return false;
    }
  };

  const removePlayerFromTeamUnguarded = async (playerId: string): Promise<boolean> => {
    const player = players.find(p => p.id === playerId);
    if (!player || !player.teamId) return false;

    const team = teams.find(t => t.id === player.teamId);
    if (!team) return false;

    try {
      // Update player - remove team assignment
      const updatedPlayer = {
        ...player,
        teamId: null,
        soldAmount: null,
        isOwner: null,
      };
      const playerRes = await fetch(`/api/players/${playerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedPlayer),
      });

      const playerData = await playerRes.json();
      if (!playerData.success) return false;

      // Update team - remove player and restore purse
      const updatedTeam = {
        ...team,
        players: team.players.filter(p => p.id !== playerId),
        remainingPurse: team.remainingPurse + (player.soldAmount || 0),
        categoryCount: {
          ...team.categoryCount,
          [player.category]: team.categoryCount[player.category] - 1,
        },
      };

      const teamRes = await fetch(`/api/teams/${player.teamId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedTeam),
      });

      const teamData = await teamRes.json();
      if (!teamData.success) return false;

      // Update local state with data returned from API
      setPlayers(prevPlayers =>
        prevPlayers.map(p => (p.id === playerId ? playerData.data : p)),
      );

      setTeams(prevTeams =>
        prevTeams.map(t => (t.id === player.teamId ? teamData.data : t)),
      );

      // Delete the sale record for this player (if exists) and wait for completion
      await fetch(`/api/last-sale/${playerId}`, {
        method: 'DELETE',
      });

      // Refresh last sale after deletion is complete
      const lastSaleRes = await fetch('/api/last-sale');
      const lastSaleData = await lastSaleRes.json();
      if (lastSaleData.success && lastSaleData.data) {
        setLastSale(lastSaleData.data);
      } else {
        setLastSale(null);
      }

      return true;
    } catch (error) {
      console.error('Error removing player from team:', error);
      return false;
    }
  };

  const guarded =
    <A extends unknown[]>(fn: (...args: A) => Promise<boolean>) =>
    async (...args: A) => {
      busyWrites.current += 1;
      try {
        return await fn(...args);
      } finally {
        busyWrites.current -= 1;
      }
    };
  const addPlayerToTeam = guarded(addPlayerToTeamUnguarded);
  const reverseLastSale = guarded(reverseLastSaleUnguarded);
  const removePlayerFromTeam = guarded(removePlayerFromTeamUnguarded);
  const assignOwnerPlayer = guarded(assignOwnerPlayerUnguarded);

  return (
    <AuctionContext.Provider
      value={{
        players,
        teams,
        currentAuction,
        loading,
        addPlayer,
        removePlayer,
        updatePlayer,
        setCurrentAuctionPlayer,
        addPlayerToTeam,
        getMaxBid,
        isLive,
        lastSale,
        reverseLastSale,
        removePlayerFromTeam,
        assignOwnerPlayer,
        refreshData,
      }}
    >
      {children}
    </AuctionContext.Provider>
  );
}

export function useAuction() {
  const context = useContext(AuctionContext);
  if (context === undefined) {
    throw new Error('useAuction must be used within an AuctionProvider');
  }
  return context;
}
