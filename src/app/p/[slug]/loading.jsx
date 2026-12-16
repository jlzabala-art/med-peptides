import React from 'react';
import TemplateSkeleton from '@/components/shared/public/TemplateSkeleton';

export default function ProductLoading() {
  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#f8fafc',
        fontFamily: 'var(--font-inter), system-ui, -apple-system, sans-serif',
      }}
    >
      <div
        style={{
          height: '56px',
          backgroundColor: '#003666',
        }}
      />
      <main
        style={{
          maxWidth: '1320px',
          margin: '0 auto',
          padding: '1.5rem 1.25rem 3.5rem',
        }}
      >
        <TemplateSkeleton variant="detail" />
      </main>
    </div>
  );
}
