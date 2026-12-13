interface SpriteProps {
  className?: string;
  alt?: string;
}

const CRISP_SPRITE_BASE = 'object-contain';

export function KoinEmasSprite({ className = 'w-5 h-5', alt = 'Koin Emas SakuSangu' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/koin-emas.png"
      alt={alt}
      className={`${className} ${CRISP_SPRITE_BASE}`}
    />
  );
}

export function CelenganSprite({ className = 'w-10 h-10', alt = 'Celengan Babi Pixel SakuSangu' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/babi-welcome-pixel.png"
      alt={alt}
      className={`${className} ${CRISP_SPRITE_BASE}`}
    />
  );
}

export function PetiHartaSprite({ className = 'w-10 h-10', alt = 'Peti Harta Investasi' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/peti-harta.png"
      alt={alt}
      className={`${className} ${CRISP_SPRITE_BASE}`}
    />
  );
}

export function SemanggiSprite({ className = 'w-10 h-10', alt = 'Semanggi Portofolio Saham' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/semanggi-pixel.png"
      alt={alt}
      className={`${className} ${CRISP_SPRITE_BASE}`}
    />
  );
}

export function SemanggiPotSprite({ className = 'w-10 h-10', alt = 'Semanggi Pot Portofolio' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/semanggi-pot.png"
      alt={alt}
      className={`${className} ${CRISP_SPRITE_BASE}`}
    />
  );
}

export function AlarmMerahSprite({ className = 'w-6 h-6', alt = 'Alarm Over-Budget & Saham Merah' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/alarm-merah.png"
      alt={alt}
      className={`${className} ${CRISP_SPRITE_BASE}`}
    />
  );
}

export function HeroSceneSprite({ className = 'h-28 md:h-36 w-auto', alt = 'Ilustrasi Celengan SakuSangu' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/hero-celengan-scene.png"
      alt={alt}
      className={`${className} ${CRISP_SPRITE_BASE}`}
    />
  );
}

export function PixelPiggyLogo({ className = 'w-9 h-9', alt = 'Logo Babi Pixel SakuSangu' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/babi-welcome-pixel.png"
      alt={alt}
      className={`${className} ${CRISP_SPRITE_BASE}`}
    />
  );
}

export function WelcomePiggySprite({ className = 'w-64 h-auto', alt = 'Celengan Babi SakuSangu' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/babi-welcome-pixel.png"
      alt={alt}
      className={`${className} ${CRISP_SPRITE_BASE}`}
    />
  );
}

export function GiantGoldCoinSprite({ className = 'w-28 h-28', alt = 'Koin Emas Babi SakuSangu' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/koin-babi-emas.png"
      alt={alt}
      className={`${className} ${CRISP_SPRITE_BASE}`}
    />
  );
}

export function MiniGoldCoinSprite({ className = 'w-8 h-8', alt = 'Koin Emas Mini' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/koin-mini-pixel.png"
      alt={alt}
      className={`${className} ${CRISP_SPRITE_BASE}`}
    />
  );
}

export function CloverPixelSprite({ className = 'w-12 h-12', alt = 'Daun Semanggi Pixel' }: SpriteProps) {
  return (
    <img
      src="/assets/sprites/semanggi-pixel.png"
      alt={alt}
      className={`${className} ${CRISP_SPRITE_BASE}`}
    />
  );
}

export function PixelCloverIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <img
      src="/assets/sprites/semanggi-pixel.png"
      alt="Semanggi Pixel"
      aria-hidden="true"
      className={`${className} ${CRISP_SPRITE_BASE}`}
    />
  );
}

export function PixelSparkleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 12 12"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="5" y="0" width="2" height="12" fill="#FFE675" />
      <rect x="0" y="5" width="12" height="2" fill="#FFE675" />
      <rect x="4" y="4" width="4" height="4" fill="#FFF7C2" />
      <rect x="5" y="5" width="2" height="2" fill="#FFFFFF" />
    </svg>
  );
}

