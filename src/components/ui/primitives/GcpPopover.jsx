'use client';

import React from 'react';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import { cn } from '@/lib/cn';

export const GcpPopover = PopoverPrimitive.Root;
export const GcpPopoverTrigger = PopoverPrimitive.Trigger;
export const GcpPopoverAnchor = PopoverPrimitive.Anchor;
export const GcpPopoverClose = PopoverPrimitive.Close;

export const GcpPopoverContent = React.forwardRef(function GcpPopoverContent(
  { className, align = 'center', sideOffset = 6, ...props },
  ref
) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        ref={ref}
        align={align}
        sideOffset={sideOffset}
        className={cn('gcp-p-popover gcp-primitive', className)}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
});
