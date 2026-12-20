import React, { Suspense } from 'react';
import { AuthClient } from '@/components/auth/AuthClient';

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-light-surface" />}>
      <AuthClient initialMode="login" />
    </Suspense>
  );
}