export function KategoriPixelIcon({
  nama,
  warna = '#F5B700',
  className = 'w-9 h-9',
}: {
  nama: string;
  warna?: string;
  className?: string;
}) {
  const lower = nama.toLowerCase();

  if (lower.includes('makan') || lower.includes('minum') || lower.includes('kuliner')) {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
        <rect x="11" y="1" width="1" height="3" fill="#DC2626" />
        <rect x="10" y="4" width="5" height="1" fill="#4A2B18" />
        <rect x="10" y="5" width="5" height="8" fill="#EF4444" />
        <rect x="11" y="7" width="3" height="2" fill="#FFFFFF" />
        <rect x="10" y="13" width="5" height="1" fill="#4A2B18" />
        <rect x="2" y="5" width="7" height="1" fill="#4A2B18" />
        <rect x="1" y="6" width="9" height="2" fill="#F59E0B" />
        <rect x="3" y="6" width="1" height="1" fill="#FEF3C7" />
        <rect x="6" y="6" width="1" height="1" fill="#FEF3C7" />
        <rect x="1" y="8" width="9" height="1" fill="#22C55E" />
        <rect x="1" y="9" width="9" height="2" fill="#78350F" />
        <rect x="1" y="11" width="9" height="1" fill="#FBBF24" />
        <rect x="2" y="12" width="7" height="2" fill="#D97706" />
        <rect x="2" y="14" width="7" height="1" fill="#4A2B18" />
      </svg>
    );
  }

  if (lower.includes('transport') || lower.includes('bensin') || lower.includes('ojek')) {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
        <rect x="4" y="4" width="8" height="1" fill="#4A2B18" />
        <rect x="3" y="5" width="10" height="3" fill="#DC2626" />
        <rect x="4" y="5" width="3" height="2" fill="#BAE6FD" />
        <rect x="8" y="5" width="4" height="2" fill="#BAE6FD" />
        <rect x="1" y="8" width="14" height="3" fill="#EF4444" />
        <rect x="1" y="9" width="1" height="1" fill="#FDE047" />
        <rect x="14" y="9" width="1" height="1" fill="#FCA5A5" />
        <rect x="1" y="11" width="14" height="1" fill="#4A2B18" />
        <rect x="3" y="11" width="3" height="3" fill="#1F2937" />
        <rect x="10" y="11" width="3" height="3" fill="#1F2937" />
        <rect x="4" y="12" width="1" height="1" fill="#D1D5DB" />
        <rect x="11" y="12" width="1" height="1" fill="#D1D5DB" />
      </svg>
    );
  }

  if (lower.includes('kos') || lower.includes('utilitas') || lower.includes('rumah') || lower.includes('listrik')) {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
        <rect x="7" y="1" width="2" height="1" fill="#4A2B18" />
        <rect x="5" y="2" width="6" height="2" fill="#DC2626" />
        <rect x="3" y="4" width="10" height="2" fill="#B91C1C" />
        <rect x="1" y="6" width="14" height="2" fill="#991B1B" />
        <rect x="3" y="8" width="10" height="6" fill="#FEF3C7" />
        <rect x="2" y="8" width="1" height="6" fill="#4A2B18" />
        <rect x="13" y="8" width="1" height="6" fill="#4A2B18" />
        <rect x="7" y="10" width="3" height="4" fill="#92400E" />
        <rect x="4" y="9" width="2" height="2" fill="#60A5FA" />
        <rect x="11" y="9" width="1" height="2" fill="#60A5FA" />
        <rect x="2" y="14" width="12" height="1" fill="#4A2B18" />
      </svg>
    );
  }

  if (lower.includes('hibur') || lower.includes('game') || lower.includes('nonton')) {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
        <rect x="6" y="2" width="7" height="2" fill="#4A2B18" />
        <rect x="6" y="3" width="7" height="2" fill="#EF4444" />
        <rect x="6" y="5" width="2" height="6" fill="#DC2626" />
        <rect x="11" y="5" width="2" height="5" fill="#DC2626" />
        <rect x="3" y="10" width="5" height="4" fill="#B91C1C" />
        <rect x="4" y="11" width="3" height="2" fill="#EF4444" />
        <rect x="9" y="9" width="4" height="4" fill="#B91C1C" />
        <rect x="10" y="10" width="2" height="2" fill="#EF4444" />
      </svg>
    );
  }

  if (lower.includes('kuliah') || lower.includes('buku') || lower.includes('ajar')) {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
        <rect x="2" y="3" width="12" height="1" fill="#4A2B18" />
        <rect x="2" y="4" width="6" height="9" fill="#10B981" />
        <rect x="8" y="4" width="6" height="9" fill="#059669" />
        <rect x="3" y="5" width="4" height="6" fill="#FFFDF4" />
        <rect x="9" y="5" width="4" height="6" fill="#F5EFE2" />
        <rect x="4" y="6" width="2" height="1" fill="#6B6257" />
        <rect x="4" y="8" width="2" height="1" fill="#6B6257" />
        <rect x="10" y="6" width="2" height="1" fill="#6B6257" />
        <rect x="2" y="13" width="12" height="1" fill="#4A2B18" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
      <rect x="5" y="2" width="6" height="2" fill="#4A2B18" />
      <rect x="6" y="4" width="4" height="1" fill="#D97706" />
      <rect x="3" y="5" width="10" height="9" fill={warna} />
      <rect x="2" y="7" width="1" height="6" fill="#4A2B18" />
      <rect x="13" y="7" width="1" height="6" fill="#4A2B18" />
      <rect x="3" y="14" width="10" height="1" fill="#4A2B18" />
      <rect x="7" y="7" width="2" height="5" fill="#FFFDF4" />
      <rect x="6" y="8" width="4" height="1" fill="#FFFDF4" />
      <rect x="6" y="10" width="4" height="1" fill="#FFFDF4" />
    </svg>
  );
}
