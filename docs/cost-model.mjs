// Fixed synthetic workload. Token counts and rates are assumptions, not measurements.
export const strategies=[
 {id:'sequential',title:'Sequenziale'},
 {id:'parallel',title:'Parallelo'},
 {id:'cached',title:'Parallelo + cache'}
];
export const workload=['P01','P02','P01','P01','P02','P03','P02','P03'];
export const defaults={requests:8,budget:40000,toolMs:700,tokensPerSecond:100,inputRate:2,outputRate:8,cache:true};
const definitions={
 route:{name:'Routing',input:300,output:60},
 stock:{name:'Stock',input:500,output:90},
 delivery:{name:'Consegna',input:500,output:110},
 synth:{name:'Sintesi',input:700,output:180}
};
export function validate(options){
 const c={...defaults,...options};
 for(const [key,min,max] of [['requests',1,8],['budget',0,200000],['toolMs',0,4000],['tokensPerSecond',10,500],['inputRate',0,50],['outputRate',0,50]]){
  if(!Number.isInteger(c[key])||c[key]<min||c[key]>max)throw Error('Parametro non valido: '+key);
 }
 if(typeof c.cache!=='boolean')throw Error('Cache non valida');
 return c;
}
export function simulate(strategy,options={}){
 if(!strategies.some(s=>s.id===strategy))throw Error('Strategia non valida');
 const c=validate(options),cache=new Set(),rows=[];
 let spend=0,clock=0,totalInput=0,totalOutput=0,hits=0;
 for(const [index,product] of workload.slice(0,c.requests).entries()){
  const cached=strategy==='cached'&&c.cache&&cache.has(product);
  const event=(id,start)=>{
   const d=definitions[id],hit=cached&&(id==='stock'||id==='delivery'),input=hit?0:d.input,output=hit?0:d.output;
   const duration=hit?25:Math.ceil(output/c.tokensPerSecond*1000)+100+((id==='stock'||id==='delivery')?c.toolMs:0);
   return {id,name:d.name,start,end:start+duration,input,output,cost:input*c.inputRate+output*c.outputRate,hit};
  };
  const route=event('route',0),stock=event('stock',route.end),delivery=event('delivery',strategy==='sequential'?stock.end:route.end),synth=event('synth',Math.max(stock.end,delivery.end));
  const events=[route,stock,delivery,synth],cost=events.reduce((a,e)=>a+e.cost,0);
  // Admission is atomic for this single request; no partial calls, spend, or caching if blocked.
  if(spend+cost>c.budget){rows.push({index,product,status:'blocked',required:cost,remaining:c.budget-spend,events:[],cost:0,duration:0});continue}
  spend+=cost;clock+=synth.end;
  totalInput+=events.reduce((a,e)=>a+e.input,0);totalOutput+=events.reduce((a,e)=>a+e.output,0);
  hits+=events.filter(e=>e.hit).length;
  if(strategy==='cached'&&c.cache)cache.add(product);
  rows.push({index,product,status:'complete',events,cost,duration:synth.end,required:cost,remaining:c.budget-spend});
 }
 const completed=rows.filter(r=>r.status==='complete').length;
 return {strategy,config:c,rows,completed,blocked:c.requests-completed,spend,remaining:c.budget-spend,totalInput,totalOutput,hits,totalMs:clock,meanMs:completed?clock/completed:null};
}
export function compare(options={}){return strategies.map(s=>simulate(s.id,options))}
export const credits=x=>(x/1000000).toFixed(6);
