import { Component, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

import { Screen } from './screen';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/**
 * Catches render-time crashes (a bad prop, a null-pointer bug in a screen)
 * that TanStack Query's error state never sees, since those aren't thrown
 * from inside a query function. This is a last-resort net around the whole
 * app (mounted once in app/_layout.tsx), not a substitute for QueryBoundary.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack?: string | null }) {
    if (__DEV__) {
      console.error('[ErrorBoundary]', error, info.componentStack);
    }
  }

  reset = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      return (
        <Screen className="items-center justify-center gap-3">
          <Text variant="heading" className="text-center">
            Something went wrong
          </Text>
          <Text variant="caption" className="text-center">
            Please try again. If this keeps happening, restart the app.
          </Text>
          <Button label="Try again" onPress={this.reset} className="mt-2" />
        </Screen>
      );
    }

    return this.props.children;
  }
}
