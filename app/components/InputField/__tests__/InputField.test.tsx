import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { InputField } from '..';

describe('InputField', () => {
  it('renders with placeholder', () => {
    render(
      <InputField
        type="text"
        placeholder="Municipio, estación o C.P."
        searchTerm=""
        onInputChange={() => {}}
      />
    );
    expect(
      screen.getByPlaceholderText('Municipio, estación o C.P.')
    ).toBeInTheDocument();
  });

  it('calls onInputChange with the typed value', () => {
    const onInputChange = vi.fn();
    render(
      <InputField
        type="text"
        placeholder="Municipio, estación o C.P."
        searchTerm=""
        onInputChange={onInputChange}
      />
    );

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'Madrid' },
    });
    expect(onInputChange).toHaveBeenCalledWith('Madrid');
  });

  it('allows spaces and keeps them while typing', () => {
    const onInputChange = vi.fn();
    render(
      <InputField
        type="text"
        placeholder="Municipio, estación o C.P."
        searchTerm=""
        onInputChange={onInputChange}
      />
    );

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'San Sebastián' },
    });
    expect(onInputChange).toHaveBeenCalledWith('San Sebastián');
  });

  it('allows apostrophes and digits', () => {
    const onInputChange = vi.fn();
    render(
      <InputField
        type="text"
        placeholder="Municipio, estación o C.P."
        searchTerm=""
        onInputChange={onInputChange}
      />
    );

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: "L'Hospitalet" },
    });
    expect(onInputChange).toHaveBeenCalledWith("L'Hospitalet");

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: '28921' },
    });
    expect(onInputChange).toHaveBeenCalledWith('28921');
  });

  it('does not trim trailing spaces before notifying the parent', () => {
    const onInputChange = vi.fn();
    render(
      <InputField
        type="text"
        placeholder="Municipio, estación o C.P."
        searchTerm=""
        onInputChange={onInputChange}
      />
    );

    fireEvent.change(screen.getByRole('textbox'), {
      target: { value: 'San ' },
    });
    expect(onInputChange).toHaveBeenCalledWith('San ');
  });

  it('is disabled when disabled prop is true', () => {
    render(
      <InputField
        type="text"
        placeholder="Municipio, estación o C.P."
        searchTerm=""
        onInputChange={() => {}}
        disabled={true}
      />
    );
    expect(screen.getByRole('textbox')).toBeDisabled();
  });

  it('is enabled when disabled prop is false', () => {
    render(
      <InputField
        type="text"
        placeholder="Municipio, estación o C.P."
        searchTerm=""
        onInputChange={() => {}}
        disabled={false}
      />
    );
    expect(screen.getByRole('textbox')).toBeEnabled();
  });

  it('has correct aria-label', () => {
    render(
      <InputField
        type="text"
        placeholder="Municipio, estación o C.P."
        searchTerm=""
        onInputChange={() => {}}
      />
    );
    expect(
      screen.getByLabelText('Buscar por municipio, estación o código postal')
    ).toBeInTheDocument();
  });

  it('displays current search term value', () => {
    render(
      <InputField
        type="text"
        placeholder="Municipio, estación o C.P."
        searchTerm="Valencia"
        onInputChange={() => {}}
      />
    );
    expect(screen.getByRole('textbox')).toHaveValue('Valencia');
  });

  it('shows a clear button only when there is text and the field is enabled', () => {
    const onClear = vi.fn();
    const { rerender } = render(
      <InputField
        type="text"
        placeholder="Municipio, estación o C.P."
        searchTerm=""
        onInputChange={() => {}}
        onClear={onClear}
        disabled={false}
      />
    );

    expect(
      screen.queryByRole('button', { name: 'Limpiar búsqueda' })
    ).not.toBeInTheDocument();

    rerender(
      <InputField
        type="text"
        placeholder="Municipio, estación o C.P."
        searchTerm="Valencia"
        onInputChange={() => {}}
        onClear={onClear}
        disabled
      />
    );
    expect(
      screen.queryByRole('button', { name: 'Limpiar búsqueda' })
    ).not.toBeInTheDocument();

    rerender(
      <InputField
        type="text"
        placeholder="Municipio, estación o C.P."
        searchTerm="Valencia"
        onInputChange={() => {}}
        onClear={onClear}
        disabled={false}
      />
    );
    const clearButton = screen.getByRole('button', {
      name: 'Limpiar búsqueda',
    });
    expect(clearButton).toHaveAttribute('type', 'button');
    fireEvent.click(clearButton);
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});
