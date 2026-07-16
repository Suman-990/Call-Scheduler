import { useState, useCallback, useRef, useEffect } from 'react';
import api from '../../lib/api';
import { PAGE, MONO_LABEL } from '../../lib/styles';
import TZSelector from '../../components/TZSelector';
import { getStoredTZ, utcHourToLabel } from '../../lib/timezone';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
// Show 9am–9pm (useful working hours, not overwhelming 24 slots)
const HOURS = Array.from({ length: 24 }, (_, i) => i);

/* ── Date helpers ────────────────────────────────── */
function getWeekStart(date = new Date()) {
  const d = new Date(date);
  const day = d.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diff);
  d.setUTCHours(0, 0, 0, 0);
  return d;
}
function addDays(date, n) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + n);
  return d;
}
function fmt(date) { return date.toISOString().slice(0, 10); }

/* ── Parse backend response into a Set of 'dayIdx-hour' keys ── */
function parseAvailability(data) {
  const set = new Set();
  // data.availability is { 'YYYY-MM-DD': [{startTime, endTime},...], ... }
  // data.dates is ['YYYY-MM-DD', ...] Mon → Sun
  const dates = data.dates ?? [];
  const avail = data.availability ?? {};
  dates.forEach((dateStr, dayIdx) => {
    (avail[dateStr] ?? []).forEach(slot => {
      const hour = new Date(slot.startTime).getUTCHours();
      set.add(`${dayIdx}-${hour}`);
    });
  });
  return set;
}

/* ── Parse meetings into scheduled slots ── */
function parseMeetings(meetings, weekStartISO) {
  const set = new Set();
  const wStart = new Date(weekStartISO + 'T00:00:00Z');
  meetings.forEach(m => {
    const start = new Date(m.startTime);
    const end = new Date(m.endTime);
    const diffTime = start.getTime() - wStart.getTime();
    const dayIdx = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    if (dayIdx >= 0 && dayIdx <= 6) {
      // For meetings that span multiple hours, mark all of them
      const startHour = start.getUTCHours();
      const endHour = end.getUTCHours();
      const durationHours = endHour > startHour ? endHour - startHour : 1;
      for (let i = 0; i < durationHours; i++) {
        set.add(`${dayIdx}-${startHour + i}`);
      }
    }
  });
  return set;
}

