'use client';

import { useEffect, useRef, useState } from 'react';
import { Maximize } from 'lucide-react';
import { useAuction } from '@/lib/auction-context';
import { AUCTION_RULES, SEASON } from '@/lib/constants';
import { formatMoney } from '@/lib/utils';
import { Player, Team } from '@/types';
import { SquadLedger } from '@/components/SquadLedger';
import { PlayerPhoto } from '@/components/PlayerPhoto';
import { TeamLogo } from '@/components/TeamLogo';
import { CategoryTag } from '@/components/ui/badge';
import { PoweredBy } from '@/components/PoweredBy';

const SOLD_HOLD_MS = 6000;

type SoldMoment = { player: Player; team: Team; amount: number; key: number };

export default function StagePage() {
  const { players, teams, loading, currentAuction, lastSale, getMaxBid } =
    useAuction();
  const [sold, setSold] = useState<SoldMoment | null>(null);
  // After the stamp clears, the buying team's purse settles from bright to normal.
  const [settle, setSettle] = useState<{ teamId: string; key: number } | null>(
    null,
  );
  const seenSale = useRef<number | null | undefined>(undefined);

  const currentPlayer = currentAuction.playerId
    ? (players.find(p => p.id === currentAuction.playerId) ?? null)
    : null;

  // Stamp SOLD only for sales that happen while the stage is open.
  useEffect(() => {
    if (loading) return;
    const ts = lastSale?.timestamp ?? null;
    if (seenSale.current === undefined) {
      seenSale.current = ts;
      return;
    }
    if (ts && (seenSale.current === null || ts > seenSale.current)) {
      const player = players.find(p => p.id === lastSale!.playerId);
      const team = teams.find(t => t.id === lastSale!.teamId);
      if (player && team) {
        setSold({ player, team, amount: lastSale!.amount, key: ts });
      }
    }
    seenSale.current = ts;
  }, [lastSale, players, teams, loading]);

  useEffect(() => {
    if (!sold) return;
    const t = setTimeout(() => {
      setSettle({ teamId: sold.team.id, key: sold.key });
      setSold(null);
    }, SOLD_HOLD_MS);
    return () => clearTimeout(t);
  }, [sold]);

  // On a phone the squads scroll; bring each new player into view from the top.
  const currentPlayerId = currentPlayer?.id;
  useEffect(() => {
    if (currentPlayerId) window.scrollTo(0, 0);
  }, [currentPlayerId]);

  // Below lg this is a scrolling page for phones and tablets; from lg it is
  // the fixed, one-screen projector composition.
  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-night text-ink lg:h-screen lg:min-h-[640px] lg:overflow-hidden">
      {/* Floodlights */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[70vh]"
        style={{
          background:
            'radial-gradient(60% 80% at 12% -10%, rgba(232,49,127,0.32), transparent 60%), radial-gradient(60% 80% at 88% -10%, rgba(232,49,127,0.28), transparent 60%), radial-gradient(90% 70% at 50% -30%, rgba(91,42,158,0.35), transparent 70%)',
        }}
      />

      <header className="relative z-10 flex items-center justify-between gap-3 px-4 pt-3 lg:gap-0 lg:px-[3vw] lg:pt-[2.4vh]">
        <span className="flex items-baseline gap-2 lg:gap-[1vw]">
          <span className="font-display text-[clamp(2rem,3vw,3.6rem)] font-black leading-none tracking-wide">
            {SEASON.short}
          </span>
          <span className="font-display text-[clamp(1rem,1.3vw,1.6rem)] whitespace-nowrap font-bold uppercase tracking-[0.16em] text-cream">
            Season {SEASON.season}
            <span className="hidden md:inline"> · Player auction</span>
          </span>
        </span>
        <PoweredBy size="stage" />
      </header>

      <main className="relative z-10 flex min-h-0 flex-1 flex-col px-4 pb-6 pt-4 lg:px-[3vw] lg:pb-[2.4vh] lg:pt-[2vh]">
        {loading ? null : currentPlayer ? (
          <OnStage
            key={currentPlayer.id}
            player={currentPlayer}
            teams={teams}
            getMaxBid={getMaxBid}
          />
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <h1 className="mb-[1.6vh] font-display text-[clamp(1.4rem,1.8vw,2.4rem)] font-extrabold uppercase tracking-[0.14em] text-ink-2">
              Squads
            </h1>
            <div className="min-h-0 flex-1">
              <SquadLedger
                key={settle?.key}
                teams={teams}
                size="stage"
                recentPlayerId={settle ? lastSale?.playerId : null}
              />
            </div>
          </div>
        )}
      </main>

      {sold && <SoldTakeover key={sold.key} moment={sold} />}
      <FullscreenButton />
    </div>
  );
}

