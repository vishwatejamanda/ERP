'use client';
import {useState} from 'react';
import type {Portal} from './types';

function shift(day:string, offset:number) {
  const date=new Date(day+'T12:00:00Z');
  date.setUTCDate(date.getUTCDate()+offset);
  return date.toISOString().slice(0,10);
}
function format(day:string, options:Intl.DateTimeFormatOptions) {
  return new Date(day+'T12:00:00Z').toLocaleDateString('en-IN',{...options,timeZone:'UTC'});
}
export default function Planner({data, navigate}:{data:Portal;navigate:(page:string)=>void}) {
  const [offset,setOffset]=useState(0);
  const [filter,setFilter]=useState('All requests');
  const monday=shift(data.today,-(new Date(data.today+'T12:00:00Z').getUTCDay()+6)%7+offset);
  const dates=Array.from({length:14},(_,i)=>shift(monday,i));
  const records=[...data.own,...data.team].filter(r=>r.kind==='Leave');
  const entries=[...new Map([...data.away.map(r=>({...r,title:'Away',status:'Approved'})),...records].map(r=>[r.id,r])).values()]
    .filter(r=>['Approved','Pending'].includes(r.status)&&r.start<=dates[13]&&r.end>=monday&&(filter==='All requests'||r.status===filter));
  const people=data.directory.filter(p=>p.id===data.me.id||entries.some(r=>r.owner===p.id)||p.manager===data.me.id||p.manager===data.me.manager)
    .sort((a,b)=>Number(b.id===data.me.id)-Number(a.id===data.me.id)||Number(entries.some(r=>r.owner===b.id))-Number(entries.some(r=>r.owner===a.id)));
  const upcoming=data.own.filter(r=>r.kind==='Calendar'&&(r.end||r.start)>=data.today).sort((a,b)=>a.start.localeCompare(b.start)).slice(0,3);
  const courses=data.own.filter(r=>r.kind==='Learning');
  return <><section className="planner card"><div className="planner-tools"><div><small>Team calendar</small><h2>Absence planner</h2></div>
  <div className="planner-actions"><button aria-label="Previous week" onClick={()=>setOffset(offset-7)}>‹</button><button onClick={()=>setOffset(0)}>Today</button><button aria-label="Next week" onClick={()=>setOffset(offset+7)}>›</button><select aria-label="Filter absence status" value={filter} onChange={e=>setFilter(e.target.value)}>{['All requests','Approved','Pending'].map(s=><option key={s}>{s}</option>)}</select></div></div>
  <p aria-live="polite">{format(monday,{day:'numeric',month:'short'})} – {format(dates[13],{day:'numeric',month:'short',year:'numeric'})}</p>
  <div className="planner-scroll" tabIndex={0} role="region" aria-label="Employee absence timeline"><div className="plan-grid" key={monday+filter}>
  <b className="plan-name">Employee</b>{dates.map(d=><div className={'plan-day '+(d===data.today?'is-today':'')} key={d}><small>{format(d,{weekday:'short'})}</small>{Number(d.slice(-2))}</div>)}
  {people.map((p,i)=><div className="plan-row" key={p.id} style={{gridRow:i+2}}><div className="plan-name"><span className="initial">{p.name.split(' ').map(x=>x[0]).slice(0,2).join('')}</span><span>{p.name}<small>{p.title}</small></span></div>
  {dates.map((d,j)=><div key={d} className={'plan-cell '+(j%7>=5?'weekend ':'')+(d===data.today?'today-cell':'')} style={{gridColumn:j+2,gridRow:1}}/>)}
  {entries.filter(r=>r.owner===p.id).map(r=>{const first=dates.findIndex(d=>d>=r.start);const last=dates.filter(d=>d<=r.end).length;
  return <div key={r.id} title={r.title+' · '+r.status+' · '+r.start+' – '+r.end} className={'absence '+(r.status==='Pending'?'pending':r.title==='Earned'?'earned':'approved')} style={{gridRow:1,gridColumn:(first+2)+' / '+(last+2)}}><strong>{r.title}</strong><small>{r.status}</small></div>})}</div>)}
  </div></div>{!entries.length&&<p>No matching absences in this period.</p>}</section>
  <div className="desk-panels"><section className="card"><h2>Coming up</h2>{upcoming.map(r=><article key={r.id}><small>{format(r.start,{day:'numeric',month:'short'})}</small><strong>{r.title}</strong></article>)}{!upcoming.length&&<p>No upcoming events.</p>}<button onClick={()=>navigate('Calendar')}>Open calendar →</button></section><section className="card"><h2>My learning</h2>{courses.map(r=><article key={r.id}><strong>{r.title}</strong><small>{r.status}</small><progress max={100} value={JSON.parse(r.body).progress||0}/></article>)}<button onClick={()=>navigate('Learning')}>View courses →</button></section></div></>;
}
