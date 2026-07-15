/* Shared inline style constants for all pages */

export const PAGE = { flex:1, display:'flex', flexDirection:'column', overflow:'hidden' };
export const SCROLL = { flex:1, overflowY:'auto', padding:'40px' };

export const SECTION_HEAD = {
  display:'flex', justifyContent:'space-between', alignItems:'flex-end',
  borderBottom:'1px solid var(--border)', paddingBottom:'8px', marginBottom:'20px',
};
export const SECTION_TITLE = {
  fontWeight:800, fontSize:'15px', letterSpacing:'-0.03em',
  textTransform:'uppercase', color:'var(--text)',
};
export const SECTION_SUB = {
  fontFamily:'var(--font-mono)', fontSize:'10px',
  textTransform:'uppercase', color:'var(--text-faint)',
};

export const TABLE     = { width:'100%', borderCollapse:'collapse' };
export const TH        = { padding:'12px 8px', fontFamily:'var(--font-mono)', fontSize:'10px', textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--text-faint)', textAlign:'left', borderBottom:'2px solid var(--border)' };
export const TD        = { padding:'14px 8px', borderBottom:'1px solid var(--border)', color:'var(--text)', fontSize:'14px' };
export const TD_MUTED  = { padding:'14px 8px', borderBottom:'1px solid var(--border)', color:'var(--text-muted)', fontFamily:'var(--font-mono)', fontSize:'11px' };

export const MONO_LABEL = { fontFamily:'var(--font-mono)', fontSize:'10px', textTransform:'uppercase', letterSpacing:'0.08em', color:'var(--text-faint)' };

export const FIELD_WRAP  = { position:'relative', marginBottom:'20px' };
export const FIELD_LABEL = {
  position:'absolute', top:'-11px', left:'12px', padding:'0 6px',
  fontFamily:'var(--font-mono)', fontSize:'10px', textTransform:'uppercase',
  letterSpacing:'0.08em', background:'var(--bg-container-lowest)', color:'var(--primary)', zIndex:1,
};
export const FIELD_INPUT = {
  width:'100%', border:'1px solid var(--border-strong)', padding:'12px 16px',
  fontFamily:'var(--font-mono)', fontSize:'12px', background:'transparent', color:'var(--text)',
};
export const FIELD_TEXTAREA = {
  ...FIELD_INPUT, resize:'none',
};

export const BTN_PRIMARY = {
  padding:'10px 24px', fontFamily:'var(--font-mono)', fontSize:'11px',
  textTransform:'uppercase', letterSpacing:'0.1em', fontWeight:700,
  background:'var(--primary)', color:'var(--on-primary)',
  border:'none', cursor:'pointer',
};
export const BTN_OUTLINE = {
  padding:'10px 24px', fontFamily:'var(--font-mono)', fontSize:'11px',
  textTransform:'uppercase', letterSpacing:'0.1em',
  background:'transparent', color:'var(--text)',
  border:'1px solid var(--primary)', cursor:'pointer',
};

export const MODAL_BG = {
  position:'fixed', inset:0, zIndex:50,
  display:'flex', alignItems:'center', justifyContent:'center',
  background:'rgba(0,0,0,0.6)', backdropFilter:'blur(2px)',
};
export const MODAL_CARD = {
  width:'100%', maxWidth:'480px', border:'1px solid var(--primary)',
  background:'var(--bg-container-lowest)',
};
export const MODAL_HEADER = {
  display:'flex', justifyContent:'space-between', alignItems:'center',
  padding:'20px 24px', borderBottom:'1px solid var(--border)',
};
export const MODAL_TITLE = {
  fontWeight:700, fontSize:'16px', letterSpacing:'-0.03em',
  textTransform:'uppercase', color:'var(--text)',
};
export const MODAL_BODY = { padding:'24px' };
