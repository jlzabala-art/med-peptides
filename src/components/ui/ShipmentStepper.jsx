import React from 'react';

/**
 * ShipmentStepper — Displays a horizontal stepper for shipment tracking stages.
 * @param {{ label: string, status: 'completed'|'current'|'pending', timestamp?: string, notes?: string }[]} stages
 */
export default function ShipmentStepper({ stages = [] }) {
  return (
    <div className="shipment-stepper" role="list" aria-label="Shipment progress">
      {stages.map((stage, i) => {
        const isCompleted = stage.status === 'completed';
        const isCurrent = stage.status === 'current';
        const isPending = stage.status === 'pending';

        return (
          <div
            key={stage.label}
            className={`shipment-stepper__step ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}
            role="listitem"
            aria-current={isCurrent ? 'step' : undefined}
            title={[stage.timestamp, stage.notes].filter(Boolean).join(' — ')}
          >
            <div className="shipment-stepper__dot">
              {isCompleted ? '✓' : i + 1}
            </div>
            {i < stages.length - 1 && (
              <div className={`shipment-stepper__connector ${isCompleted ? 'completed' : ''}`} />
            )}
            <div className="shipment-stepper__label">{stage.label}</div>
            {stage.timestamp && (
              <div className="shipment-stepper__timestamp">{stage.timestamp}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
