'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type Participant = { id: number; name: string; created_at: string };
type Winner = { id: number; participant_name: string; created_at: string; selection_method?: string };

export default function Home() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [winners, setWinners] = useState<Winner[]>([]);
  const [limit, setLimit] = useState(100);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const latestWinnerId = useRef<number | null>(null);
  const remaining = Math.max(0, limit - participants.length);
  const odds = participants.length ? 100 / participants.length : 0;
  const turns = Math.min(10, Math.max(3, participants.length));
  const wheelStyle = useMemo(() => {
    const colors = ['#8b5cf6','#4338ca','#a78bfa','#6d28d9','#818cf8','#5b21b6','#c4b5fd','#4f46e5'];
    const count = Math.max(1, participants.length);
    const stops = Array.from({length:count},(_,i)=>`${colors[i%colors.length]} ${(i/count)*100}% ${((i+1)/count)*100}%`).join(',');
    return { background: `conic-gradient(${stops})`, transform: `rotate(${rotation}deg)`, transition: spinning ? `transform ${Math.max(2.4, turns*0.65)}s cubic-bezier(.12,.72,.12,1)` : 'none' };
  }, [participants.length, rotation, spinning, turns]);

  async function refresh() {
    if (!supabase) { setNotice('Supabase bağlantısı qurulmayıb.'); setLoading(false); return; }
    const [p, s, w] = await Promise.all([
      supabase.from('participants').select('*').order('created_at', { ascending: true }),
      supabase.from('wheel_settings').select('participant_limit').eq('id', true).maybeSingle(),
      supabase.from('winners').select('*').order('created_at', { ascending: false }).limit(8),
    ]);
    if (p.error) setNotice(p.error.message); else setParticipants(p.data ?? []);
    if (s.data?.participant_limit) setLimit(s.data.participant_limit);
    if (!w.error) {
      const list = (w.data ?? []) as Winner[];
      if (latestWinnerId.current !== null && list[0] && list[0].id !== latestWinnerId.current) {
        const count = p.data?.length ?? participants.length;
        const spinTurns = Math.min(10, Math.max(3, count));
        setSpinning(true);
        setRotation(v => v + spinTurns * 360 + Math.floor(Math.random() * 360));
        window.setTimeout(() => setSpinning(false), Math.max(2400, spinTurns * 650));
      }
      if (list[0]) latestWinnerId.current = list[0].id;
      setWinners(list);
    }
    setLoading(false);
  }

  useEffect(() => {
    refresh();
    if (!supabase) return;
    const client = supabase;
    const channel = client.channel('public-wheel-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'participants' }, () => { refresh(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wheel_settings' }, () => { refresh(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'winners' }, () => { refresh(); })
      .subscribe();
    return () => { void client.removeChannel(channel); };
  }, []);

  return <main className="shell"><div className="container">
    <header className="topbar"><div className="brand">ŞANS <span>ÇARXI</span></div><div className="pill">● Canlı iştirakçı siyahısı</div></header>
    <section className="hero"><div className="eyebrow">Həyəcan burada başlayır</div><h1>Şansını <span style={{color:'#a78bfa'}}>sına!</span></h1><p className="sub">İştirakçı sayını, adları və hər kəsin qazanma ehtimalını canlı izlə.</p></section>
    <div className="layout">
      <section className="panel"><div className="wheel-wrap"><div className="pointer"/><div className="wheel" style={wheelStyle}>{participants.map((p,i)=><span key={p.id} style={{position:'absolute',left:'50%',top:'50%',width:'54%',marginLeft:'-27%',textAlign:'center',fontSize:Math.max(8,Math.min(13,180/Math.max(participants.length,1))),lineHeight:1.15,fontWeight:800,color:'white',textShadow:'0 1px 4px #000',transform:`rotate(${(i+.5)*360/Math.max(participants.length,1)}deg) translateY(-${Math.min(125,Math.max(75,26*window.innerWidth/100))}px) rotate(-${(i+.5)*360/Math.max(participants.length,1)}deg)`,transformOrigin:'center'}}>{p.name.length>18?p.name.slice(0,16)+'…':p.name}</span>)}<div className="wheel-label">ŞANS</div></div></div>
        <div className="winner" style={{marginTop:8}}><div className="muted">HƏR İŞTİRAKÇININ QAZANMA ŞANSI</div><strong>{participants.length ? `${odds.toFixed(2)}%` : '—'}</strong><div className="muted">100% ÷ {participants.length || 0} iştirakçı</div></div>
        <div className="notice" style={{marginTop:12}}>{notice || 'Çarxı yalnız admin fırlada bilər. Nəticə seçiləndə çarx canlı fırlanacaq.'}</div>
      </section>
      <aside className="panel"><div className="stats"><div className="stat"><div className="muted">İŞTİRAKÇILAR</div><strong>{participants.length}</strong></div><div className="stat"><div className="muted">BOŞ YERLƏR</div><strong>{remaining}</strong></div></div>
        <div className="section-title">İştirakçılar <span className="muted">Limit: {limit}</span></div>
        <div className="people">{loading ? <div className="empty">Yüklənir...</div> : participants.length ? participants.map((p,i)=><div className="person" key={p.id}><span><span className="muted">{String(i+1).padStart(2,'0')}.</span> {p.name}</span><strong style={{color:'#c4b5fd',fontSize:13}}>{odds.toFixed(2)}%</strong></div>) : <div className="empty">Hələ iştirakçı əlavə edilməyib.</div>}</div>
        <div className="section-title" style={{marginTop:24}}>Son qaliblər</div>
        <div className="people">{winners.length ? winners.map(w=><div className="person" key={w.id}><span>🏆 {w.participant_name}{w.selection_method === 'admin-selected' ? ' · Admin seçimi' : ''}</span><span className="muted">{new Date(w.created_at).toLocaleDateString('az-AZ')}</span></div>) : <div className="empty">Qalib tarixçəsi boşdur.</div>}</div>
      </aside>
    </div>
    <footer style={{display:'flex',justifyContent:'space-between',marginTop:24}}><span className="muted">Şans Çarxı · Əyləncə məqsədlidir</span><Link className="admin-link" href="/admin">Admin girişi</Link></footer>
  </div></main>;
}
