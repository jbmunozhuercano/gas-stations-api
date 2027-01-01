'use client';

import { Component, type ReactNode, type JSX } from 'react';

interface MapErrorBoundaryProps {
  children: ReactNode;
  onRetry?: () => void;
}

interface MapErrorBoundaryState {
  hasError: boolean;
}

export class MapErrorBoundary extends Component<
  MapErrorBoundaryProps,
  MapErrorBoundaryState
> {
  state: MapErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): MapErrorBoundaryState {
    return { hasError: true };
  }


  private handleRetry = () => {
    this.setState({ hasError: false });
    this.props.onRetry?.();
  };

  render(): JSX.Element {
    if (!this.state.hasError) return <>{this.props.children}</>;

    return (
      <div
        role="alert"
        className="flex h-[54svh] min-h-[380px] w-full flex-col items-center justify-center gap-3 border-y border-line bg-surface-subtle px-6 text-center sm:h-[500px] lg:h-[clamp(580px,70vh,700px)] lg:min-h-[580px] lg:rounded-panel lg:border lg:border-line"
      >
        <p className="text-sm font-semibold text-ink">
          No se pudo cargar el mapa
        </p>
        <p className="max-w-sm text-xs leading-5 text-ink-muted">
          Las gasolineras siguen disponibles en la lista. Reintenta para volver
          a mostrar el mapa.
        </p>
        <button
          type="button"
          onClick={this.handleRetry}
          className="rounded-control bg-accent px-3.5 py-2 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-hover"
        >
          Reintentar mapa
        </button>
      </div>
    );
  }
}
