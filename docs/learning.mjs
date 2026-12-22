import {paths,quizzes,grade,progress,gradeCapstone} from './learning-model.mjs';
const $=id=>document.getElementById(id);
const el=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(value!==undefined)n.textContent=value;return n};
let answers=Object.create(null),path=paths[0],quiz=path.challenges[0],choice=null,capstone=null;
const link=(resource)=>{const a=el('a',null,resource.title+' ↗');a.href=resource.href;a.target='_blank';a.rel='noopener noreferrer';return a};
function updateScore(){
 const p=progress(answers,capstone);
 $('lp-score').textContent=p.correct+'/'+p.total;$('lp-progress').value=p.correct;$('lp-score-note').textContent=p.attempted+' attività valutate · '+p.correct+' risolte';
 $('lp-paths').replaceChildren(...paths.map(t=>{
  const state=p.tracks.find(x=>x.id===t.id),btn=el('button','lp-track');btn.type='button';btn.setAttribute('aria-pressed',String(t.id===path.id));
  const top=el('span','lp-track-level',t.level);btn.append(top,el('strong',null,t.title),el('span','lp-track-count',state.correct+'/'+state.total+' risolti'));
  const bar=el('progress');bar.max=state.total;bar.value=state.correct;bar.setAttribute('aria-label',t.title+' risolti');btn.append(bar);
  btn.addEventListener('click',()=>{path=t;selectQuiz(t.challenges[0]);$('lp-paths').querySelectorAll('button')[paths.indexOf(t)].focus()});return btn
 }));
}
function renderPath(){
 $('lp-path-title').textContent=path.title;$('lp-description').textContent=path.description;
 $('lp-resources').replaceChildren(...path.resources.map(link));
 $('lp-challenges').replaceChildren(...path.challenges.map(q=>{
  const answered=Object.hasOwn(answers,q.id),b=el('button','lp-challenge');b.type='button';b.setAttribute('aria-pressed',String(q.id===quiz.id));b.append(el('span',null,q.title),el('span','lp-mini-status',answered?(answers[q.id]===q.correct?'✓ Risolto':'× Riprova'):'Da svolgere'));b.addEventListener('click',()=>{selectQuiz(q);$('lp-challenges').querySelectorAll('button')[path.challenges.indexOf(q)].focus()});return b
 }));
}
function feedback(){
 const has=Object.hasOwn(answers,quiz.id),is=has&&answers[quiz.id]===quiz.correct;
 $('lp-quiz-status').textContent=has?(is?'Risolto':'Riprova'):'Da svolgere';$('lp-quiz-status').dataset.state=has?(is?'pass':'fail'):'wait';
 $('lp-feedback').textContent=has?(is?'Corretto. ':'Non ancora. ')+grade(quiz.id,answers[quiz.id]).explanation:'Seleziona un’opzione e verifica.';
 $('lp-feedback').dataset.state=has?(is?'pass':'fail'):'wait';
}
function renderQuiz(){
 $('lp-quiz-title').textContent=quiz.title;$('lp-task').textContent=quiz.task;$('lp-task-link').href=quiz.resource.href;$('lp-task-link').textContent=quiz.resource.title+' (nuova scheda) ↗';
 $('lp-question').textContent=quiz.question;
 $('lp-choices').replaceChildren(...quiz.options.map((o,i)=>{
  const label=el('label','lp-option'),input=el('input');input.type='radio';input.name='lp-choice';input.value=String(i);input.checked=choice===i;input.addEventListener('change',()=>{choice=i;$('lp-check').disabled=false});label.append(input,el('span',null,o));return label
 }));
 $('lp-check').disabled=choice===null;$('lp-next').disabled=quiz.id===quizzes.at(-1).id;feedback()
}
function selectQuiz(q){quiz=q;path=paths.find(p=>p.challenges.some(c=>c.id===q.id));choice=Object.hasOwn(answers,q.id)?answers[q.id]:null;renderPath();renderQuiz();updateScore()}
$('lp-check').addEventListener('click',()=>{if(choice===null)return;answers[quiz.id]=choice;feedback();renderPath();updateScore()});
$('lp-next').addEventListener('click',()=>{const q=quizzes[quizzes.indexOf(quiz)+1];if(q){selectQuiz(q);$('lp-quiz-title').setAttribute('tabindex','-1');$('lp-quiz-title').focus()}});
function resetCap(){capstone=null;$('lp-cap-status').textContent='Da svolgere';$('lp-cap-status').dataset.state='wait';$('lp-checks').replaceChildren()}
$('lp-json').addEventListener('input',()=>{resetCap();updateScore()});
$('lp-grade').addEventListener('click',()=>{
 const r=gradeCapstone($('lp-json').value);capstone=r.pass;
 $('lp-cap-status').textContent=r.pass?'Sfida risolta':'Da correggere';$('lp-cap-status').dataset.state=r.pass?'pass':'fail';
 $('lp-checks').replaceChildren(...r.checks.map(c=>{const li=el('li',null,(c.pass?'✓ ':'× ')+c.label);li.dataset.state=c.pass?'pass':'fail';if(c.detail)li.append(el('p','small',c.detail));return li}));updateScore()
});
$('lp-clear').addEventListener('click',()=>{$('lp-json').value='';resetCap();updateScore()});
$('lp-reset').addEventListener('click',()=>{answers=Object.create(null);$('lp-json').value='';resetCap();selectQuiz(paths[0].challenges[0])});
selectQuiz(quiz);
