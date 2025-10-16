import React, { Suspense, lazy } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { ErrorBoundary } from 'react-error-boundary';
import { ThemeProvider } from 'styled-components';

import { store } from './store';
import { theme } from './styles/theme';
import { GlobalStyles } from './styles/GlobalStyles';
import { AppRouter } from './routes/AppRouter';
import { ErrorFallback } from './components/common/ErrorFallback';
import { LoadingSpinner } from './components/common/LoadingSpinner';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { FeatureFlagProvider } from './contexts/FeatureFlagContext';

// Query client configuration with optimized defaults
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
      retry: (failureCount, error: any) => {
        // Don't retry on 4xx errors
        if (error?.response?.status >= 400 && error?.response?.status < 500) {
          return false;
        }
        return failureCount < 3;
      },
      refetchOnWindowFocus: false,
      refetchOnReconnect: 'always',
    },
    mutations: {
      retry: 1,
    },
  },
});

// Performance monitoring HOC
const withPerformanceMonitoring = (Component: React.ComponentType) => {
  return (props: any) => {
    React.useEffect(() => {
      // Log performance metrics
      if ('performance' in window) {
        const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
        console.log('Page load time:', perfData.loadEventEnd - perfData.fetchStart);
      }
    }, []);

    return <Component {...props} />;
  };
};

const App: React.FC = () => {
  return (
    <ErrorBoundary
      FallbackComponent={ErrorFallback}
      onReset={() => window.location.reload()}
      onError={(error, errorInfo) => {
        // Log to error tracking service (e.g., Sentry)
        console.error('Error caught by boundary:', error, errorInfo);
      }}
    >
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <ThemeProvider theme={theme}>
              <GlobalStyles />
              <FeatureFlagProvider>
                <AuthProvider>
                  <NotificationProvider>
                    <Suspense fallback={<LoadingSpinner fullScreen />}>
                      <AppRouter />
                    </Suspense>
                  </NotificationProvider>
                </AuthProvider>
              </FeatureFlagProvider>
            </ThemeProvider>
          </BrowserRouter>
          {process.env.NODE_ENV === 'development' && <ReactQueryDevtools />}
        </QueryClientProvider>
      </Provider>
    </ErrorBoundary>
  );
};

export default withPerformanceMonitoring(App);