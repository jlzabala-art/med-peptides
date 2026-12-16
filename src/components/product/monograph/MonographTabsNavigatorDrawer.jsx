"use client";

import React from 'react';
import {
  FlaskConical,
  Layers,
  Syringe,
  ShieldCheck,
  FileText,
  Sparkles,
  Check,
  ChevronRight,
} from '@/lib/icons';
import {
  GcpMobileSheet,
  GcpMobileSheetContent,
} from '@/components/ui/primitives';
import { triggerHaptic } from '@/utils/haptics';
import { getMonographStrings } from '@/utils/monographTranslations';

export default function MonographTabsNavigatorDrawer({
  isOpen = false,
  onClose,
  activeTab = 'overview',
  onSelectTab,
  protocolCount = 3,
  lang = 'en',
}) {
  const tM = getMonographStrings(lang);

  const tabs = [
    {
      id: 'overview',
      number: 1,
      name: tM.tabOverview,
      subtitle: tM.tabOverviewSub,
      icon: FlaskConical,
    },
    {
      id: 'protocols',
      number: 2,
      name: tM.tabProtocols,
      badge: protocolCount,
      subtitle: tM.tabProtocolsSub,
      icon: Layers,
    },
    {
      id: 'preparation',
      number: 3,
      name: tM.tabPreparation,
      subtitle: tM.tabPreparationSub,
      icon: Syringe,
    },
    {
      id: 'quality',
      number: 4,
      name: tM.tabQuality,
      subtitle: tM.tabQualitySub,
      icon: ShieldCheck,
    },
    {
      id: 'references',
      number: 5,
      name: tM.tabReferences,
      subtitle: tM.tabReferencesSub,
      icon: FileText,
    },
    {
      id: 'synergy',
      number: 6,
      name: tM.tabSynergy,
      subtitle: tM.tabSynergySub,
      icon: Sparkles,
    },
  ];

  return (
    <GcpMobileSheet open={isOpen} onOpenChange={(open) => !open && onClose?.()}>
      <GcpMobileSheetContent
        title={tM.monographNavigation}
        description={tM.sectionsNavLbl}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingBottom: '1rem' }}>
          {tabs.map((tab) => {
            const isSelected = activeTab === tab.id;
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  onSelectTab?.(tab.id);
                  onClose?.();
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '12px 14px',
                  minHeight: '52px',
                  borderRadius: '10px',
                  border: isSelected ? '1.5px solid #1a73e8' : '1px solid #dadce0',
                  background: isSelected ? '#e8f0fe' : '#ffffff',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                  <div
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '8px',
                      background: isSelected ? '#1a73e8' : '#f1f3f4',
                      color: isSelected ? '#ffffff' : '#5f6368',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={17} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, color: isSelected ? '#1a73e8' : '#80868b' }}>
                        {tab.number}/6
                      </span>
                      <strong style={{ fontSize: '0.88rem', color: isSelected ? '#1a73e8' : '#202124', fontWeight: isSelected ? 700 : 600 }}>
                        {tab.name}
                      </strong>
                      {tab.badge ? (
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            background: isSelected ? '#1a73e8' : '#e8eaed',
                            color: isSelected ? '#ffffff' : '#3c4043',
                            padding: '1px 6px',
                            borderRadius: '10px',
                          }}
                        >
                          {tab.badge}
                        </span>
                      ) : null}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: '#5f6368', marginTop: '2px' }}>
                      {tab.subtitle}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0, marginLeft: '8px' }}>
                  {isSelected ? (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        width: '24px',
                        height: '24px',
                        borderRadius: '50%',
                        background: '#1a73e8',
                        color: '#ffffff',
                      }}
                    >
                      <Check size={14} />
                    </span>
                  ) : (
                    <ChevronRight size={18} color="#80868b" />
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </GcpMobileSheetContent>
    </GcpMobileSheet>
  );
}
