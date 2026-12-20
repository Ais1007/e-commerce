'use client';

import React, { useState } from 'react';
import { Car } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProductImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function ProductImage({
  src,
  alt,
  className,
  fallbackTitle,
}: ProductImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-light-surface-container-low to-light-surface-container-high text-light-on-surface-variant p-3 text-center',
          className
        )}
        role="img"
        aria-label={alt}
      >
        <Car className="w-7 h-7 opacity-60" aria-hidden="true" />
        {fallbackTitle ? (
          <span className="text-label-sm line-clamp-2 max-w-[160px]">{fallbackTitle}</span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
