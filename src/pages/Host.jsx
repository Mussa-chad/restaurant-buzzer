import {useEffect, useState, useCallback} from 'react'
import {supabase} from '../lib/supabase'
import {fmt, pad} from '../lib/util'
const HOLD = 300
const bucket = n => n <= 2 ? 's' : n <= 4 ? 'm' : 'l'

export default function Host() {
  const [session, setSession] = useState(undefined)
  const [staff, setStaff] = useState(null)
  useEffect(() => {
    supabase.auth.getSession().then(({data}) => setSession(data.session))
    const {data: sub} = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!session) return setStaff(null)
    supabase.from('staff').select('user_id').eq('user_id', session.user.id).maybeSingle().then(({data}) => setStaff(!!data))
  }, [session])

  if (session === undefined) return <main/>
  if (!session) return <Login/>
  if (staff === null) return <main/>
  if (!staff) return <main className="pin"><h2 className="big">Not authorised</h2><p className="hint">This account is not on the staff list. Ask the owner to add user id:<br/><code>{session.user.id}</code></p><button className="cta" onClick={() => supabase.auth.signOut()}>Sign out</button></main>
  return <Line/>
}

function Login() {
  const [email, setEmail] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState('')
  async function go(e) {
    e.preventDefault()
    const {error} = await supabase.auth.signInWithPassword({email, password: pw})
    if (error) setErr('Wrong email or password')
  }
  return <main className="pin"><form onSubmit={go}><h2 className="big">Staff sign in</h2>
    <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)}/>
    <input type="password" placeholder="Password" value={pw} onChange={e => setPw(e.target.value)} style={{marginTop: 8}}/>
    <div className="err">{err}</div><button className="cta">Sign in</button></form></main>
}

function Line() {
  const [rows, setRows] = useState([]), [q, setQ] = useState({s: 25, m: 30, l: 40})
  const [add, setAdd] = useState(null), [, setTick] = useState(0)
  const load = useCallback(async () => {
    const {data} = await supabase.from('parties').select('*').in('status', ['waiting', 'called']).order('joined_at')
    setRows(data || [])
    const {data: qq} = await supabase.rpc('get_quotes'); if (qq) setQ(qq)
  }, [])
  useEffect(() => {
    load()
    const ch = supabase.channel('parties').on('postgres_changes', {event: '*', schema: 'public', table: 'parties'}, load).subscribe()
    const i = setInterval(() => setTick(x => x + 1), 1000), j = setInterval(load, 15000)
    return () => { supabase.removeChannel(ch); clearInterval(i); clearInterval(j) }
  }, [load])

  const set = (id, patch) => supabase.from('parties').update(patch).eq('id', id).then(load)
  const nowIso = () => new Date().toISOString()
  const notify = p => set(p.id, {status: 'called', called_at: nowIso(), coming: false})
  const seat = p => set(p.id, {status: 'seated', called_at: p.called_at || nowIso(), seated_at: nowIso()})
  async function addWalkIn(e) {
    e.preventDefault()
    const size = Math.max(1, parseInt(add.size) || 2)
    await supabase.from('parties').insert({name: add.name.trim() || 'Walk-in', size, seat: 'Either', walk_in: true, quote_min: q[bucket(size)]})
    setAdd(null); load()
  }
  const waiting = rows.filter(r => r.status === 'waiting'), called = rows.filter(r => r.status === 'called')
  const mins = p => Math.floor((Date.now() - new Date(p.joined_at)) / 60000)

  return <main className="host">
    <div className="top"><h1 className="big">The line</h1>
      <div className="stat big">{waiting.length}<small>Waiting</small></div><div className="stat big">{called.length}<small>Called</small></div>
      <div className="quote">Quote new parties <span>1–2: {q.s} min</span><span>3–4: {q.m} min</span><span>5+: {q.l} min</span></div>
      <button className="add" onClick={() => setAdd(add ? null : {name: '', size: 2})}>Add walk-in</button>
      <button className="link" onClick={() => supabase.auth.signOut()}>Sign out</button></div>
    {add && <form className="panel" onSubmit={addWalkIn}>
      <input placeholder="Name" value={add.name} onChange={e => setAdd({...add, name: e.target.value})}/>
      <input placeholder="Size" type="number" min="1" value={add.size} onChange={e => setAdd({...add, size: e.target.value})} style={{maxWidth: 90}}/>
      <button className="add">Add to line</button></form>}
    {called.length > 0 && <div className="sec">Called, waiting to be seated</div>}
    {called.map(p => { const left = Math.max(0, HOLD - Math.floor((Date.now() - new Date(p.called_at)) / 1000))
      return <div className="row called" key={p.id}><div className="no">{pad(p.ticket_no)}</div>
        <div className="who"><b>{p.name}</b><span>{p.seat}{p.coming ? ' · on their way' : ''}</span></div>
        <div className="num"><b>{fmt(left)}</b><span>to claim</span></div><div className="num"><b>{p.size}</b><span>guests</span></div>
        <button className="g" onClick={() => seat(p)}>Seated</button><button onClick={() => set(p.id, {status: 'noshow'})}>No-show</button></div> })}
    <div className="sec">Waiting, in order</div>
    {!waiting.length && <div className="empty">Nobody in line.</div>}
    {waiting.map(p => <div className={'row ' + (mins(p) >= p.quote_min ? 'warn' : '')} key={p.id}><div className="no">{pad(p.ticket_no)}</div>
      <div className="who"><b>{p.name}</b><span>{p.seat}{p.walk_in ? ' · walk-in' : ' · joined by phone'}{p.phone ? ' · ' + p.phone : ''}</span></div>
      <div className="num"><b>{p.size}</b><span>guests</span></div><div className="num"><b>{mins(p)}</b><span>min waiting</span></div>
      <button className="p" onClick={() => notify(p)}>Notify</button><button className="g" onClick={() => seat(p)}>Seated</button></div>)}
  </main>
}
