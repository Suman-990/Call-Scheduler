import { TIMEZONES, getStoredTZ, setStoredTZ } from '../lib/timezone';
import { useState } from 'react';

/**
 * A compact timezone picker pill.
 * onChange(tzId) is called when the user switches timezone.
 */
export default function TZSelector({ value, onChange }) {
  return (
    <div style={{ display: 'flex', border: '1px solid var(--border)', borderRadius: '2px', overflow: 'hidden', flexShrink: 0 }}>
      {TIMEZONES.map(tz => (
        <button
          key={tz.id}
          onClick={() => {
            setStoredTZ(tz.id);
            onChange?.(tz.id);
          }}
          style={{
            padding: '5px 12px',
            background: value === tz.id ? 'var(--primary)' : 'transparent',
            color:      value === tz.id ? 'var(--on-primary)' : 'var(--text-muted)',
            border:     'none',
            borderRight: tz.id !== TIMEZONES[TIMEZONES.length - 1].id ? '1px solid var(--border)' : 'none',
            cursor:     'pointer',
            fontFamily: 'var(--font-mono)',
            fontSize:   '10px',
            textTransform: 'uppercase',
            letterSpacing: '0.06em',
            transition: 'background 0.1s, color 0.1s',
            whiteSpace: 'nowrap',
          }}
        >
          {tz.id}
        </button>
      ))}
    </div>
  );
}
