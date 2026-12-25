import React from 'react';

export default function MagentaQuoteDetailLoading() {
  const pulse = {
    backgroundColor: '#e2e8f0',
    borderRadius: '6px',
    animation: 'pulse 1.4s ease-in-out infinite',
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', padding: '1.25rem 1rem 5rem' }}>
      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.45} }`}</style>
      <div style={{ maxWidth: '1160px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ ...pulse, width: '240px', height: '18px' }} />
        <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '1.25rem' }}>
          <div style={{ ...pulse, width: '60%', height: '24px', marginBottom: '10px' }} />
          <div style={{ ...pulse, width: '40%', height: '14px' }} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px' }}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px' }}>
              <div style={{ ...pulse, width: '50%', height: '10px', marginBottom: '8px' }} />
              <div style={{ ...pulse, width: '75%', height: '22px' }} />
            </div>
          ))}
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} style={{ ...pulse, width: '100%', height: '40px' }} />
          ))}
        </div>
      </div>
    </div>
  );
}
