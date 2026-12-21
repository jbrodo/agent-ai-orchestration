import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {m, LazyMotion, domAnimation, MotionConfig, AnimatePresence} from 'motion/react';

function Inspector({trace, snapshot, onSeek}) {
  const [pinned,setPinned]=useState('');
  const chosen=trace.events.find(e=>e.id===pinned)||snapshot.focus;
  const byId=new Map(trace.nodes.map(n=>[n.id,n.label]));
  const status=chosen?snapshot.status[chosen.id]:'waiting';
  const labels={active:'In volo',done:'Completato',waiting:'In attesa'};
  return <MotionConfig reducedMotion="user"><LazyMotion features={domAnimation} strict>
    <div className="inspect-top">
      <label htmlFor="inspect-choice">Messaggio</label>
      <select id="inspect-choice" value={pinned} onChange={e=>setPinned(e.target.value)}>
        <option value="">Segui la riproduzione</option>
        {trace.events.map((e,i)=><option key={e.id} value={e.id}>{i+1}. {e.kind} · {byId.get(e.source)} → {byId.get(e.target)}</option>)}
      </select>
    </div>
    <div className="inspect-active" aria-label="Messaggi in volo">{snapshot.active.length?snapshot.active.map(e=><span key={e.id}>{e.kind} · {byId.get(e.target)}</span>):<span>Nessun messaggio in volo</span>}</div>
    <AnimatePresence mode="wait" initial={false}>
      {chosen&&<m.div key={chosen.id} initial={{opacity:0,y:5}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-4}} transition={{duration:.12}} className="inspect-body">
        <div className="inspect-heading"><div><p className="eyebrow">{chosen.kind}</p><h4>{byId.get(chosen.source)} <span aria-hidden="true">→</span> {byId.get(chosen.target)}</h4></div><span className={'inspect-status '+(chosen.status==='error'?'failed':status)}>{labels[status]}{chosen.status==='error'?' · Errore previsto dalla trace':''}</span></div>
        <p className="small">{chosen.start_ms}–{chosen.end_ms} ms virtuali · {chosen.end_ms-chosen.start_ms} ms di durata</p>
        <pre className="inspect-payload">{JSON.stringify(chosen.payload,null,2)}</pre>
        <div className="inspect-actions"><button className="secondary" onClick={()=>{setPinned(chosen.id);onSeek(chosen.start_ms)}}>Vai all’inizio</button><button className="secondary" onClick={()=>{setPinned(chosen.id);onSeek(chosen.end_ms)}}>Vai alla fine</button></div>
      </m.div>}
    </AnimatePresence>
  </LazyMotion></MotionConfig>;
}
export function createInspector(container,onSeek) {
  const root=createRoot(container);
  return (trace,snapshot)=>root.render(<Inspector key={trace.id} trace={trace} snapshot={snapshot} onSeek={onSeek}/>);
}