function OnStage({
  player,
  teams,
  getMaxBid,
}: {
  player: Player;
  teams: Team[];
  getMaxBid: (teamId: string, category: Player['category']) => number;
}) {
  return (
    <>
      <div className="grid grid-cols-[min(40%,55svh)_minmax(0,1fr)] items-center gap-4 sm:gap-[4vw] lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,52vh)_minmax(0,1fr)]">
        <div className="relative animate-rise-in">
          <PlayerPhoto
            name={player.name}
            imageUrl={player.imageUrl}
            sizes="(max-width: 1023px) 40vw, (max-width: 1920px) 30vw, 600px"
            priority
            className="aspect-[4/5] w-full rounded-lg shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)] ring-1 ring-rule-strong"
          />
        </div>
        <div className="min-w-0 animate-rise-in [animation-delay:120ms]">
          <CategoryTag category={player.category} size="stage" />
          <h1 className="mt-3 font-display text-[clamp(1.9rem,9.4vw,4.5rem)] font-black uppercase leading-[0.9] tracking-[0.01em] lg:mt-[2.4vh] lg:text-[clamp(3.5rem,7.4vw,9.5rem)] lg:leading-[0.86] [overflow-wrap:anywhere] [text-wrap:balance]">
            {player.name}
          </h1>
          <p className="mt-3 text-[clamp(1.0625rem,2.4vw,1.4rem)] font-medium leading-snug text-ink-2 lg:mt-[2.4vh] lg:text-[clamp(1.25rem,1.9vw,2.4rem)] lg:leading-normal">
            {player.playingRole} · Age {player.age} ·{' '}
            <span className="whitespace-nowrap">
              {player.wing} {player.flatNumber}
            </span>
          </p>
          {player.battingStyle && (
            <p className="mt-1 text-[clamp(1.0625rem,2.4vw,1.4rem)] font-medium leading-snug text-ink-2 lg:mt-[0.8vh] lg:text-[clamp(1.1rem,1.6vw,2rem)] lg:leading-normal">
              {player.battingStyle}-hand bat
              {player.bowlingStyle &&
                (player.bowlingStyle === 'None'
                  ? ' · Doesn’t bowl'
                  : ` · ${player.bowlingStyle}-arm bowler`)}
            </p>
          )}
          <p className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1 lg:mt-[3.2vh] lg:flex-nowrap lg:gap-[1vw]">
            <span className="font-display text-[1.0625rem] lg:text-[clamp(1.25rem,1.7vw,2.2rem)] font-bold uppercase tracking-[0.14em] text-ink-2">
              Base price
            </span>
            <span className="tabular font-display text-[clamp(2.6rem,4.4vw,5.6rem)] font-black leading-none text-cream">
              {formatMoney(AUCTION_RULES.minBidAmount[player.category])}
            </span>
          </p>
        </div>
      </div>

      {/* Purse strip */}
      {teams.length > 0 && (
        <div
          className="mt-5 grid overflow-hidden rounded-md border border-rule-strong bg-night-2/90 sm:grid-cols-2 lg:mt-[2.4vh] lg:grid-cols-[repeat(var(--teams),minmax(0,1fr))]"
          style={{ '--teams': teams.length } as React.CSSProperties}
        >
          {teams.map((team, i) => {
            const max = getMaxBid(team.id, player.category);
            return (
              <div
                key={team.id}
                className={`flex min-w-0 items-center justify-between gap-3 border-rule-strong px-3 py-2 lg:flex-col lg:items-stretch lg:gap-[1vh] lg:border-t-0 lg:px-[1vw] lg:py-[1.4vh] ${i > 0 ? 'border-t lg:border-l' : ''} ${i === 1 ? 'sm:border-t-0' : ''} ${i % 2 === 1 ? 'sm:border-l' : ''}`}
              >
                <span className="flex min-w-0 items-center gap-3 lg:gap-[0.6vw]">
                  <TeamLogo
                    team={team}
                    sizes="(max-width: 1023px) 40px, 5vw"
                    className="h-[clamp(2.5rem,4vw,5rem)] w-[clamp(2.5rem,4vw,5rem)]"
                  />
                  <span className="min-w-0 font-display text-[clamp(1.1rem,1.5vw,2rem)] font-extrabold uppercase leading-[0.95] tracking-wide">
                    {team.name}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col gap-1 text-right lg:gap-[0.4vh] lg:text-left">
                  <span className="tabular text-[clamp(1.2rem,1.8vw,2.4rem)] font-semibold leading-none text-cream">
                    {formatMoney(team.remainingPurse)}
                  </span>
                  <span
                    className={`tabular text-[clamp(1rem,1.35vw,1.8rem)] font-semibold ${max > 0 ? 'text-ink-2' : 'text-ink-3'}`}
                  >
                    {max > 0 ? (
                      <>
                        Max{' '}
                        <span className="text-cream">{formatMoney(max)}</span>
                      </>
                    ) : (
                      'Can’t bid'
                    )}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

function SoldTakeover({ moment }: { moment: SoldMoment }) {
  const { player, team, amount } = moment;
  return (
    <div
      role="status"
      aria-live="assertive"
      className="fixed inset-0 z-30 flex justify-center overflow-y-auto bg-night px-[5vw] py-4 lg:absolute lg:overflow-visible lg:py-0"
    >
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 lg:absolute"
        style={{
          background:
            'radial-gradient(50% 60% at 50% 40%, rgba(224,49,58,0.22), transparent 70%)',
        }}
      />
      <div className="relative my-auto grid w-full max-w-[1700px] items-center gap-5 sm:grid-cols-[min(38%,60svh)_minmax(0,1fr)] sm:gap-[4vw] lg:grid-cols-[minmax(0,40vh)_minmax(0,1fr)]">
        <PlayerPhoto
          name={player.name}
          imageUrl={player.imageUrl}
          sizes="(max-width: 639px) 60vw, 40vh"
          className="aspect-[4/5] w-[min(60vw,32svh)] sm:w-full rounded-lg ring-1 ring-rule-strong"
        />
        <div className="min-w-0 sm:pt-20 lg:pt-0">
          <div className="relative">
            <p className="font-display text-[clamp(2rem,3.4vw,4.4rem)] font-black uppercase leading-[0.9] text-ink [overflow-wrap:anywhere]">
              {player.name}
            </p>
            <span
              className="absolute bottom-full right-0 mb-6 inline-block sm:mb-2 lg:-top-[6vh] lg:bottom-auto lg:mb-0 animate-stamp-in rounded-md border-[0.6vh] border-ball px-3 lg:px-[1.6vw] py-[0.4vh] font-display text-[clamp(3.5rem,8vw,10rem)] font-black uppercase leading-none tracking-[0.06em] text-ball"
              style={{ boxShadow: 'inset 0 0 0 0.4vh rgba(224,49,58,0.35)' }}
            >
              Sold
            </span>
          </div>
          <p className="mt-[2vh] font-display lg:mt-[4vh] text-[clamp(1.25rem,1.9vw,2.4rem)] font-bold uppercase tracking-[0.16em] text-ink-2">
            to
          </p>
          <div className="mt-2 flex items-center gap-3 lg:mt-0 lg:block">
            <TeamLogo
              team={team}
              sizes="20vh"
              className="h-20 w-20 rounded-md lg:mt-[1.5vh] lg:h-[clamp(6rem,18vh,14rem)] lg:w-[clamp(6rem,18vh,14rem)]"
            />
            <p
              className="inline-block min-w-0 bg-night-3 py-3 pl-3 pr-7 font-display text-[clamp(1.75rem,4.6vw,3rem)] lg:mt-[1vh] lg:py-[1.6vh] lg:pl-[2.4vw] lg:pr-[3vw] lg:text-[clamp(3rem,5.6vw,7.5rem)] font-black uppercase leading-[0.88] text-ink [text-wrap:balance]"
              style={{
                // The logo's banner: square at the start, swallowtail notch at the end.
                clipPath:
                  'polygon(0 0, 100% 0, calc(100% - 0.35em) 50%, 100% 100%, 0 100%)',
                boxShadow: 'inset 0 -0.5vh 0 rgba(232,49,127,0.55)',
              }}
            >
              {team.name}
            </p>
          </div>
          <p className="tabular mt-[2vh] lg:mt-[3vh] font-display text-[clamp(4rem,9vw,12rem)] font-black leading-none text-cream">
            {formatMoney(amount)}
          </p>
        </div>
      </div>
    </div>
  );
}

function FullscreenButton() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const wake = () => {
      setVisible(true);
      clearTimeout(t);
      t = setTimeout(() => setVisible(false), 2500);
    };
    wake();
    window.addEventListener('mousemove', wake);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'f' || e.key === 'F') toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener('mousemove', wake);
      window.removeEventListener('keydown', onKey);
    };
  }, []);

  const toggle = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  };

  return (
    <button
      type="button"
      onClick={toggle}
      className={`absolute bottom-4 right-4 z-40 hidden h-11 items-center gap-2 lg:flex rounded-full border border-rule-strong bg-night-2/90 px-4 text-sm font-semibold text-ink-2 transition-opacity duration-300 hover:text-ink ${visible ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
    >
      <Maximize className="h-4 w-4" />
      Full screen (F)
    </button>
  );
}
