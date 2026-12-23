'use client';

import React, { useMemo } from 'react';
import { ActivitySquare } from '@/lib/icons';
import AtlasChart from '@/components/ui/AtlasChart';

const ADHERENCE_DATA = [
  { name: 'Fully Adherent', value: 65, color: '#16a34a' },
  { name: 'Partial', value: 25, color: '#f59e0b' },
  { name: 'Non-Adherent', value: 10, color: '#dc2626' },
];

export default function ProtocolAdherenceWidget({ data = ADHERENCE_DATA }) {
  const safeData = Array.isArray(data) && data.length > 0 ? data : ADHERENCE_DATA;

  const option = useMemo(
    () => ({
      tooltip: { trigger: 'item', formatter: '{b}: {c}%' },
      series: [
        {
          name: 'Adherence',
          type: 'pie',
          radius: ['62%', '86%'],
          center: ['50%', '50%'],
          label: { show: false },
          itemStyle: { borderColor: '#ffffff', borderWidth: 2 },
          data: safeData.map((d) => ({
            name: d.name,
            value: d.value,
            itemStyle: { color: d.color },
          })),
        },
      ],
    }),
    [safeData]
  );

  return (
    <div
      className="card"
      style={{
        padding: '2rem',
        background: 'white',
        borderRadius: '24px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
        border: '1px solid #e2e8f0',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <h3
        style={{
          margin: '0 0 1rem 0',
          fontSize: '1.15rem',
          color: '#0f172a',
          fontWeight: 800,
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
        }}
      >
        <ActivitySquare size={18} color="var(--color-success)" /> Protocol Adherence
      </h3>
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '160px',
          position: 'relative',
        }}
      >
        <AtlasChart bare option={option} height={160} />
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <span style={{ fontSize: '1.5rem', fontWeight: 900, color: '#0f172a' }}>84%</span>
          <br />
          <span style={{ fontSize: '0.7rem', color: 'var(--color-text-secondary)', fontWeight: 600 }}>Avg</span>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: '1rem',
          borderTop: '1px solid #f1f5f9',
          paddingTop: '1rem',
          flexWrap: 'wrap',
          gap: '0.5rem',
        }}
      >
        {safeData.map((item) => (
          <div
            key={item.name}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.3rem',
              fontSize: '0.75rem',
              fontWeight: 600,
              color: 'var(--color-text-secondary)',
            }}
          >
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: item.color }} />
            {item.name}
          </div>
        ))}
      </div>
    </div>
  );
}
