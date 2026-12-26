import { JSX } from 'react';
import styles from './InputField.module.css';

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
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onInputChange(e.target.value);
  };

  return (
    <input
      id="municipality-input"
      className={styles.input}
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
