'use client';

import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { Command } from 'cmdk';
import { Search } from '@/lib/icons';
import { cn } from '@/lib/cn';

export function GcpCommandPalette({
  open,
  onOpenChange,
  title = 'Quick search',
  placeholder = 'Search commands, pages, or records...',
  emptyText = 'No matching results found.',
  children,
  className,
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="gcp-p-overlay" />
        <DialogPrimitive.Content
          className={cn('gcp-p-dialog gcp-p-cmd-dialog gcp-primitive', className)}
          aria-label={title}
        >
          <DialogPrimitive.Title
            style={{
              position: 'absolute',
              width: 1,
              height: 1,
              overflow: 'hidden',
              clip: 'rect(0 0 0 0)',
              whiteSpace: 'nowrap',
            }}
          >
            {title}
          </DialogPrimitive.Title>
          <Command label={title}>
            <div className="gcp-p-cmd-input-wrap">
              <Search size={16} aria-hidden="true" style={{ color: '#5f6368', flexShrink: 0 }} />
              <Command.Input
                className="gcp-p-cmd-input"
                placeholder={placeholder}
                autoFocus
              />
              <kbd className="gcp-p-cmd-kbd">ESC</kbd>
            </div>
            <Command.List className="gcp-p-cmd-list">
              <Command.Empty className="gcp-p-cmd-empty">{emptyText}</Command.Empty>
              {children}
            </Command.List>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function GcpCommandGroup({ className, ...props }) {
  return <Command.Group className={cn('gcp-p-cmd-group', className)} {...props} />;
}

export function GcpCommandItem({ className, ...props }) {
  return <Command.Item className={cn('gcp-p-cmd-item', className)} {...props} />;
}

export const GcpCommandSeparator = Command.Separator;
