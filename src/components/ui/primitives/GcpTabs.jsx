'use client';

import React from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '@/lib/cn';

export const GcpTabs = TabsPrimitive.Root;

export const GcpTabsList = React.forwardRef(function GcpTabsList(
  { className, ...props },
  ref
) {
  return (
    <TabsPrimitive.List
      ref={ref}
      className={cn('gcp-p-tabs-list', className)}
      {...props}
    />
  );
});

export const GcpTabsTrigger = React.forwardRef(function GcpTabsTrigger(
  { className, ...props },
  ref
) {
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn('gcp-p-tabs-trigger gcp-primitive', className)}
      {...props}
    />
  );
});

export const GcpTabsContent = React.forwardRef(function GcpTabsContent(
  { className, ...props },
  ref
) {
  return (
    <TabsPrimitive.Content
      ref={ref}
      className={cn('gcp-p-tabs-content', className)}
      {...props}
    />
  );
});
