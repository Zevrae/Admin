'use client';
import React, { useEffect, useState } from 'react';
import api from './api/api';

type Id = { id?:string; _id?:string };
type Row = Id & { at:string; kind:string; account?:Id & {name?:string}; session?:string; section?:string; method?:string; source?:string; product?:string };
type Report = {rows:Row[]; totals:(Id & {count:number})[]; before?:string};
const kinds=['Visit','Login','Product','CartAdd','LoginPrompt','CheckoutClick','Checkout','OrderConfirmation'];
const keyOf=(item:Id)=>item.id || item._id || '';
export function ActivityPanel(){
  const [days,setDays]=useState(1);
  const [kind,setKind]=useState('');
  const [before,setBefore]=useState('');
  const [report,setReport]=useState<Report>();
  const [error,setError]=useState(false);
  const [tick,setTick]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    const {signal}=controller;
    setReport(undefined);
    setError(false);
    const refresh=async()=>{
      try {
        const {data}=await api.get<Report>('/activity',{params:{days,kind,before},signal});
        if (!Array.isArray(data?.rows)||!Array.isArray(data?.totals)) throw Error();
        if(!signal.aborted){setReport(data);setError(false);}
      } catch { if(!signal.aborted)setError(true); }
    };
    void refresh();
    const timer=before?undefined:setInterval(()=>{if(!document.hidden)void refresh();},60000);
    return ()=>{controller.abort();clearInterval(timer);};
  },[days,kind,before,tick]);
  return <section className="mb-8 p-4 rounded-xl border">
    <h2 className="font-semibold text-lg">Store activity</h2>
    <p className="text-xs my-2">Successful sign-ins and optional shopping analytics · IST · Latest page refreshes every minute. Totals count events across all categories, including repeat visits. Confirmations are browser reports. Check Orders for actual sales.</p>
    <div className="flex flex-wrap gap-3 my-3">
      <select aria-label="Period" value={days} onChange={e=>{setBefore('');setDays(Number(e.target.value));}}>
        <option value={1}>Last 24 hours</option><option value={7}>7 days</option><option value={30}>30 days</option>
      </select>
      <select aria-label="Event" value={kind} onChange={e=>{setBefore('');setKind(e.target.value);}}>
        <option value="">All events</option>{kinds.map(k=><option key={k}>{k}</option>)}
      </select>
      <button onClick={()=>{setBefore('');setTick(v=>v+1);}}>Latest</button>
      <button disabled={!report?.before} onClick={()=>setBefore(report?.before||'')}>Older →</button>
    </div>
    {error?<p role="alert">Activity unavailable. Select Latest to retry.</p>:!report?<p>Loading activity…</p>:<>
      <div className="flex flex-wrap gap-3 text-xs">{kinds.map(k=><span key={k}>{k} <b>{report.totals.find(t=>keyOf(t)===k)?.count||0}</b></span>)}</div>
      <div className="overflow-auto max-h-96 mt-4"><table className="w-full text-left text-xs">
        <thead><tr>{['Time (IST)','Event','Account','Session','Source / method','Section','Product ID'].map(h=><th className="p-2" key={h}>{h}</th>)}</tr></thead>
        <tbody>{report.rows.map(r=><tr className="border-t" key={keyOf(r)}>
          <td className="p-2 whitespace-nowrap">{new Date(r.at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</td>
          <td>{r.kind}</td><td>{r.account?(r.account.name||'Account')+' · '+keyOf(r.account).slice(-8):r.kind==='Login'?'Unavailable':'Guest'}</td>
          <td>{r.session?.slice(0,8)}</td><td>{r.method||r.source}</td><td>{r.section}</td><td>{r.product}</td>
        </tr>)}</tbody></table>{!report.rows.length&&<p>No activity for this filter.</p>}</div>
    </>}
  </section>;
}
