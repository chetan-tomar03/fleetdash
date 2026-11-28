import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { FullPageState } from './FullPageState';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  failed: boolean;
}

// Last safety net: if a component crashes, show a message instead of a blank page.
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('FleetDash UI crashed', error, info.componentStack);
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <FullPageState
        tone="error"
        title="Something went wrong"
        message="The screen crashed unexpectedly. Reloading usually fixes it."
        actionLabel="Reload"
        onAction={() => window.location.reload()}
      />
    );
  }
}
