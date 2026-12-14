"use client";

import React, { useState, useEffect, useRef } from 'react';
import * as TabsPrimitive from '@radix-ui/react-tabs';

/**
 * Universal Tabs component (Google Cloud Console Style)
 *
 * Mobile-First Rule (Golden Rule #23):
 * ─────────────────────────────────────────────────────
 * On viewports < 768px, the tab bar renders as a NATIVE <select> dropdown.
 * Desktop (≥768px): Radix UI accessible horizontal underline tab bar.
 */
export function Tabs({ tabs = [], defaultTab, activeTab: controlledTab, onChange, mobileSelect }) {
  const [internalTab, setInternalTab] = useState(defaultTab || tabs[0]?.id);
  const [isMobile, setIsMobile] = useState(false);
  const resizeRef = useRef(null);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    resizeRef.current = check;
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const isControlled = controlledTab !== undefined;
  const currentTab = isControlled ? controlledTab : internalTab;

  useEffect(() => {
    if (!isControlled && defaultTab) {
      setInternalTab(defaultTab);
    }
  }, [defaultTab, isControlled]);

  const handleTabClick = (id) => {
    if (!isControlled) setInternalTab(id);
    if (onChange) onChange(id);
  };

  const activeContent = tabs.find((t) => t.id === currentTab)?.content;
  const activeTabData = tabs.find((t) => t.id === currentTab);
  const useMobileSelect = mobileSelect !== undefined ? mobileSelect : isMobile;

  if (useMobileSelect) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
        <div style={{ padding: '0 0 0.75rem 0' }}>
          <div style={{ position: 'relative' }}>
            <select
              value={currentTab}
              onChange={(e) => handleTabClick(e.target.value)}
              style={{
                width: '100%',
                padding: '0.65rem 2.5rem 0.65rem 0.9rem',
                fontSize: '0.88rem',
                fontWeight: 600,
                color: 'var(--color-primary, #003666)',
                backgroundColor: '#ffffff',
                border: '1.5px solid var(--color-primary, #003666)',
                borderRadius: '8px',
                cursor: 'pointer',
                appearance: 'none',
                WebkitAppearance: 'none',
                outline: 'none',
                boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
              }}
            >
              {tabs.map((tab) => {
                const countStr = tab.count != null ? ` (${tab.count})` : '';
                return (
                  <option key={tab.id} value={tab.id}>
                    {tab.label}{countStr}
                  </option>
                );
              })}
            </select>
            <div
              style={{
                position: 'absolute',
                right: '0.7rem',
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none',
                color: 'var(--color-primary, #003666)',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </div>
          {activeTabData && (
            <div
              style={{
                marginTop: '0.35rem',
                fontSize: '0.72rem',
                color: '#64748b',
                paddingLeft: '0.1rem',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <span
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--color-primary, #003666)',
                  display: 'inline-block',
                  flexShrink: 0,
                }}
              />
              <span>Viewing: <strong>{activeTabData.label}</strong></span>
            </div>
          )}
        </div>

        {activeContent !== undefined && activeContent !== null && (
          <div style={{ flex: 1, paddingTop: '1rem', display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            {activeContent}
          </div>
        )}
      </div>
    );
  }

  return (
    <TabsPrimitive.Root
      value={currentTab}
      onValueChange={handleTabClick}
      style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}
    >
      <TabsPrimitive.List className="gcp-p-tabs-list">
        {tabs.map((tab) => {
          const isActive = currentTab === tab.id;
          const Icon = tab.icon;
          return (
            <TabsPrimitive.Trigger
              key={tab.id}
              value={tab.id}
              className="gcp-p-tabs-trigger gcp-primitive"
            >
              {Icon && <Icon size={16} />}
              {tab.label}
              {tab.count != null && (
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: '10px',
                    backgroundColor: isActive ? 'var(--color-primary, #003666)' : '#f1f5f9',
                    color: isActive ? '#ffffff' : '#64748b',
                    marginLeft: '2px',
                  }}
                >
                  {tab.count}
                </span>
              )}
            </TabsPrimitive.Trigger>
          );
        })}
      </TabsPrimitive.List>

      {tabs.map((tab) => (
        <TabsPrimitive.Content
          key={tab.id}
          value={tab.id}
          className="gcp-p-tabs-content"
          style={{ flex: 1, display: currentTab === tab.id ? 'flex' : 'none', flexDirection: 'column', minHeight: 0 }}
        >
          {tab.content}
        </TabsPrimitive.Content>
      ))}
    </TabsPrimitive.Root>
  );
}

export default Tabs;
