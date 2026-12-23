import Image from 'next/image';
import { cn } from 'cn';

import { profile } from '@/lib/content';
import picture from '@/public/profile.png';

/**
 * The profile picture, cropped closer to the face than the file so it still
 * reads at small sizes. `sizes` is the width of the picture before the crop,
 * about 1.4 times the frame.
 */
export function Portrait({ sizes, className }: { sizes: string; className?: string }) {
  return (
    <div className={cn('overflow-hidden rounded-2xl ring-1 ring-border', className)}>
      <Image
        src={picture}
        alt={`Portrait of ${profile.name}`}
        sizes={sizes}
        placeholder="blur"
        className="size-full origin-[48%_6%] scale-136"
      />
    </div>
  );
}
