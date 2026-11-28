"use client";

import React from 'react';
import { GOAL_LABELS } from '../../constants/goalTypes';

/**
 * MobileGoalChipsBar
 * ─────────────────────────────────────────────────────────────────────────────
 * Horizontal touch-scrollable chip filter bar for mobile viewports.
 * Displays all canonical goals for 1-tap thumb filtering.
 */
export default function MobileGoalChipsBar({ activeGoals = [], onToggleGoal }) {
  const goalsList = Object.keys(GOAL_LABELS).map(key => ({
    id: key,
    label: GOAL_LABELS[key]
  }));

  return (
    <div className="mobile-only mgc-container" style={{
      width: '100%',
      overflowX: 'auto',
      whiteSpace: 'nowrap',
      padding: '0.5rem 0.25rem',
      display: 'flex',
      gap: '0.4rem',
      WebkitOverflowScrolling: 'touch',
      msOverflowStyle: 'none',
      scrollbarWidth: 'none'
    }}>
      {goalsList.map((g) => {
        const isActive = activeGoals.includes(g.id);
        return (
          <button
            key={g.id}
            className={`mgc-chip${isActive ? ' mgc-chip--active' : ''}`}
            onClick={() => onToggleGoal(g.id)}
          >
            {g.label}
          </button>
        );
      })}
    </div>
  );
}
