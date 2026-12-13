import type { CSSProperties, ReactNode } from 'react';
import type { StatusPeriode } from '../types/contracts';

export type PriceTagVariant =
  | 'danger'
  | 'dangerSolid'
  | 'success'
  | 'amber'
  | 'goldStrong'
  | 'neutral'
  | 'whiteRed';

export type PriceTagSize = 'xs' | 'sm' | 'md';

interface PriceTagColors {
  bgTop: string;
  bgBottom: string;
  border: string;
  text: string;
  hole?: string;
}

const VARIANT_COLORS: Record<PriceTagVariant, PriceTagColors> = {
  danger: {
    bgTop: '#FEE2E2',
    bgBottom: '#FECACA',
    border: '#EF4444',
    text: '#B91C1C',
  },
  dangerSolid: {
    bgTop: '#EF4444',
    bgBottom: '#DC2626',
    border: '#991B1B',
    text: '#FFFFFF',
    hole: '#FEE2E2',
  },
  success: {
    bgTop: '#DCFCE7',
    bgBottom: '#BBF7D0',
    border: '#22C55E',
    text: '#15803D',
  },
  amber: {
    bgTop: '#FEF3C7',
    bgBottom: '#FDE68A',
    border: '#D97706',
    text: '#92400E',
  },
  goldStrong: {
    bgTop: '#FDE047',
    bgBottom: '#F5B700',
    border: '#92400E',
    text: '#3B1E0D',
  },
  neutral: {
    bgTop: '#FFFDF6',
    bgBottom: '#F2E7CF',
    border: '#C4AC82',
    text: '#5C5347',
  },
  whiteRed: {
    bgTop: '#FFFFFF',
    bgBottom: '#FEF2F2',
    border: '#FCA5A5',
    text: '#DC2626',
    hole: '#DC2626',
  },
};

const SIZE_CLASSES: Record<PriceTagSize, string> = {
  xs: 'pl-[18px] pr-2 py-[2px] text-[10px]',
  sm: 'pl-[19px] pr-2.5 py-[3px] text-[11px]',
  md: 'pl-[21px] pr-3 py-1 text-xs',
};

export function getStatusPeriodeVariant(status: StatusPeriode): PriceTagVariant {
  switch (status) {
    case 'DRAFT':
      return 'amber';
    case 'AKTIF':
      return 'success';
    case 'SELESAI_SURPLUS':
      return 'goldStrong';
    case 'SELESAI_DEFISIT':
      return 'danger';
    case 'DIBATALKAN':
    default:
      return 'neutral';
  }
}

export interface PriceTagBadgeProps {
  variant?: PriceTagVariant;
  size?: PriceTagSize;
  as?: 'span' | 'button';
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  bodyClassName?: string;
  title?: string;
  children: ReactNode;
}

export function PriceTagBadge({
  variant = 'amber',
  size = 'sm',
  as = 'span',
  onClick,
  disabled = false,
  className = '',
  bodyClassName = '',
  title,
  children,
}: PriceTagBadgeProps) {
  const colors = VARIANT_COLORS[variant];
  const styleVars = {
    '--tag-bg-top': colors.bgTop,
    '--tag-bg-bottom': colors.bgBottom,
    '--tag-border': colors.border,
    '--tag-text': colors.text,
    '--tag-hole': colors.hole ?? '#FFFDF8',
  } as CSSProperties;

  const content = (
    <span className="price-tag-shell">
      <span className={`price-tag-body ${SIZE_CLASSES[size]} ${bodyClassName}`}>
        {children}
      </span>
    </span>
  );

  if (as === 'button') {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        title={title}
        style={styleVars}
        className={`price-tag disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <span title={title} style={styleVars} className={`price-tag ${className}`}>
      {content}
    </span>
  );
}
