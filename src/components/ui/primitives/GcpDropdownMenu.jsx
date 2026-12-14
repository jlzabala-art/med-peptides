'use client';

import React from 'react';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import { cn } from '@/lib/cn';

export const GcpDropdownMenu = DropdownMenuPrimitive.Root;
export const GcpDropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
export const GcpDropdownMenuGroup = DropdownMenuPrimitive.Group;
export const GcpDropdownMenuPortal = DropdownMenuPrimitive.Portal;

export const GcpDropdownMenuContent = React.forwardRef(function GcpDropdownMenuContent(
  { className, sideOffset = 6, align = 'end', ...props },
  ref
) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        align={align}
        className={cn('gcp-p-menu gcp-primitive', className)}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
});

export const GcpDropdownMenuItem = React.forwardRef(function GcpDropdownMenuItem(
  { className, destructive = false, ...props },
  ref
) {
  return (
    <DropdownMenuPrimitive.Item
      ref={ref}
      className={cn(
        'gcp-p-menu-item gcp-primitive',
        destructive && 'gcp-p-menu-item--danger',
        className
      )}
      {...props}
    />
  );
});

export const GcpDropdownMenuLabel = React.forwardRef(function GcpDropdownMenuLabel(
  { className, ...props },
  ref
) {
  return (
    <DropdownMenuPrimitive.Label
      ref={ref}
      className={cn('gcp-p-menu-label', className)}
      {...props}
    />
  );
});

export const GcpDropdownMenuSeparator = React.forwardRef(function GcpDropdownMenuSeparator(
  { className, ...props },
  ref
) {
  return (
    <DropdownMenuPrimitive.Separator
      ref={ref}
      className={cn('gcp-p-menu-separator', className)}
      {...props}
    />
  );
});
