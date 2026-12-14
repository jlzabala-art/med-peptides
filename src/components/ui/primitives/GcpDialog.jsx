'use client';

import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from '@/lib/icons';
import { cn } from '@/lib/cn';

export const GcpDialog = DialogPrimitive.Root;
export const GcpDialogTrigger = DialogPrimitive.Trigger;
export const GcpDialogPortal = DialogPrimitive.Portal;
export const GcpDialogClose = DialogPrimitive.Close;

export const GcpDialogOverlay = React.forwardRef(function GcpDialogOverlay(
  { className, ...props },
  ref
) {
  return (
    <DialogPrimitive.Overlay
      ref={ref}
      className={cn('gcp-p-overlay', className)}
      {...props}
    />
  );
});

export const GcpDialogContent = React.forwardRef(function GcpDialogContent(
  { className, children, size = 'md', hideCloseButton = false, ...props },
  ref
) {
  return (
    <GcpDialogPortal>
      <GcpDialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          'gcp-p-dialog gcp-primitive',
          size === 'lg' && 'gcp-p-dialog--lg',
          className
        )}
        {...props}
      >
        {children}
        {!hideCloseButton && (
          <DialogPrimitive.Close
            className="gcp-p-icon-close gcp-primitive"
            aria-label="Close dialog"
            style={{ position: 'absolute', top: '0.875rem', right: '1rem' }}
          >
            <X size={18} />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </GcpDialogPortal>
  );
});

export function GcpDialogHeader({ className, ...props }) {
  return <div className={cn('gcp-p-dialog-header', className)} {...props} />;
}

export const GcpDialogTitle = React.forwardRef(function GcpDialogTitle(
  { className, ...props },
  ref
) {
  return (
    <DialogPrimitive.Title
      ref={ref}
      className={cn('gcp-p-dialog-title', className)}
      {...props}
    />
  );
});

export const GcpDialogDescription = React.forwardRef(function GcpDialogDescription(
  { className, ...props },
  ref
) {
  return (
    <DialogPrimitive.Description
      ref={ref}
      className={cn('gcp-p-dialog-description', className)}
      {...props}
    />
  );
});

export function GcpDialogBody({ className, ...props }) {
  return <div className={cn('gcp-p-dialog-body', className)} {...props} />;
}

export function GcpDialogFooter({ className, ...props }) {
  return <div className={cn('gcp-p-dialog-footer', className)} {...props} />;
}
