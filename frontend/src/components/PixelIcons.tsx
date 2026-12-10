interface SpriteProps {
  className?: string;
  alt?: string;
}

const PIXEL_IMG_BASE = 'object-contain mix-blend-multiply [image-rendering:pixelated]';

export function KoinEmasSprite({ className = 'w-8 h-8', alt = 'Koin Emas SakuSangu' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/koin-emas.jpg"
      alt={alt}
      className={`${className} ${PIXEL_IMG_BASE}`}
    />
  );
}

export function CelenganSprite({ className = 'w-10 h-10', alt = 'Celengan Babi Emas' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/celengan-babi.jpg"
      alt={alt}
      className={`${className} ${PIXEL_IMG_BASE}`}
    />
  );
}

export function PetiHartaSprite({ className = 'w-10 h-10', alt = 'Peti Harta Investasi' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/peti-harta.jpg"
      alt={alt}
      className={`${className} ${PIXEL_IMG_BASE}`}
    />
  );
}

export function SemanggiSprite({ className = 'w-10 h-10', alt = 'Semanggi Portofolio Saham' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/semanggi-pot.jpg"
      alt={alt}
      className={`${className} ${PIXEL_IMG_BASE}`}
    />
  );
}

export function AlarmMerahSprite({ className = 'w-6 h-6', alt = 'Alarm Over-Budget & Saham Merah' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/alarm-merah.jpg"
      alt={alt}
      className={`${className} ${PIXEL_IMG_BASE}`}
    />
  );
}

export function HeroSceneSprite({ className = 'h-28 md:h-36 w-auto', alt = 'Ilustrasi Celengan SakuSangu' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/hero-celengan-scene.png"
      alt={alt}
      className={`${className} ${PIXEL_IMG_BASE}`}
    />
  );
}
