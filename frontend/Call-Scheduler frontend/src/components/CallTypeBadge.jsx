const LABELS = {
  RESUME_REVAMP:       'Resume Revamp',
  JOB_MARKET_GUIDANCE: 'Job Market',
  MOCK_INTERVIEW:      'Mock Interview',
};

export default function CallTypeBadge({ type }) {
  const label = LABELS[type] ?? type ?? '—';
  return (
    <span style={{
      fontFamily: 'var(--font-mono)',
      fontSize: '9px',
      textTransform: 'uppercase',
      letterSpacing: '0.1em',
      padding: '3px 8px',
      border: '1px solid var(--primary)',
      color: 'var(--text)',
      whiteSpace: 'nowrap',
      display: 'inline-block',
    }}>
      {label}
    </span>
  );
}
