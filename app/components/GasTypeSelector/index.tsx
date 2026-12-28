import { JSX } from 'react';
import { FUEL_OPTIONS } from '../../constants/fuels';

export function GasTypeSelector({
  priceKey,
  onChange,
}: {
  priceKey: string;
  onChange: (key: string) => void;
}): JSX.Element {
  return (
    <div className="min-w-0 flex-1 lg:w-auto lg:flex-none">
      <select
        id="fuel-type-select"
        className="select-chevron h-10 w-full appearance-none truncate rounded-control border border-transparent bg-surface-muted pe-8 ps-3 text-[0.82rem] font-medium text-ink transition-colors hover:border-line-strong focus-visible:border-accent focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/20 lg:h-10 lg:w-[176px] lg:text-sm"
        value={priceKey}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Selecciona tipo de combustible"
      >
        {FUEL_OPTIONS.map((fuel) => (
          <option key={fuel.key} value={fuel.key}>
            {fuel.label}
          </option>
        ))}
      </select>
    </div>
  );
}
