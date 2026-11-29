import type React from 'react';

const assetUrl = (filename: string) => `${import.meta.env.BASE_URL}assets/${filename}`;

export const CeramicFlagIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <img
    src={assetUrl('piece-flag.png')}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`object-contain select-none pointer-events-none drop-shadow-[0_1.5px_2px_rgba(40,30,18,0.22)] ${className}`}
  />
);

export const CeramicMineIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <img
    src={`${assetUrl('piece-mine.png')}?v=3`}
    alt=""
    aria-hidden="true"
    draggable={false}
    className={`object-contain select-none pointer-events-none drop-shadow-[0_1.5px_2px_rgba(20,18,16,0.26)] ${className}`}
  />
);

export type OwlMood = 'think' | 'win' | 'comfort';

export const CoachOwlAvatar: React.FC<{
  mood: OwlMood;
  className?: string;
  alt?: string;
}> = ({ mood, className = 'w-14 h-14', alt = '推理小猫头鹰教练' }) => (
  <img
    src={assetUrl(`coach-owl-${mood}.png`)}
    alt={alt}
    draggable={false}
    className={`object-contain select-none shrink-0 drop-shadow-[0_4px_8px_rgba(40,30,18,0.16)] ${className}`}
  />
);

export const CeramicBadgeImage: React.FC<{
  imageFile: string;
  alt: string;
  unlocked: boolean;
  className?: string;
}> = ({ imageFile, alt, unlocked, className = 'w-16 h-16' }) => (
  <img
    src={assetUrl(imageFile)}
    alt={alt}
    draggable={false}
    className={`object-contain select-none shrink-0 transition-all duration-300 ${
      unlocked
        ? 'drop-shadow-[0_4px_8px_rgba(40,30,18,0.22)]'
        : 'grayscale opacity-35 brightness-95'
    } ${className}`}
  />
);
