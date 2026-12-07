import Image from 'next/image';
import { teamLogo } from '@/lib/constants';
import { cn } from '@/lib/utils';

/** Team crest; decorative because the team name is always written beside it. The parent sets the size. */
export function TeamLogo({
  team,
  sizes,
  className,
}: {
  team: { id: string; name: string };
  sizes: string;
  className?: string;
}) {
  const src = teamLogo(team);
  if (!src) return null;
  return (
    <span aria-hidden className={cn('relative block shrink-0 overflow-hidden rounded bg-night', className)}>
      <Image src={src} alt="" fill sizes={sizes} className="object-cover" />
    </span>
  );
}
