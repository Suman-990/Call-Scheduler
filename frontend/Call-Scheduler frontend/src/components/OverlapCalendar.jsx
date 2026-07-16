import { useState, useEffect, useCallback } from 'react';
import api from '../lib/api';
import TZSelector from './TZSelector';
import { getStoredTZ, setStoredTZ, utcHourToLabel, formatInTZ } from '../lib/timezone';

const DAYS_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

function addDays(isoDate, n) {
  const d = new Date(isoDate + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function getWeekStart(offset = 0) {
  const now = new Date();
  const day = now.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setUTCDate(now.getUTCDate() + diff + offset * 7);
  monday.setUTCHours(0, 0, 0, 0);
  return monday.toISOString().slice(0, 10);
}

/**
 * OverlapCalendar — shows joint availability for a user+mentor pair.
 * @param {string} userId
 * @param {string} mentorId
 * @param {function} onSlotSelect — called with { date, startTime, endTime, startHour }
 */
export default function OverlapCalendar({ userId, mentorId, onSlotSelect }) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [data,       setData]       = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');
  const [selected,   setSelected]   = useState(null); // { day, hour }
  const [tz,         setTz]         = useState(getStoredTZ);

  const weekStart = getWeekStart(weekOffset);

  const fetchGrid = useCallback(async () => {
    if (!userId || !mentorId) return;
    setLoading(true); setError(''); setData(null); setSelected(null);
    try {
      const { data: d } = await api.get('/admin/joint-availability', {
        params: { userId, mentorId, weekStart },
      });
      setData(d);
    } catch (e) {
      setError(e.response?.data?.error ?? 'Failed to load availability');
    } finally {
      setLoading(false);
    }
  }, [userId, mentorId, weekStart]);

  useEffect(() => { fetchGrid(); }, [fetchGrid]);

  const handleCellClick = (slot) => {
    if (!slot.both) return;
    setSelected({ day: slot.day, hour: slot.hour });
    const start = new Date(slot.date + 'T' + String(slot.hour).padStart(2, '0') + ':00:00Z');
    const end   = new Date(slot.date + 'T' + String(slot.hour + 1).padStart(2, '0') + ':00:00Z');
    onSlotSelect?.({
      date:       slot.date,
      startTime:  start.toISOString().slice(0, 16),
      endTime:    end.toISOString().slice(0, 16),
      startHour:  slot.hour,
      localLabel: `${utcHourToLabel(slot.hour, tz)} – ${utcHourToLabel(slot.hour + 1, tz)} ${tz}`, // e.g. "09:30 – 10:30 IST"
    });
  };

  const isSelected = (slot) => selected?.day === slot.day && selected?.hour === slot.hour;

  /* ── Styles ─────────────────────────────────── */
  const cellBase = {
    height: '40px',
    borderRight: '1px solid var(--border)',
    borderBottom: '1px solid var(--border)',
    cursor: 'default',
    position: 'relative',
    transition: 'background 0.08s',
  };

  function cellStyle(slot) {
    if (isSelected(slot)) {
      return { ...cellBase, background: 'var(--primary)', cursor: 'pointer' };
    }
    if (slot.both) {
      return {
        ...cellBase,
        background: 'var(--primary)',
        opacity: 0.6,
        cursor: 'pointer',
      };
    }
    if (slot.userFree) {
      // Only user available — subtle left stripe
      return {
        ...cellBase,
        background: 'linear-gradient(90deg, rgba(128,128,128,0.18) 0%, rgba(128,128,128,0.06) 100%)',
      };
    }
    if (slot.mentorFree) {
      // Only mentor available — subtle right stripe
      return {
        ...cellBase,
        background: 'linear-gradient(270deg, rgba(128,128,128,0.18) 0%, rgba(128,128,128,0.06) 100%)',
      };
    }
    return { ...cellBase, background: 'transparent' };
  }

  const gridTemplate = `64px repeat(7, 1fr)`;
  const rowStyle = { display: 'grid', gridTemplateColumns: gridTemplate };

  const weekLabel = data
    ? `${data.dates[0]} — ${data.dates[6]}`
    : `${weekStart} — ${addDays(weekStart, 6)}`;

  return (
    <div style={{ userSelect: 'none' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-faint)', marginBottom: '2px' }}>
            Joint Availability
          </p>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--text-muted)' }}>
            {weekLabel}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <TZSelector value={tz} onChange={id => { setStoredTZ(id); setTz(id); }} />
          {/* Week nav */}
          <div style={{ display: 'flex', border: '1px solid var(--border)' }}>
            <button
              onClick={() => setWeekOffset(v => v - 1)}
              disabled={weekOffset <= 0}
              style={{ padding: '6px 10px', background: 'transparent', border: 'none', borderRight: '1px solid var(--border)', cursor: weekOffset <= 0 ? 'not-allowed' : 'pointer', color: weekOffset <= 0 ? 'var(--text-faint)' : 'var(--text)', display: 'flex', alignItems: 'center' }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>chevron_left</span>
            </button>
            <button
              onClick={() => setWeekOffset(v => v + 1)}
              style={{ padding: '6px 10px', background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--text)', display: 'flex', alignItems: 'center' }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>chevron_right</span>
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: '16px', marginBottom: '12px' }}>
        {[
          { color: 'var(--primary)', label: 'Both Free (click to select)' },
          { color: 'rgba(128,128,128,0.18)', label: 'Only User Free' },
          { color: 'rgba(128,128,128,0.10)', label: 'Only Mentor Free' },
          { color: 'transparent', label: 'Neither Free', border: true },
        ].map(({ color, label, border }) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div style={{ width: '14px', height: '14px', background: color, border: border ? '1px solid var(--border)' : 'none', flexShrink: 0 }} />
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-faint)' }}>{label}</span>
          </div>
        ))}
      </div>

      {loading && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '200px', border: '1px solid var(--border)' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-faint)' }}>
            Loading availability...
          </span>
        </div>
      )}
      {error && (
        <div style={{ padding: '16px', border: '1px solid #ef4444' }}>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ef4444', textTransform: 'uppercase' }}>{error}</p>
        </div>
      )}

      {!loading && !error && data && (
        <div style={{ border: '1px solid var(--border)', overflow: 'auto' }}>
          {/* Day header */}
          <div style={{ ...rowStyle, background: 'var(--bg-container-low)', borderBottom: '2px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', borderRight: '1px solid var(--border)', padding: '10px 4px' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', textTransform: 'uppercase', color: 'var(--text-faint)' }}>{tz}</span>
            </div>
            {data.dates.map((dateStr, i) => {
              const d = new Date(dateStr + 'T00:00:00Z');
              const hasAny = data.grid.some(s => s.day === i && (s.userFree || s.mentorFree));
              const hasBoth = data.grid.some(s => s.day === i && s.both);
              return (
                <div key={dateStr} style={{
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  padding: '8px 4px', borderRight: '1px solid var(--border)',
                  background: hasBoth ? 'rgba(128,128,128,0.06)' : 'transparent',
                }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', textTransform: 'uppercase', color: 'var(--text-faint)', letterSpacing: '0.06em' }}>
                    {DAYS_SHORT[i]}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: 700, color: hasBoth ? 'var(--text)' : 'var(--text-muted)', marginTop: '2px' }}>
                    {d.getUTCDate()}
                  </span>
                  {hasBoth && (
                    <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--primary)', marginTop: '3px' }} />
                  )}
                </div>
              );
            })}
          </div>

          {/* Hour rows */}
          {HOURS.map(hour => (
            <div key={hour} style={{ ...rowStyle }}>
              {/* Time label */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '40px', borderRight: '1px solid var(--border)', borderBottom: '1px solid var(--border)', background: 'var(--bg-container-low)', flexShrink: 0, padding: '0 6px' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-faint)', whiteSpace: 'nowrap' }}>
                  {utcHourToLabel(hour, tz)}
                </span>
              </div>
              {/* Day cells */}
              {data.grid.filter(s => s.hour === hour).map(slot => (
                <div
                  key={`${slot.day}-${slot.hour}`}
                  style={cellStyle(slot)}
                  onClick={() => handleCellClick(slot)}
                  title={
                    slot.both ? `Click to select ${String(slot.hour).padStart(2,'0')}:00 – ${String(slot.hour+1).padStart(2,'0')}:00`
                    : slot.userFree ? `Only ${data.userName} is free`
                    : slot.mentorFree ? `Only ${data.mentorName} is free`
                    : 'Neither available'
                  }
                >
                  {isSelected(slot) && (
                    <div style={{
                      position: 'absolute', inset: 0, display: 'flex',
                      alignItems: 'center', justifyContent: 'center',
                    }}>
                      <span className="material-symbols-outlined" style={{ fontSize: '16px', color: 'var(--on-primary)' }}>check</span>
                    </div>
                  )}
                  {slot.both && !isSelected(slot) && (
                    <div style={{
                      position: 'absolute', inset: 0, opacity: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: 'var(--primary)',
                      transition: 'opacity 0.1s',
                    }}
                      onMouseEnter={e => e.currentTarget.style.opacity = '1'}
                      onMouseLeave={e => e.currentTarget.style.opacity = '0'}
                    >
                      <span className="material-symbols-outlined" style={{ fontSize: '14px', color: 'var(--on-primary)' }}>add</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {/* Selection info */}
      {selected && data && (
        <div style={{
          marginTop: '12px', padding: '12px 16px',
          background: 'var(--primary)', color: 'var(--on-primary)',
          display: 'flex', alignItems: 'center', gap: '12px',
        }}>
          <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>event_available</span>
          <div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.7 }}>Selected Slot</span>
            <p style={{ fontWeight: 700, fontSize: '14px', letterSpacing: '-0.02em', marginTop: '1px' }}>
              {DAYS_SHORT[selected.day]}, {data.dates[selected.day]}
              &nbsp;&middot;&nbsp;
              {utcHourToLabel(selected.hour, tz)} – {utcHourToLabel(selected.hour + 1, tz)} {tz}
            </p>
            {tz !== 'UTC' && (
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', opacity: 0.65, marginTop: '2px' }}>
                UTC: {String(selected.hour).padStart(2,'0')}:00 – {String(selected.hour + 1).padStart(2,'0')}:00
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
