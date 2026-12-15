"use client";

import React from 'react';
import { GcpTooltip } from './primitives/GcpTooltip';

export default function TooltipWrapper({ text, children, position = 'bottom' }) {
  if (!text) return children;
  const side = position === 'top' ? 'top' : 'bottom';
  return (
    <GcpTooltip content={text} side={side}>
      <span style={{ display: 'inline-flex' }}>{children}</span>
    </GcpTooltip>
  );
}
