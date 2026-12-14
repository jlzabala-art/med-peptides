'use client';

import React from 'react';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { cn } from '@/lib/cn';

export const GcpTooltipProvider = TooltipPrimitive.Provider;
export const GcpTooltipRoot = TooltipPrimitive.Root;
export const GcpTooltipTrigger = TooltipPrimitive.Trigger;

export const GcpTooltipContent = React.forwardRef(function GcpTooltipContent(
  { className, sideOffset = 6, ...props },
  ref
) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        className={cn('gcp-p-tooltip', className)}
        {...props}
      />
    </TooltipPrimitive.Portal>
  );
});

/**
 * Convenience wrapper for standard GCP tooltips.
 */
export function GcpTooltip({ content, children, side = 'top', delayDuration = 250 }) {
  if (!content) return children;
  return (
    <GcpTooltipProvider delayDuration={delayDuration}>
      <GcpTooltipRoot>
        <GcpTooltipTrigger asChild>{children}</GcpTooltipTrigger>
        <GcpTooltipContent side={side}>{content}</GcpTooltipContent>
      </GcpTooltipRoot>
    </GcpTooltipProvider>
  );
}
