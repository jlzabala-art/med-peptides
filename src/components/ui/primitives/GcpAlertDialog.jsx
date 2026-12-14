'use client';

import React, { useState, useEffect } from 'react';
import * as AlertDialogPrimitive from '@radix-ui/react-alert-dialog';
import { cn } from '@/lib/cn';

export const GcpAlertDialog = AlertDialogPrimitive.Root;
export const GcpAlertDialogTrigger = AlertDialogPrimitive.Trigger;
export const GcpAlertDialogPortal = AlertDialogPrimitive.Portal;

export const GcpAlertDialogOverlay = React.forwardRef(function GcpAlertDialogOverlay(
  { className, ...props },
  ref
) {
  return (
    <AlertDialogPrimitive.Overlay
      ref={ref}
      className={cn('gcp-p-overlay', className)}
      {...props}
    />
  );
});

export const GcpAlertDialogContent = React.forwardRef(function GcpAlertDialogContent(
  { className, ...props },
  ref
) {
  return (
    <GcpAlertDialogPortal>
      <GcpAlertDialogOverlay />
      <AlertDialogPrimitive.Content
        ref={ref}
        className={cn('gcp-p-dialog gcp-primitive', className)}
        {...props}
      />
    </GcpAlertDialogPortal>
  );
});

export function GcpAlertDialogHeader({ className, ...props }) {
  return <div className={cn('gcp-p-dialog-header', className)} {...props} />;
}

export function GcpAlertDialogFooter({ className, ...props }) {
  return <div className={cn('gcp-p-dialog-footer', className)} {...props} />;
}

export const GcpAlertDialogTitle = React.forwardRef(function GcpAlertDialogTitle(
  { className, ...props },
  ref
) {
  return (
    <AlertDialogPrimitive.Title
      ref={ref}
      className={cn('gcp-p-dialog-title', className)}
      {...props}
    />
  );
});

export const GcpAlertDialogDescription = React.forwardRef(function GcpAlertDialogDescription(
  { className, ...props },
  ref
) {
  return (
    <AlertDialogPrimitive.Description
      ref={ref}
      className={cn('gcp-p-dialog-description', className)}
      {...props}
    />
  );
});

export const GcpAlertDialogAction = AlertDialogPrimitive.Action;
export const GcpAlertDialogCancel = AlertDialogPrimitive.Cancel;

/**
 * GcpCriticalConfirmDialog — Enforces Golden Rule #10 (explicit typed confirmation
 * for irreversible destructive actions when resourceName is provided).
 */
export function GcpCriticalConfirmDialog({
  open,
  onOpenChange,
  title = 'Confirm critical action',
  description = 'This action cannot be undone.',
  confirmText = 'Confirm delete',
  cancelText = 'Cancel',
  resourceName = '',
  onConfirm,
  isPending = false,
}) {
  const [typedValue, setTypedValue] = useState('');

  useEffect(() => {
    if (!open) setTypedValue('');
  }, [open]);

  const requiresMatch = Boolean(resourceName && resourceName.trim().length > 0);
  const isMatched = !requiresMatch || typedValue.trim() === resourceName.trim();

  return (
    <GcpAlertDialog open={open} onOpenChange={onOpenChange}>
      <GcpAlertDialogContent>
        <GcpAlertDialogHeader style={{ flexDirection: 'column', alignItems: 'stretch' }}>
          <GcpAlertDialogTitle>{title}</GcpAlertDialogTitle>
          <GcpAlertDialogDescription>{description}</GcpAlertDialogDescription>
        </GcpAlertDialogHeader>

        {requiresMatch && (
          <div className="gcp-p-dialog-body">
            <div className="gcp-p-confirm-box">
              <div>
                Type <strong>{resourceName}</strong> to confirm this action:
              </div>
              <input
                type="text"
                className="gcp-p-input"
                value={typedValue}
                onChange={(e) => setTypedValue(e.target.value)}
                placeholder={resourceName}
                aria-label={`Type ${resourceName} to confirm`}
                autoFocus
              />
            </div>
          </div>
        )}

        <GcpAlertDialogFooter>
          <GcpAlertDialogCancel asChild>
            <button type="button" className="gcp-btn-secondary gcp-primitive" disabled={isPending}>
              {cancelText}
            </button>
          </GcpAlertDialogCancel>
          <GcpAlertDialogAction asChild>
            <button
              type="button"
              className="gcp-p-btn-danger gcp-primitive"
              disabled={!isMatched || isPending}
              onClick={(e) => {
                if (!isMatched || isPending) {
                  e.preventDefault();
                  return;
                }
                onConfirm?.();
              }}
            >
              {isPending ? 'Processing...' : confirmText}
            </button>
          </GcpAlertDialogAction>
        </GcpAlertDialogFooter>
      </GcpAlertDialogContent>
    </GcpAlertDialog>
  );
}
