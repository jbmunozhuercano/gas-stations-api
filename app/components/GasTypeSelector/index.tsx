import { JSX } from 'react';

/**
 * GasTypeSelector component allows the user to select the type of fuel for price comparison.
 *
 * @param {Object} props - The props for GasTypeSelector.
 * @param {string} props.priceKey - The currently selected fuel price key.
 * @param {(key: string) => void} props.onChange - Callback function to handle fuel type change.
 * @returns {JSX.Element} The rendered GasTypeSelector component.
 */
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
        <option value="Precio Gasoleo A">Gasóleo A</option>
        <option value="Precio Gasoleo Premium">Gasóleo Premium</option>
        <option value="Precio Gasolina 95 E5">Gasolina 95 E5</option>
        <option value="Precio Gasolina 98 E5">Gasolina 98 E5</option>
      </select>
    </div>
  );
}
