import React,{useEffect,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {BarSparkline} from './bklit/charts/sparkline';
import {traceDashboard,filterSpans,groupServices,serviceEdges,parseDashboardFile} from '../../docs/observability-model.mjs';

const fmt=v=>v===null?'—':Number(v).toLocaleString('it-IT',{maximumFractionDigits:3});
const statusText=s=>s==='error'?'Errore':'OK';

function App({initial}){
 const [trace,setTrace]=useState(initial),[source,setSource]=useState('Fixture A2A · acquisita in locale'),[service,setService]=useState(''),[status,setStatus]=useState(''),[search,setSearch]=useState(''),[selected,setSelected]=useState(''),[message,setMessage]=useState(''),[hover,setHover]=useState(null);
 const model=useMemo(()=>traceDashboard(trace),[trace]);
 const filtered=useMemo(()=>filterSpans(model.rows,{service,status,search}),[model,service,status,search]);
 const groups=useMemo(()=>groupServices(filtered),[filtered]);
 const edges=useMemo(()=>serviceEdges(model.rows),[model]);
 const detail=filtered.find(s=>s.id===selected)||filtered[0]||null;
 const parent=detail?model.rows.find(s=>s.id===detail.parent_id):null;
 useEffect(()=>setHover(null),[service,status,search,trace]);
 const choose=span=>setSelected(span.id);
 function clearFilters(){setService('');setStatus('');setSearch('')}
 async function importFile(e){
  const file=e.target.files?.[0];if(!file)return;
  try{
   if(file.size>1000000)throw Error('File troppo grande (massimo 1 MB).');
   const next=parseDashboardFile(await file.text());
   setTrace(next);setSource('Trace importata · non verificata');clearFilters();setSelected('');setMessage('Trace caricata in memoria. Nessun upload.');
  }catch(err){setMessage('Importazione non riuscita: '+err.message)}
  finally{e.target.value=''}
 }
 function reset(){setTrace(initial);setSource('Fixture A2A · acquisita in locale');clearFilters();setSelected('');setMessage('Ripristinata la trace dimostrativa.')}
 return <>
  <div className="obs-top"><div><p className="eyebrow">{source}</p><h2>{trace.title}</h2><p className="small">{trace.description}</p></div><div className="obs-import"><label htmlFor="obs-file">Importa trace v1 (.json)</label><input id="obs-file" type="file" accept=".json,application/json" onChange={importFile}/><button type="button" className="secondary" onClick={reset}>Ripristina esempio</button></div></div>
  <p role="status" className="small obs-notice">{message||'La trace rimane nel browser; non viene inviata a servizi esterni.'}</p>
  <div className="obs-metrics">
   <div><span>Durata misurata</span><strong>{fmt(model.measuredMs)} <small>{model.measuredMs!==null?'ms':''}</small></strong><p>{model.measuredMs===null?'Non disponibile':'Recorder locale · wall clock'}</p></div>
   <div><span>Tempo virtuale</span><strong>{fmt(model.virtualMs)} <small>ms</small></strong><p>Clock del replay · simulazione</p></div>
   <div><span>Span misurati</span><strong>{model.rows.length}</strong><p>{model.services.length} servizi</p></div>
   <div><span>Errori negli span</span><strong className={model.errors?'obs-error':''}>{model.errors}</strong><p>Non equivale al tasso di errore</p></div>
  </div>
  {!model.rows.length?<div className="obs-panel"><h3>Nessuna telemetria misurata</h3><p>Questa trace contiene solo eventi virtuali. Non generiamo span o durate misurate fittizie.</p></div>:<>
   <section className="obs-panel" aria-labelledby="span-heading">
    <div className="obs-section-head"><div><p className="eyebrow">01 / Explorer</p><h3 id="span-heading">Span waterfall</h3></div><span className="tag">{filtered.length} / {model.rows.length} span</span></div>
    <div className="obs-filters"><label>Servizio<select value={service} onChange={e=>setService(e.target.value)}><option value="">Tutti</option>{model.services.map(s=><option key={s}>{s}</option>)}</select></label><label>Esito<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">Tutti</option><option value="ok">OK</option><option value="error">Errore</option></select></label><label className="obs-search">Cerca span<input type="search" placeholder="Nome, servizio, ID" value={search} onChange={e=>setSearch(e.target.value)}/></label><button className="secondary" onClick={clearFilters}>Azzera filtri</button></div>
    <div className="obs-waterfall" role="group" aria-label="Timeline degli span rispetto alla durata misurata completa">
      <div className="waterfall-header"><span>Operazione / servizio</span><div className="wf-scale">{[0,.25,.5,.75,1].map(x=><span key={x}>{fmt(model.measuredMs*x)} ms</span>)}</div><span>Durata</span></div>
      {filtered.map(s=><button type="button" key={s.id} className={'wf-row'+(detail?.id===s.id?' selected':'')} onClick={()=>choose(s)} aria-pressed={detail?.id===s.id} aria-label={s.name+' '+s.service+' '+fmt(s.duration)+' ms '+statusText(s.status)}>
       <span className="wf-name" style={{paddingLeft:Math.min(s.depth,6)*10}}><strong>{s.name}</strong><small>{s.service} · {statusText(s.status)}</small></span><span className="wf-track"><span className={'wf-bar '+(s.status==='error'?'error':s.service==='supervisor'?'supervisor':'inventory')} style={{left:(s.offset*100)+'%',width:(s.width*100)+'%'}}/></span><span className="wf-duration">{fmt(s.duration)} ms</span>
      </button>)}
      {!filtered.length&&<p className="obs-empty" role="status">Nessuno span corrisponde ai filtri.</p>}
    </div>
    <p className="small">La scala rimane quella della trace completa anche quando si filtra. Le barre possono sovrapporsi perché gli span sono annidati o concorrenti.</p>
    {detail&&<div className="obs-detail"><div><p className="eyebrow">Span selezionato</p><h4>{detail.name}</h4><p>{detail.service} · {fmt(detail.duration)} ms · {statusText(detail.status)}</p><p className="small">Parent: {parent?parent.name+' ('+parent.service+')':'Radice'}</p>{parent&&<button className="secondary" onClick={()=>{clearFilters();choose(parent)}}>Vai al parent</button>}</div><pre>{JSON.stringify({trace_id:detail.trace_id,span_id:detail.id,parent_span_id:detail.parent_id,start_ms:detail.start_ms,end_ms:detail.end_ms,status:detail.status},null,2)}</pre></div>}
   </section>
   <div className="obs-split">
    <section className="obs-panel" aria-labelledby="services-heading"><p className="eyebrow">02 / Servizi</p><h3 id="services-heading">Durate per span</h3><p className="small">Bklit UI · barre ordinate per inizio, scala comune. Non è un trend nel tempo.</p>
     {groups.map(g=><div className="obs-service" key={g.service}><div className="obs-service-label"><strong>{g.service}</strong><span>{g.count} span · {g.errors} errori</span></div><BarSparkline data={g.spans} dataKey="duration" height={66} color={g.service==='supervisor'?'#a78bfa':'#67e8f9'} yDomain={[0,Math.max(...model.rows.map(s=>s.duration))]} barRadius={4} barGap={5} aria-label={'Durate span '+g.service+' in millisecondi'} onHoverChange={(_,datum)=>setHover(datum?{name:datum.name,duration:datum.duration,service:g.service}:null)}/><div className="small">{hover?.service===g.service?hover.name+' · '+fmt(hover.duration)+' ms':'Somma delle durate: '+fmt(g.sumMs)+' ms (include sovrapposizioni)'}</div></div>)}
     {!groups.length&&<p className="small">Nessun servizio visibile.</p>}
     <p className="small">Le durate esatte sono disponibili anche nel waterfall, senza usare il puntatore.</p>
    </section>
    <section className="obs-panel" aria-labelledby="edges-heading"><p className="eyebrow">03 / Correlazione</p><h3 id="edges-heading">Flussi tra servizi</h3><p className="small">Relazioni parent-child dirette, su tutta la trace.</p>{edges.length?edges.map(edge=><div className="obs-edge" key={JSON.stringify([edge.source,edge.target])}><span>{edge.source}</span><span className="edge-link"><b>{edge.count}</b><i>→</i></span><span>{edge.target}</span></div>):<p className="small">Nessuna relazione cross-service.</p>}<p className="small">Il numero rappresenta relazioni tra span di servizi diversi, non byte o richieste di rete misurate separatamente.</p></section>
   </div>
  </>}
  <section className="obs-panel" aria-labelledby="virtual-heading"><div className="obs-section-head"><div><p className="eyebrow">04 / Replay</p><h3 id="virtual-heading">Registro virtuale delle comunicazioni</h3></div><span className="tag">{trace.events.length} messaggi</span></div><div className="obs-table-wrap"><table className="obs-table"><thead><tr><th>Messaggio</th><th>Origine → destinazione</th><th>Intervallo virtuale</th><th>Esito</th></tr></thead><tbody>{trace.events.map(e=><tr key={e.id}><td>{e.kind}</td><td>{e.source} → {e.target}</td><td>{e.start_ms}–{e.end_ms} ms</td><td className={e.status==='error'?'obs-error':''}>{statusText(e.status)}</td></tr>)}</tbody></table></div></section>
 </>;
}
const container=document.getElementById('observability-root');
async function boot(){
 try{
  const response=await fetch('./data/a2a-local.json');if(!response.ok)throw Error('HTTP '+response.status);
  const initial=traceDashboard(await response.json()).trace;
  createRoot(container).render(<App initial={initial}/>);
 }catch(error){container.textContent='Dashboard non disponibile: '+error.message+'. Puoi comunque usare il replay A2A dal catalogo.'}
}
boot();
