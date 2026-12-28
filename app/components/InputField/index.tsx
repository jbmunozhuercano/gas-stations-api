import { ChangeEvent, JSX } from 'react';

type InputProps = {
  type: string;
  placeholder: string;
  searchTerm: string;
  onInputChange: (searchTerm: string) => void;
  disabled?: boolean;
};

/**
 * Text input used to filter stations by municipality, station name or postal code.
 */

export function InputField({
  type = 'text',
  placeholder,
  searchTerm,
  onInputChange,
  disabled = true,
}: InputProps): JSX.Element {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    onInputChange(e.target.value);
  };

  return (
    <input
      id="municipality-input"
      className="h-10 min-w-0 flex-1 rounded-control border border-transparent bg-surface-muted px-3 text-[13px] text-ink transition-colors placeholder:text-ink-muted hover:border-line-strong focus-visible:border-accent focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/20 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-surface-muted/70 disabled:text-ink-faint lg:h-10 lg:w-[220px] lg:flex-none lg:text-sm"
      type={type}
      name="municipality"
      placeholder={placeholder}
      value={searchTerm}
      onChange={handleChange}
      autoComplete="address-level2"
      enterKeyHint="search"
      maxLength={80}
      disabled={disabled}
      aria-label="Buscar por municipio"
    />
  );
}
