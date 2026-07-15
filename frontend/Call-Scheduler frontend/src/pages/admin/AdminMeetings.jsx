import { useEffect, useState } from 'react';
import api from '../../lib/api';
import TopBar from '../../components/TopBar';
import CallTypeBadge from '../../components/CallTypeBadge';
import OverlapCalendar from '../../components/OverlapCalendar';
import TZSelector from '../../components/TZSelector';
import { getStoredTZ, formatInTZ, utcHourToLabel } from '../../lib/timezone';
import { PAGE, TABLE, TH, TD, TD_MUTED, MONO_LABEL, FIELD_WRAP, FIELD_LABEL, FIELD_INPUT, BTN_PRIMARY, BTN_OUTLINE, MODAL_BG, MODAL_CARD, MODAL_HEADER, MODAL_TITLE, MODAL_BODY } from '../../lib/styles';

const CALL_TYPES = ['RESUME_REVAMP', 'JOB_MARKET_GUIDANCE', 'MOCK_INTERVIEW'];

export default function AdminMeetings() {
  const [meetings, setMeetings] = useState([]);
  const [users,    setUsers]    = useState([]);
  const [mentors,  setMentors]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [modal,    setModal]    = useState(false);
  const [saving,   setSaving]   = useState(false);
  const [error,    setError]    = useState('');
  const [tz,       setTz]       = useState(getStoredTZ);

  // Booking flow state (3 steps)
  const [step,       setStep]       = useState(1);
  const [userId,     setUserId]     = useState('');
  const [mentorId,   setMentorId]   = useState('');
  const [slotData,   setSlotData]   = useState(null); // { date, startTime, endTime, startHour }
  const [form,       setForm]       = useState({ title: '', callType: '', notes: '' });

  const load = () =>
    Promise.all([
      api.get('/admin/meetings'),
      api.get('/admin/users'),
      api.get('/admin/mentors'),
    ]).then(([m, u, men]) => {
      setMeetings(m.data);
      setUsers(u.data);
      setMentors(men.data);
    }).finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const openModal = () => {
    setModal(true);
    setStep(1);
    setUserId(users[0]?.id ?? '');
    setMentorId(mentors[0]?.id ?? '');
    setSlotData(null);
    setForm({ title: '', callType: '', notes: '' });
    setError('');
  };

  const handleSlotSelect = (slot) => {
    setSlotData(slot);
  };

  const goToStep3 = () => {
    if (!slotData) { setError('Please select a time slot from the calendar.'); return; }
    setError('');
    setStep(3);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!slotData) { setError('No slot selected.'); return; }
    setSaving(true); setError('');
    try {
      const mentorEmail = mentors.find(m => m.id === mentorId)?.email;
      await api.post('/admin/meetings', {
        title:             form.title,
        userId:            userId   || undefined,
        callType:          form.callType || undefined,
        startTime:         new Date(slotData.startTime + ':00Z').toISOString(),
        endTime:           new Date(slotData.endTime   + ':00Z').toISOString(),
        participantEmails: mentorEmail ? [mentorEmail] : [],
        notes:             form.notes,
      });
      setModal(false);
      load();
    } catch (e) {
      setError(e.response?.data?.error ?? 'Failed to schedule');
    } finally {
      setSaving(false);
    }
  };

  const deleteMeeting = async (id) => {
    if (!confirm('Delete this session?')) return;
    await api.delete(`/meetings/${id}`);
    setMeetings(prev => prev.filter(m => m.id !== id));
  };

  const selectedUser   = users.find(u => u.id === userId);
  const selectedMentor = mentors.find(m => m.id === mentorId);

  return (
    <div style={PAGE}>
      <TopBar title="ALL SESSIONS">
        <TZSelector value={tz} onChange={id => setTz(id)} />
        <button onClick={openModal} style={{ ...BTN_PRIMARY, display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span className="material-symbols-outlined" style={{ fontSize: '16px' }}>add</span>
          New Session
        </button>
      </TopBar>

      <div style={{ flex: 1, overflowY: 'auto', padding: '40px' }}>
        {loading ? (
          <p style={{ ...MONO_LABEL, animation: 'pulse 2s infinite' }}>Loading...</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={TABLE}>
              <thead>
                <tr>{['Title', 'User', 'Mentor', 'Type', 'Start', 'Actions'].map(h => <th key={h} style={TH}>{h}</th>)}</tr>
              </thead>
              <tbody>
                {meetings.length === 0 && (
                  <tr><td colSpan={6} style={{ padding: '40px', textAlign: 'center', ...MONO_LABEL }}>No sessions yet</td></tr>
                )}
                {meetings.map(m => (
                  <tr key={m.id}>
                    <td style={{ ...TD, fontWeight: 600, maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.title}</td>
                    <td style={TD_MUTED}>{m.user?.name ?? '—'}</td>
                    <td style={{ ...TD_MUTED, maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {m.participants?.map(p => p.email).join(', ') || '—'}
                    </td>
                    <td style={{ ...TD, padding: '14px 8px' }}>{m.callType ? <CallTypeBadge type={m.callType} /> : '—'}</td>
                    <td style={TD_MUTED}>{formatInTZ(m.startTime, tz)}</td>
                    <td style={{ padding: '14px 8px', borderBottom: '1px solid var(--border)' }}>
                      <button onClick={() => deleteMeeting(m.id)} style={{ ...BTN_OUTLINE, borderColor: '#ef4444', color: '#ef4444', padding: '6px 12px' }}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Booking Modal ──────────────────────────────────────── */}
      {modal && (
        <div style={{ ...MODAL_BG }} onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div style={{
            width: '100%',
            maxWidth: step === 2 ? '860px' : '520px',
            maxHeight: '90vh', overflowY: 'auto',
            border: '1px solid var(--primary)',
            background: 'var(--bg-container-lowest)',
            transition: 'max-width 0.2s',
          }}>
            {/* Modal header */}
            <div style={MODAL_HEADER}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
                {/* Step indicators */}
                {['1. Select Pair', '2. Pick Time', '3. Confirm'].map((label, i) => (
                  <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '8px', opacity: step === i + 1 ? 1 : 0.35 }}>
                    <div style={{ width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: step === i + 1 ? 'var(--primary)' : 'transparent', border: '1px solid var(--primary)', fontFamily: 'var(--font-mono)', fontSize: '10px', color: step === i + 1 ? 'var(--on-primary)' : 'var(--text)', flexShrink: 0 }}>
                      {step > i + 1 ? '✓' : i + 1}
                    </div>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text)' }}>{label}</span>
                  </div>
                ))}
              </div>
              <button onClick={() => setModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}>
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* ── Step 1: Select User + Mentor ── */}
            {step === 1 && (
              <div style={MODAL_BODY}>
                <div style={{ marginBottom: '24px', padding: '16px', border: '1px dashed var(--border)', background: 'var(--bg-container-low)' }}>
                  <p style={{ ...MONO_LABEL, marginBottom: '8px' }}>How it works</p>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                    Select a user and mentor pair, then view their joint availability calendar. 
                    Click on a time slot where <strong style={{ color: 'var(--text)' }}>both are free</strong> to schedule the session.
                  </p>
                </div>
                <div style={{ ...FIELD_WRAP, marginTop: '8px' }}>
                  <label style={FIELD_LABEL}>User</label>
                  <select value={userId} onChange={e => setUserId(e.target.value)} style={{ ...FIELD_INPUT, appearance: 'none', background: 'var(--bg-container-low)' }}>
                    {users.map(u => <option key={u.id} value={u.id}>{u.name} — {u.email}</option>)}
                  </select>
                </div>
                <div style={FIELD_WRAP}>
                  <label style={FIELD_LABEL}>Mentor</label>
                  <select value={mentorId} onChange={e => setMentorId(e.target.value)} style={{ ...FIELD_INPUT, appearance: 'none', background: 'var(--bg-container-low)' }}>
                    {mentors.map(m => <option key={m.id} value={m.id}>{m.name} — {m.email}</option>)}
                  </select>
                </div>
                {error && <p style={{ ...MONO_LABEL, color: '#ef4444', marginBottom: '12px' }}>{error}</p>}
                <div style={{ display: 'flex', gap: '12px' }}>
                  <button type="button" onClick={() => setModal(false)} style={{ ...BTN_OUTLINE, flex: 1, padding: '12px' }}>Cancel</button>
                  <button
                    type="button"
                    disabled={!userId || !mentorId}
                    onClick={() => { setError(''); setStep(2); }}
                    style={{ ...BTN_PRIMARY, flex: 1, padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', opacity: (!userId || !mentorId) ? 0.5 : 1 }}
                  >
                    View Availability
                    <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>arrow_forward</span>
                  </button>
                </div>
              </div>
            )}

            {/* ── Step 2: Overlap Calendar ── */}
            {step === 2 && (
              <div style={{ padding: '24px' }}>
                {/* Pair summary */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px', padding: '12px 16px', background: 'var(--bg-container-low)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                    <span style={{ ...MONO_LABEL, marginBottom: '4px' }}>Scheduling Pair</span>
                    <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text)' }}>
                      {selectedUser?.name ?? '—'}
                      <span style={{ color: 'var(--text-faint)', fontWeight: 400, margin: '0 8px' }}>↔</span>
                      {selectedMentor?.name ?? '—'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => { setStep(1); setSlotData(null); }}
                    style={{ marginLeft: 'auto', ...BTN_OUTLINE, padding: '6px 12px', fontSize: '10px' }}
                  >
                    Change Pair
                  </button>
                </div>

                <OverlapCalendar
                  userId={userId}
                  mentorId={mentorId}
                  onSlotSelect={handleSlotSelect}
                />

                {error && <p style={{ ...MONO_LABEL, color: '#ef4444', marginTop: '12px' }}>{error}</p>}

                <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
                  <button type="button" onClick={() => { setStep(1); setSlotData(null); }} style={{ ...BTN_OUTLINE, flex: 1, padding: '12px' }}>Back</button>
                  <button
                    type="button"
                    onClick={goToStep3}
                    disabled={!slotData}
                    style={{ ...BTN_PRIMARY, flex: 2, padding: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', opacity: !slotData ? 0.5 : 1 }}
                  >
                    {slotData ? 'Continue to Confirm' : 'Select a Time Slot Above'}
                    <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>arrow_forward</span>
                  </button>
                </div>
              </div>
            )}

            {/* ── Step 3: Confirm Details ── */}
            {step === 3 && (
              <div style={MODAL_BODY}>
                {/* Slot summary */}
                <div style={{ padding: '16px', background: 'var(--primary)', color: 'var(--on-primary)', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className="material-symbols-outlined">event_available</span>
                  <div>
                    <p style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', letterSpacing: '0.08em', textTransform: 'uppercase', opacity: 0.7 }}>Confirmed Time Slot</p>
                    <p style={{ fontWeight: 700, fontSize: '15px', letterSpacing: '-0.02em', marginTop: '2px' }}>
                      {slotData?.date} &middot; {slotData?.localLabel ?? `${String(slotData?.startHour).padStart(2,'0')}:00 – ${String(slotData?.startHour + 1).padStart(2,'0')}:00 UTC`}
                    </p>
                    {tz !== 'UTC' && slotData?.localLabel && (
                      <p style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', opacity: 0.65, marginTop: '2px' }}>
                        UTC: {String(slotData?.startHour).padStart(2,'0')}:00 – {String(slotData?.startHour + 1).padStart(2,'0')}:00
                      </p>
                    )}
                    <p style={{ fontSize: '12px', opacity: 0.8, marginTop: '4px' }}>
                      {selectedUser?.name} ↔ {selectedMentor?.name}
                    </p>
                  </div>
                </div>

                <form onSubmit={submit}>
                  <div style={{ ...FIELD_WRAP, marginTop: '8px' }}>
                    <label style={FIELD_LABEL}>Session Title *</label>
                    <input required value={form.title} onChange={e => setForm(v => ({ ...v, title: e.target.value }))}
                      style={FIELD_INPUT} placeholder="e.g. Mock Interview — Backend Round" />
                  </div>
                  <div style={FIELD_WRAP}>
                    <label style={FIELD_LABEL}>Call Type</label>
                    <select value={form.callType} onChange={e => setForm(v => ({ ...v, callType: e.target.value }))}
                      style={{ ...FIELD_INPUT, appearance: 'none', background: 'var(--bg-container-low)' }}>
                      <option value="">— None —</option>
                      {CALL_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                    </select>
                  </div>
                  <div style={FIELD_WRAP}>
                    <label style={FIELD_LABEL}>Admin Notes</label>
                    <textarea rows={2} value={form.notes} onChange={e => setForm(v => ({ ...v, notes: e.target.value }))}
                      style={{ ...FIELD_INPUT, resize: 'none' }} placeholder="Optional context or notes..." />
                  </div>

                  {error && <p style={{ ...MONO_LABEL, color: '#ef4444', marginBottom: '12px' }}>{error}</p>}

                  <div style={{ display: 'flex', gap: '12px' }}>
                    <button type="button" onClick={() => { setStep(2); setError(''); }} style={{ ...BTN_OUTLINE, flex: 1, padding: '12px' }}>Back to Calendar</button>
                    <button type="submit" disabled={saving} style={{ ...BTN_PRIMARY, flex: 2, padding: '12px', opacity: saving ? 0.7 : 1 }}>
                      {saving ? 'Scheduling...' : 'Confirm & Schedule'}
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
