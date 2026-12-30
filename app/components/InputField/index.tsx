import { ChangeEvent, JSX } from 'react';

type InputProps = {
  type: string;
  placeholder: string;
  searchTerm: string;
  onInputChange: (searchTerm: string) => void;
  onClear?: () => void;
  disabled?: boolean;
};

/** Campo de búsqueda por municipio, estación (rótulo) o código postal. */
export function InputField({
  type = 'text',
  placeholder,
  searchTerm,
  onInputChange,
  onClear,
  disabled = true,
}: InputProps): JSX.Element {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    onInputChange(e.target.value);
  };
  const showClear = searchTerm.length > 0 && !disabled && Boolean(onClear);

  return (
    <div className="relative min-w-0 flex-1 lg:w-full lg:flex-none xl:min-w-[180px] xl:flex-1">
      <input
        id="municipality-input"
        className={`h-10 w-full min-w-0 rounded-control border border-transparent bg-surface-muted px-3 text-[13px] text-ink transition-colors placeholder:text-ink-muted hover:border-line-strong focus-visible:border-accent focus-visible:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/20 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-surface-muted/70 disabled:text-ink-faint lg:h-10 lg:text-sm ${
          showClear ? 'pe-10' : ''
        }`}
        type={type}
        name="municipality"
        placeholder={placeholder}
        value={searchTerm}
        onChange={handleChange}
        autoComplete="address-level2"
        enterKeyHint="search"
        maxLength={80}
        disabled={disabled}
        aria-label="Buscar por municipio, estación o código postal"
      />
      {showClear && (
        <button
          type="button"
          className="absolute end-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-ink-muted transition-colors hover:bg-line/60 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30"
          onClick={onClear}
          aria-label="Limpiar búsqueda"
          title="Limpiar búsqueda"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      )}
    </div>
  );
}
