interface BudgetHpBarProps {
  persen: number;
}

export function BudgetHpBar({ persen }: BudgetHpBarProps) {
  const totalSegmen = 20;
  const clampedPersen = Math.max(0, persen);
  const terisi = Math.min(totalSegmen, Math.round((clampedPersen / 100) * totalSegmen));

  const warnaSegmen =
    clampedPersen > 100
      ? 'bg-[#DC2626]'
      : clampedPersen >= 80
        ? 'bg-[#F59E0B]'
        : clampedPersen >= 50
          ? 'bg-[#16A34A]'
          : 'bg-[#84CC16]';

  return (
    <div className="flex items-center gap-3">
      <div className="flex flex-1 gap-1 rounded-lg border border-[#E7DCC6] bg-[#F3EAD8] p-1">
        {Array.from({ length: totalSegmen }).map((_, idx) => (
          <span
            key={idx}
            className={`h-3 flex-1 rounded-[2px] transition-colors ${
              idx < terisi ? warnaSegmen : 'bg-[#E7DCC6]/60'
            }`}
          />
        ))}
      </div>
      <span
        className={`w-14 text-right text-sm font-bold tabular-nums ${
          clampedPersen > 100
            ? 'text-[#DC2626]'
            : clampedPersen >= 80
              ? 'text-[#B45309]'
              : 'text-[#15803D]'
        }`}
      >
        {Math.round(clampedPersen)}%
      </span>
    </div>
  );
}
