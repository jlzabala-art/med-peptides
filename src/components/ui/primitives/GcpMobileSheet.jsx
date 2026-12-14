'use client';

import React from 'react';
import { Drawer as VaulDrawer } from 'vaul';
import { cn } from '@/lib/cn';

export const GcpMobileSheet = VaulDrawer.Root;
export const GcpMobileSheetTrigger = VaulDrawer.Trigger;
export const GcpMobileSheetClose = VaulDrawer.Close;

export const GcpMobileSheetContent = React.forwardRef(function GcpMobileSheetContent(
  { className, children, title = 'Panel', description = '', ...props },
  ref
) {
  return (
    <VaulDrawer.Portal>
      <VaulDrawer.Overlay className="gcp-p-sheet-overlay" />
      <VaulDrawer.Content
        ref={ref}
        className={cn('gcp-p-sheet-content gcp-primitive', className)}
        {...props}
      >
        <div className="gcp-p-sheet-handle" aria-hidden="true" />
        <VaulDrawer.Title className="gcp-p-sheet-title">{title}</VaulDrawer.Title>
        {description ? (
          <VaulDrawer.Description className="gcp-p-sheet-description">
            {description}
          </VaulDrawer.Description>
        ) : (
          <VaulDrawer.Description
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
          </VaulDrawer.Description>
        )}
        <div className="gcp-p-sheet-body">{children}</div>
      </VaulDrawer.Content>
    </VaulDrawer.Portal>
  );
});
