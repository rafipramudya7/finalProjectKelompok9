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

export function PixelPiggyLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Gold coin dropping into slot */}
      <rect x="6" y="0" width="4" height="1" fill="#8C5800" />
      <rect x="5" y="1" width="1" height="2" fill="#8C5800" />
      <rect x="10" y="1" width="1" height="2" fill="#8C5800" />
      <rect x="6" y="1" width="4" height="2" fill="#FFD700" />
      <rect x="7" y="1" width="2" height="1" fill="#FFF3A8" />
      <rect x="6" y="3" width="4" height="1" fill="#B77900" />
      {/* Piggy ears & outline */}
      <rect x="4" y="4" width="2" height="1" fill="#4A2B18" />
      <rect x="10" y="4" width="2" height="1" fill="#4A2B18" />
      <rect x="3" y="5" width="10" height="1" fill="#4A2B18" />
      <rect x="2" y="6" width="1" height="6" fill="#4A2B18" />
      <rect x="13" y="6" width="1" height="6" fill="#4A2B18" />
      {/* Piggy pink body */}
      <rect x="4" y="5" width="2" height="1" fill="#F99BB3" />
      <rect x="10" y="5" width="2" height="1" fill="#F99BB3" />
      <rect x="3" y="6" width="10" height="6" fill="#FFB3C6" />
      <rect x="6" y="6" width="4" height="1" fill="#4A2B18" />
      <rect x="4" y="7" width="3" height="1" fill="#FFD6E0" />
      {/* Snout & eye */}
      <rect x="1" y="8" width="2" height="3" fill="#4A2B18" />
      <rect x="2" y="8" width="2" height="3" fill="#FF8FAB" />
      <rect x="2" y="9" width="1" height="1" fill="#4A2B18" />
      <rect x="5" y="8" width="1" height="1" fill="#4A2B18" />
      <rect x="6" y="9" width="1" height="1" fill="#FF8FAB" />
      {/* Curly tail */}
      <rect x="14" y="7" width="1" height="2" fill="#FB6F92" />
      <rect x="15" y="6" width="1" height="1" fill="#FB6F92" />
      {/* Belly & feet */}
      <rect x="3" y="12" width="10" height="1" fill="#4A2B18" />
      <rect x="4" y="13" width="2" height="2" fill="#F99BB3" />
      <rect x="10" y="13" width="2" height="2" fill="#F99BB3" />
      <rect x="4" y="15" width="2" height="1" fill="#4A2B18" />
      <rect x="10" y="15" width="2" height="1" fill="#4A2B18" />
    </svg>
  );
}

export function PixelCloverIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Top leaves */}
      <rect x="4" y="1" width="3" height="1" fill="#1B5E20" />
      <rect x="9" y="1" width="3" height="1" fill="#1B5E20" />
      <rect x="3" y="2" width="4" height="3" fill="#4ADE80" />
      <rect x="9" y="2" width="4" height="3" fill="#22C55E" />
      <rect x="4" y="2" width="2" height="1" fill="#86EFAC" />
      <rect x="10" y="2" width="2" height="1" fill="#86EFAC" />
      {/* Center */}
      <rect x="7" y="4" width="2" height="4" fill="#16A34A" />
      {/* Bottom leaves */}
      <rect x="2" y="6" width="5" height="3" fill="#22C55E" />
      <rect x="9" y="6" width="5" height="3" fill="#16A34A" />
      <rect x="4" y="9" width="3" height="2" fill="#15803D" />
      <rect x="9" y="9" width="3" height="2" fill="#15803D" />
      {/* Outline & stem */}
      <rect x="2" y="5" width="1" height="4" fill="#1B5E20" />
      <rect x="13" y="5" width="1" height="4" fill="#1B5E20" />
      <rect x="7" y="10" width="2" height="4" fill="#15803D" />
      <rect x="8" y="14" width="2" height="1" fill="#1B5E20" />
    </svg>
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
      <rect x="5" y="0" width="2" height="12" fill="#F5B700" />
      <rect x="0" y="5" width="12" height="2" fill="#F5B700" />
      <rect x="4" y="4" width="4" height="4" fill="#FFE896" />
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

  // Burger & Minum
  if (lower.includes('makan') || lower.includes('minum') || lower.includes('kuliner')) {
    return (
      <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={className} aria-hidden="true">
        {/* Soda cup on right */}
        <rect x="11" y="1" width="1" height="3" fill="#DC2626" />
        <rect x="10" y="4" width="5" height="1" fill="#4A2B18" />
        <rect x="10" y="5" width="5" height="8" fill="#EF4444" />
        <rect x="11" y="7" width="3" height="2" fill="#FFFFFF" />
        <rect x="10" y="13" width="5" height="1" fill="#4A2B18" />
        {/* Burger on left */}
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

  // Mobil / Transportasi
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

  // Rumah / Kos & Utilitas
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

  // Hiburan / Musik / Game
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

  // Kuliah & Buku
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

  // Default: Kantong Koin Pixel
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
