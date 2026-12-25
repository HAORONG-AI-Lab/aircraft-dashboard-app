import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button, Card } from './ui';

interface ErrorBoundaryProps {
  resetKey?: string;
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <Card className="mx-auto mt-8 max-w-lg space-y-4 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-error-bg text-on-error-bg">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-on-surface">Something went wrong</h2>
            <p className="font-mono text-xs text-muted break-words">
              {this.state.error.message || 'Unexpected rendering error in this view.'}
            </p>
          </div>
          <div className="flex justify-center">
            <Button
              variant="tonal"
              size="sm"
              onClick={() => this.setState({ error: null })}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry View
            </Button>
          </div>
        </Card>
      );
    }
    return this.props.children;
  }
}
