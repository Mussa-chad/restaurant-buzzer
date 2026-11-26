import {useEffect, useRef, useState, useCallback} from 'react'
import {supabase} from '../lib/supabase'
import {ord, fmt, pad, buzz} from '../lib/util'
const KEY = 'oe_ticket', HOLD = 300

export default function Guest() {
  const [me, setMe] = useState(() => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } })
  const [t, setT] = useState(null)
  const [form, setForm] = useState({name: '', size: 2, seat: 'Either', phone: ''})
  const [err, setErr] = useState('')
  const [, setTick] = useState(0)
  const prev = useRef(null), skew = useRef(0)

  const load = useCallback(async () => {
    if (!me) return
    const {data, error} = await supabase.rpc('get_my_ticket', {p_id: me.id, p_token: me.token})
    if (error) return
    if (!data) { localStorage.removeItem(KEY); setMe(null); setT(null); return }
    skew.current = new Date(data.server_now).getTime() - Date.now()
    if (prev.current && prev.current !== 'called' && data.status === 'called') buzz()
    prev.current = data.status
    setT(data)
  }, [me])

  useEffect(() => { load(); const i = setInterval(load, 5000); return () => clearInterval(i) }, [load])
  useEffect(() => { const i = setInterval(() => setTick(x => x + 1), 1000); return () => clearInterval(i) }, [])

  async function join(e) {
    e.preventDefault()
    if (!form.name.trim()) return setErr('Please enter your name')
    const {data, error} = await supabase.rpc('join_line', {p_name: form.name, p_size: form.size, p_seat: form.seat, p_phone: form.phone || null})
    if (error) return setErr('Could not join the line. Please try again.')
    const m = {id: data.id, token: data.token}
    localStorage.setItem(KEY, JSON.stringify(m)); prev.current = 'waiting'; setErr(''); setT(null); setMe(m)
  }
  const act = async fn => { await supabase.rpc(fn, {p_id: me.id, p_token: me.token}); load() }
  const reset = () => { localStorage.removeItem(KEY); setMe(null); setT(null) }

  if (me && !t) return <main><p className="hint">Loading your ticket…</p></main>

  if (!me || t.status === 'left' || t.status === 'noshow') return (
    <main><form className="ticket" onSubmit={join}>
      {t?.status === 'noshow' && <p className="hint">Your table was released. You can rejoin the line.</p>}
      <h2 className="big">Get in line for a table</h2>
      <label>Your name</label>
      <input value={form.name} maxLength={40} onChange={e => setForm({...form, name: e.target.value})} autoComplete="given-name"/>
      <label>How many of you?</label>
      <div className="opts">{[1,2,3,4,5,6,7,8].map(n => <button type="button" key={n} className={form.size === n ? 'on' : ''} onClick={() => setForm({...form, size: n})}>{n === 8 ? '8+' : n}</button>)}</div>
      <label>Where do you want to sit?</label>
      <div className="opts">{['Inside','Patio','Either'].map(s => <button type="button" key={s} className={form.seat === s ? 'on' : ''} onClick={() => setForm({...form, seat: s})}>{s}</button>)}</div>
      <label>Phone number (optional)</label>
      <input type="tel" value={form.phone} maxLength={20} onChange={e => setForm({...form, phone: e.target.value})}/>
      <div className="err">{err}</div>
      <button className="cta">Join the line</button>
    </form></main>)

  if (t.status === 'seated') return <main><div className="ticket"><h2 className="big">Enjoy your meal!</h2><p>Thanks for waiting, {t.name}.</p><button className="cta" onClick={reset}>Done</button></div></main>

  const who = `${t.name}, party of ${t.size}`
  if (t.status === 'called') {
    const left = Math.max(0, HOLD - Math.floor((Date.now() + skew.current - new Date(t.called_at).getTime()) / 1000))
    return <main><div className="ticket go">
      <h2 className="big" style={{fontSize: 44, lineHeight: 1}}>Your table is ready.</h2>
      <p>Come to the host stand.<br/><span className="hint">{who}, ticket {pad(t.ticket_no)}</span></p>
      <div className="cd big">{fmt(left)}</div><div className="hint">{left ? 'left to claim it' : 'hold expired – see the host'}</div>
      <button className="cta" disabled={t.coming} onClick={() => act('on_my_way')}>{t.coming ? 'Great, see you soon!' : "I'm on my way"}</button>
    </div></main>
  }

  const mins = Math.floor((Date.now() + skew.current - new Date(t.joined_at).getTime()) / 60000)
  let est = Math.max(5, Math.round((t.quote_min - mins) / 5) * 5)
  if (t.position === 1) est = Math.min(est, 10)
  return <main><div className="ticket">
    <div className="big" style={{fontSize: 22}}>Over Easy · No. {pad(t.ticket_no)}</div>
    <h2 className="big" style={{marginTop: 18}}>You're</h2>
    <div className="n big">{t.position === 1 ? 'next' : <>{t.position}<sup>{ord(t.position)}</sup></>}</div>
    <div className="big" style={{fontSize: 24}}>{t.position === 1 ? 'up for a table' : 'in line'}</div>
    <p><span className="pill">About {est} minutes</span></p>
    <p className="hint">{who}, {t.seat.toLowerCase()} table</p>
    <div className="perf"/>
    <div className="hint">We'll buzz this phone when your table is ready. Keep this page open. Your place updates live.</div>
    <button className="link" onClick={() => act('leave_line')}>Leave the line</button>
  </div></main>
}