export default function AvailabilityPage() {
  const [weekOffset, setWeekOffset] = useState(0);
  const [slots, setSlots] = useState(new Set());
  const [scheduled, setScheduled] = useState(new Set());
  const [isTemplate, setIsTemplate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');
  const [tz, setTz] = useState(getStoredTZ);

  const isMouseDown = useRef(false);
  const dragMode = useRef(null); // 'add' | 'remove'

  const weekStart = getWeekStart(addDays(new Date(), weekOffset * 7));
  const weekLabel = `${fmt(weekStart)} — ${fmt(addDays(weekStart, 6))}`;
  const weekStartISO = weekStart.toISOString().slice(0, 10);

  /* ── Load weekly availability from backend ── */
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const wStartObj = new Date(weekStartISO + 'T00:00:00Z');
      const wEndObj = addDays(wStartObj, 7);

      const [availRes, meetRes] = await Promise.all([
        api.get('/availability/weekly', { params: { weekStart: weekStartISO } }),
        api.get('/meetings', { params: { from: wStartObj.toISOString(), to: wEndObj.toISOString() } })
      ]);

      setSlots(parseAvailability(availRes.data));
      setScheduled(parseMeetings(meetRes.data, weekStartISO));
      setIsTemplate(availRes.data.hasTemplate ?? false);
    } catch (e) {
      console.error('[AvailabilityPage] load error:', e);
      setStatus('Failed to load availability');
    } finally {
      setLoading(false);
    }
  }, [weekStartISO]);

  useEffect(() => { load(); }, [load]);

  /* ── Drag-to-select ── */
  const toggleSlot = (dayIdx, hour) => {
    setSlots(prev => {
      const key = `${dayIdx}-${hour}`;
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      return next;
    });
  };

  const handleMouseDown = (dayIdx, hour) => {
    isMouseDown.current = true;
    const key = `${dayIdx}-${hour}`;
    dragMode.current = slots.has(key) ? 'remove' : 'add';
    toggleSlot(dayIdx, hour);
  };
  const handleMouseEnter = (dayIdx, hour) => {
    if (!isMouseDown.current) return;
    const key = `${dayIdx}-${hour}`;
    setSlots(prev => {
      const next = new Set(prev);
      if (dragMode.current === 'add') next.add(key); else next.delete(key);
      return next;
    });
  };
  const handleMouseUp = () => { isMouseDown.current = false; };

  /* ── Save to backend ── */
  const save = async () => {
    setSaving(true); setStatus('');
    try {
      // Build the pattern from the selected Set
      const pattern = [];
      slots.forEach(key => {
        const [dayOfWeek, hour] = key.split('-').map(Number);
        pattern.push({ dayOfWeek, hour });
      });

      // When saving a template for the current week, past hours will fail validation.
      // Use next week's weekStart to avoid the "cannot set availability in the past" error —
      // the template pattern itself is week-agnostic (recurring), so any future weekStart is valid.
      const saveWeekStart = weekOffset === 0
        ? fmt(getWeekStart(addDays(new Date(), 7)))   // next week
        : weekStartISO;                                // future week — safe as-is

      await api.post('/availability/batch', {
        weekStart: saveWeekStart,
        scope: 'template',
        pattern,
      });

      setStatus('✓ Saved successfully!');
      setTimeout(() => setStatus(''), 3000);
      await load(); // Reload from DB to confirm
    } catch (e) {
      console.error('[AvailabilityPage] save error:', e);
      const msg = e.response?.data?.error ?? 'Failed to save';
      setStatus(`Error: ${msg}`);
    } finally {
      setSaving(false);
    }
  };



  /* ── Select-all / Clear helpers ── */
  const selectAll = () => {
    const next = new Set();
    for (let d = 0; d < 7; d++) {
      for (let h = 9; h <= 17; h++) next.add(`${d}-${h}`);
    }
    setSlots(next);
  };
  const clearAll = () => setSlots(new Set());

  /* ── Styles ── */
  const gridCols = `56px repeat(7, 1fr)`;

  return (
    <div style={{ ...PAGE, userSelect: 'none' }} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp}>

      {/* ── Top Bar ── */}
      <header style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 32px', height: '64px', flexShrink: 0,
        background: 'var(--bg-surface)', borderBottom: '1px solid var(--border)',
        gap: '16px', flexWrap: 'wrap',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <h2 style={{ fontWeight: 900, fontSize: '15px', letterSpacing: '-0.04em', textTransform: 'uppercase', color: 'var(--text)', whiteSpace: 'nowrap' }}>
            Weekly Availability
          </h2>

          {/* Week nav */}
          <div style={{ display: 'flex', border: '1px solid var(--border)' }}>
            <button
              onClick={() => setWeekOffset(v => v - 1)}
              disabled={weekOffset <= 0}
              style={{ padding: '6px 10px', background: 'transparent', border: 'none', borderRight: '1px solid var(--border)', cursor: weekOffset <= 0 ? 'not-allowed' : 'pointer', color: weekOffset <= 0 ? 'var(--text-faint)' : 'var(--text)', display: 'flex', alignItems: 'center' }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>chevron_left</span>
            </button>
            <span style={{ padding: '6px 14px', fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
              {weekLabel}
            </span>
            <button
              onClick={() => setWeekOffset(v => v + 1)}
              style={{ padding: '6px 10px', background: 'transparent', border: 'none', borderLeft: '1px solid var(--border)', cursor: 'pointer', color: 'var(--text)', display: 'flex', alignItems: 'center' }}
            >
              <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>chevron_right</span>
            </button>
          </div>

          {/* Quick actions */}
          <div style={{ display: 'flex', gap: '6px' }}>
            <button onClick={selectAll} style={{ padding: '5px 10px', border: '1px solid var(--border)', background: 'transparent', fontFamily: 'var(--font-mono)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', cursor: 'pointer' }}>
              9am–5pm All
            </button>
            <button onClick={clearAll} style={{ padding: '5px 10px', border: '1px solid var(--border)', background: 'transparent', fontFamily: 'var(--font-mono)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', cursor: 'pointer' }}>
              Clear All
            </button>
          </div>
        </div>

        {/* Right: TZ selector + scope toggle + save */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <TZSelector value={tz} onChange={id => setTz(id)} />
          {/* Template toggle */}
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
            <div
              onClick={() => setIsTemplate(v => !v)}
              style={{ width: '36px', height: '20px', borderRadius: '10px', position: 'relative', background: isTemplate ? 'var(--primary)' : 'var(--border)', cursor: 'pointer', transition: 'background 0.15s', flexShrink: 0 }}
            >
              <div style={{ position: 'absolute', top: '3px', left: isTemplate ? '19px' : '3px', width: '14px', height: '14px', borderRadius: '50%', background: isTemplate ? 'var(--on-primary)' : 'var(--bg-container-lowest)', transition: 'left 0.15s' }} />
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
              Save as Template
            </span>
          </label>

          <button
            onClick={save}
            disabled={saving}
            style={{ padding: '8px 20px', background: 'var(--primary)', color: 'var(--on-primary)', border: 'none', fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', cursor: saving ? 'wait' : 'pointer', opacity: saving ? 0.7 : 1 }}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </header>

      {/* ── Instruction + Status ── */}
      <div style={{ padding: '10px 32px', background: 'var(--bg-container-low)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-faint)' }}>
          Click or drag to mark available hours · <span style={{ color: 'var(--text-muted)' }}>{slots.size} slots selected</span>
          {isTemplate && <span style={{ color: 'var(--primary)', marginLeft: '12px' }}>· Template mode — applies every week</span>}
          <span style={{ marginLeft: '12px', color: 'var(--primary)' }}>· Showing {tz === 'IST' ? 'IST (UTC+5:30)' : 'UTC / GMT'} times</span>
        </p>
        {status && (
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.06em', color: status.startsWith('Error') ? '#ef4444' : '#22c55e' }}>
            {status}
          </span>
        )}
      </div>

      {/* ── Calendar Grid ── */}
      <div style={{ flex: 1, overflowY: 'auto', overflowX: 'auto', padding: '16px 32px', background: 'var(--bg-container-lowest)' }}>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '300px' }}>
            <span style={{ ...MONO_LABEL, animation: 'pulse 2s infinite' }}>Loading...</span>
          </div>
        ) : (
          <div style={{ border: '1px solid var(--border)', minWidth: '560px' }}>
            {/* Day header */}
            <div style={{ display: 'grid', gridTemplateColumns: gridCols, background: 'var(--bg-container-low)', borderBottom: '2px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '10px 4px', borderRight: '1px solid var(--border)' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', textTransform: 'uppercase', color: 'var(--text-faint)' }}>{tz}</span>
              </div>
              {DAYS.map((day, i) => {
                const date = addDays(weekStart, i);
                const hasSlot = [...slots].some(k => k.startsWith(`${i}-`));
                return (
                  <div key={day} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '8px 4px', borderRight: '1px solid var(--border)' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-faint)' }}>{day}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: 700, color: hasSlot ? 'var(--text)' : 'var(--text-muted)', marginTop: '2px' }}>
                      {date.getUTCDate()}
                    </span>
                    {hasSlot && <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: 'var(--primary)', marginTop: '3px' }} />}
                  </div>
                );
              })}
            </div>

            {/* Hour rows */}
            {HOURS.map(h => (
              <div key={h} style={{ display: 'grid', gridTemplateColumns: gridCols, borderBottom: '1px solid var(--border)' }}>
                {/* Time label */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '36px', borderRight: '1px solid var(--border)', background: 'var(--bg-container-low)', flexShrink: 0, padding: '0 4px' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-faint)', whiteSpace: 'nowrap' }}>
                    {utcHourToLabel(h, tz)}
                  </span>
                </div>
                {/* Day cells */}
                {DAYS.map((_, dayIdx) => {
                  const key = `${dayIdx}-${h}`;
                  const isScheduled = scheduled.has(key);
                  const selected = slots.has(key);

                  let bgColor = h >= 9 && h < 17 ? 'transparent' : 'var(--bg-container-low)';
                  if (isScheduled) bgColor = '#2563eb';
                  else if (selected) bgColor = 'var(--primary)';

                  return (
                    <div
                      key={dayIdx}
                      style={{
                        height: '36px',
                        cursor: isScheduled ? 'not-allowed' : 'pointer',
                        borderRight: '1px solid var(--border)',
                        background: bgColor,
                        transition: 'background 0.04s',
                        opacity: (isScheduled || selected) ? 1 : (h < 9 || h >= 21 ? 0.5 : 1),
                        position: 'relative',
                      }}
                      onMouseDown={() => !isScheduled && handleMouseDown(dayIdx, h)}
                      onMouseEnter={() => !isScheduled && handleMouseEnter(dayIdx, h)}
                      title={isScheduled ? 'Scheduled Session' : undefined}
                    >
                      {isScheduled && (
                        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span className="material-symbols-outlined" style={{ fontSize: '14px', color: '#fff' }}>event</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Footer ── */}
      <footer style={{
        height: '44px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0 32px', flexShrink: 0,
        background: 'var(--bg-surface)', borderTop: '1px solid var(--border)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          {[
            { color: 'var(--primary)', label: `Available slots (${tz})` },
            { color: '#2563eb', label: 'Scheduled Session' },
            { color: 'transparent', label: 'Not available', border: true },
          ].map(({ color, label, border }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <div style={{ width: '12px', height: '12px', background: color, border: border ? '1px solid var(--border)' : 'none', flexShrink: 0 }} />
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-faint)' }}>{label}</span>
            </div>
          ))}
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-faint)' }}>
            {slots.size} hours marked
          </span>
        </div>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'var(--text-faint)' }}>
          Times in {tz === 'IST' ? 'IST (UTC+5:30)' : 'UTC / GMT'}
        </span>
      </footer>
    </div>
  );
}
