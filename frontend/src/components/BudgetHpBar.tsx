interface BudgetHpBarProps {
  persen: number;
}

export function BudgetHpBar({ persen }: BudgetHpBarProps) {
  const totalSegmen = 20;
  const clampedPersen = Math.max(0, persen);
  const terisi = Math.min(totalSegmen, Math.round((clampedPersen / 100) * totalSegmen));

  const warnaSegmen =
    clampedPersen > 100
      ? 'bg-[#EF4444]'
      : clampedPersen >= 80
        ? 'bg-[#EAB308]'
        : clampedPersen >= 50
          ? 'bg-[#22C55E]'
          : 'bg-[#84CC16]';

  const warnaTeks =
    clampedPersen > 100
      ? 'text-[#DC2626]'
      : clampedPersen >= 80
        ? 'text-[#B45309]'
        : 'text-[#15803D]';

  return (
    <div className="flex items-center gap-3">
      <div className="flex flex-1 gap-[2px] rounded border border-[#6B4C35] bg-[#F3EAD8] p-[2px]">
        {Array.from({ length: totalSegmen }).map((_, idx) => (
          <span
            key={idx}
            className={`h-2.5 flex-1 rounded-[1px] transition-colors ${
              idx < terisi ? warnaSegmen : 'bg-[#EFE6D5]'
            }`}
          />
        ))}
      </div>
      <span className={`w-12 text-right text-xs font-extrabold tabular-nums ${warnaTeks}`}>
        {Math.round(clampedPersen)}%
      </span>
    </div>
  );
}
