import { Component, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';

import { Screen } from './screen';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: Error | null;
}

/** A class component can't call hooks itself, so the actual (translated) fallback content is this small function component instead. */
function ErrorFallback({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation();

  return (
    <Screen className="items-center justify-center gap-3">
      <Text variant="heading" className="text-center">
        {t('errors.boundary.title')}
      </Text>
      <Text variant="caption" className="text-center">
        {t('errors.boundary.description')}
      </Text>
      <Button label={t('errors.boundary.retry')} onPress={onRetry} className="mt-2" />
    </Screen>
  );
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
      return <ErrorFallback onRetry={this.reset} />;
    }

    return this.props.children;
  }
}
