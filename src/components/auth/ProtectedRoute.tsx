/**
 * Protected Route Component
 *
 * Wraps pages that require authentication.
 * Redirects to login if user is not authenticated.
 */

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { WorkspaceLoader } from '@/components/ui/WorkspaceLoader';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const router = useRouter();

  console.log('[ProtectedRoute] State:', { loading, hasUser: !!user, username: user?.username });

  useEffect(() => {
    if (!loading && !user) {
      console.log('[ProtectedRoute] Redirecting to login - no user after loading complete');
      router.push('/login');
    }
  }, [user, loading, router]);

  // Show loading state
  if (loading) {
    return (
      <WorkspaceLoader
        title="Loading workspace"
        subtitle="Verifying your session..."
      />
    );
  }

  // Not authenticated and not loading
  if (!user) {
    return null;
  }

  // Authenticated, show children
  return <>{children}</>;
}

export default ProtectedRoute;
