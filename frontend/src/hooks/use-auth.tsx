'use client';

// ⚡ Re-export from canonical location to avoid circular deps
// The source of truth is features/auth/hooks/use-auth.tsx
export { AuthProvider, useAuth } from '@/features/auth/hooks/use-auth';
