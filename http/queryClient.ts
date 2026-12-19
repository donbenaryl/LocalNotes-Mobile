import { QueryClient } from '@tanstack/react-query';

/** App-wide client; module-level so non-React code (auth store) can reset the cache on logout. */
export const queryClient = new QueryClient();
