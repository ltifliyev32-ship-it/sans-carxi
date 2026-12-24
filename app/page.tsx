'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';

type Participant = { id: number; name: string; created_at: string };
type Winner = { id: number; participant_name: string; created_at: string };

export default function Home() {
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [winners, setWinners] = useState<Winner[]>([]);
  const [limit, setLimit] = useState(100);
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [notice, setNotice] = useState('');
  const [latestWinner, setLatestWinner] = useState('');
  const [rotation, setRotation] = useState(0);
  const remaining = Math.max(0, limit - participants.length);
  const wheelStyle = useMemo(() => ({ transform: `rotate(${rotation}deg)`, transition: spinning ? 'transform 4.8s cubic-bezier(.12,.72,.12,1)' : 'none' }), [rotation, spinning]);

  async function refresh() {
    if (!supabase) { setNotice('Supabase parametrləri Vercel-də əlavə edilməyib.'); setLoading(false); return; }
    const [p, s, w] = await Promise.all([
      supabase.from('participants').select('*').order('created_at', { ascending: true }),
      supabase.from('wheel_settings').select('participant_limit').eq('id', true).maybeSingle(),
      supabase.from('winners').select('*').order('created_at', { ascending: false }).limit(8),
    ]);
    if (p.error) setNotice(p.error.message); else setParticipants(p.data ?? []);
    if (s.data?.participant_limit) setLimit(s.data.participant_limit);
    if (!w.error) setWinners(w.data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    refresh();
    if (!supabase) return;
    const channel = supabase.channel('public-wheel-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'participants' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'wheel_settings' }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'winners' }, refresh)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  async function spin() {
    if (!supabase || spinning || participants.length === 0) return;
    setSpinning(true); setNotice('');
    const { data, error } = await supabase.rpc('spin_wheel');
    if (error) { setNotice(error.message); setSpinning(false); return; }
    const winner = typeof data === 'string' ? data : String(data ?? '');
    setRotation((r) => r + 1800 + Math.floor(Math.random() * 360));
    window.setTimeout(async () => { setLatestWinner(winner); await refresh(); setSpinning(false); }, 4900);
  }

  return <main className="shell"><div className="container">
    <header className="topbar"><div className="brand">ŞANS <span>ÇARXI</span></div><div className="pill">● Canlı iştirakçı siyahısı</div></header>
    <section className="hero"><div className="eyebrow">Həyəcan burada başlayır</div><h1>Şansını <span style={{color:'#a78bfa'}}>sına!</span></h1><p className="sub">İştirakçıları izlə və qalibin kim olacağını gör.</p></section>
    <div className="layout">
      <section className="panel"><div className="wheel-wrap"><div className="pointer"/><div className="wheel" style={wheelStyle}><div className="wheel-label">ŞANS</div></div></div>
        <button className="spin" disabled>YALNIZ ADMİN FIRLADA BİLƏR</button>
        {latestWinner && <div className="winner" style={{marginTop:16}}><div className="muted">SON SEÇİLƏN QALİB</div><strong>🏆 {latestWinner}</strong></div>}
        <p className="notice" style={{marginTop:12}}>{notice}</p>
      </section>
      <aside className="panel"><div className="stats"><div className="stat"><div className="muted">İŞTİRAKÇILAR</div><strong>{participants.length}</strong></div><div className="stat"><div className="muted">BOŞ YERLƏR</div><strong>{remaining}</strong></div></div>
        <div className="section-title">İştirakçılar <span className="muted">Limit: {limit}</span></div>
        <div className="people">{loading ? <div className="empty">Yüklənir...</div> : participants.length ? participants.map((p,i)=><div className="person" key={p.id}><span><span className="muted">{String(i+1).padStart(2,'0')}.</span> {p.name}</span></div>) : <div className="empty">Hələ iştirakçı əlavə edilməyib.</div>}</div>
        <div className="section-title" style={{marginTop:24}}>Son qaliblər</div>
        <div className="people">{winners.length ? winners.map((w)=><div className="person" key={w.id}><span>🏆 {w.participant_name}</span><span className="muted">{new Date(w.created_at).toLocaleDateString('az-AZ')}</span></div>) : <div className="empty">Qalib tarixçəsi boşdur.</div>}</div>
      </aside>
    </div>
    <footer style={{display:'flex',justifyContent:'space-between',marginTop:24}}><span className="muted">Şans Çarxı · Əyləncə məqsədlidir</span><Link className="admin-link" href="/admin">Admin girişi</Link></footer>
  </div></main>;
}
