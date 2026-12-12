import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { RefreshCw, AlertTriangle } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Application error caught by ErrorBoundary:', {
      name: error.name,
      message: error.message,
      componentStack: errorInfo.componentStack,
    });
  }

  handleRecover = (): void => {
    this.setState({ hasError: false });
  };

  handleReload = (): void => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#090a0f] text-white p-4 grid-lines">
          <div className="glass-card p-8 rounded-2xl neon-border-cyan max-w-md w-full text-center space-y-4">
            <AlertTriangle className="w-12 h-12 text-yellow-400 mx-auto" />
            <h1 className="font-orbitron text-2xl font-bold neon-text-cyan">
              Something went wrong
            </h1>
            <p className="text-sm text-muted-foreground">
              The game hit an unexpected error. Your progress is safe—tap below to resume cleanly.
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={this.handleRecover}
                className="w-full py-3 px-4 rounded-xl bg-primary text-primary-foreground font-orbitron font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
              >
                <RefreshCw className="w-4 h-4" />
                Resume Game
              </button>
              <button
                type="button"
                onClick={this.handleReload}
                className="w-full py-2.5 px-4 rounded-xl bg-card/60 border border-border text-foreground font-orbitron text-sm hover:bg-card transition-colors"
              >
                Reload Page
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
