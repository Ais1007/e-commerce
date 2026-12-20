import React, { Suspense } from 'react';
import { AuthClient } from '@/components/auth/AuthClient';

export default function RegisterPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-light-surface" />}>
      <AuthClient initialMode="register" />
    </Suspense>
  );
}
