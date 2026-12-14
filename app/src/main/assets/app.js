'use strict';
const $ = sel => document.querySelector(sel);
const paths = {
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h2m4 0h2"/>',
  plan:'<rect x="4" y="4" width="16" height="17" rx="3"/><path d="M8 3v3m8-3v3M7 10h10m-10 4h6"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  history:'<path d="M3 11a9 9 0 1 1 2.5 7M3 5v6h6m3-4v5l3 2"/>',
  right:'<path d="m9 5 7 7-7 7"/>',left:'<path d="m15 5-7 7 7 7"/>',
  edit:'<path d="m4 16-1 5 5-1L20 8l-4-4zM13 7l4 4"/>',
  play:'<path d="m7 4 12 8-12 8z" fill="currentColor" stroke="none"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',
  check:'<path d="m4 12 5 5L20 6"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6m4-6v6"/>',
  dumbbell:'<g transform="rotate(-36 12 12)"><path d="M7 12h10M2 12h2m16 0h2"/><rect x="4" y="7" width="3" height="10" rx="1"/><rect x="17" y="7" width="3" height="10" rx="1"/></g>',
  push:'<path d="m3 14 5-5 5 4 6 1m-9-3-2 6H4m11-3 4 3h2"/><circle cx="18" cy="9" r="2"/>',
  row:'<path d="m4 17 4-7 6 2 3 5m-9-7 1 7m4-4v5m-3 1h6m-1-13a2 2 0 1 1-4 0 2 2 0 0 1 4 0z"/>'
};
function icon(name,size=21) {
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
}
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone = value => JSON.parse(JSON.stringify(value));
function key(date) {return [date.getFullYear(),('0'+(date.getMonth()+1)).slice(-2),('0'+date.getDate()).slice(-2)].join('-')}
const today = () => key(new Date());
const dayObj = date => new Date(date+'T12:00:00');
function addDays(date,n){const d=dayObj(date);d.setDate(d.getDate()+n);return key(d)}
function monday(date){return addDays(date,-((dayObj(date).getDay()+6)%7))}
function format(date,opts){return dayObj(date).toLocaleDateString('en-US',opts)}
const fullDate = date => format(date,{weekday:'long',month:'long',day:'numeric'});
const compactDate = date => format(date,{month:'short',day:'numeric'});
const qty=(n,word)=>n+' '+word+(n===1?'':'s');
const makeExercise=(name='',sets=3,reps=10,kg=0)=>({name,sets,reps,kg});
function initialState(){
  return {plans:{[today()]:{title:'Full body strength',exercises:[makeExercise('Goblet squat',3,10),makeExercise('Push-up',3,8),makeExercise('Dumbbell row',3,12)]}},
    drafts:{},logs:{},goals:[{id:'starter',name:'Weekly consistency',metric:'workouts',period:'week',target:3}]};
}
const storageKey='formlog.v1';
const saved=localStorage.getItem(storageKey);
let state=saved?JSON.parse(saved):initialState();
if(!state.workouts){
  state.workouts=[];
  for(const plan of Object.values(state.plans)) rememberWorkout(state.workouts,plan);
  persist();
}
if (!state.workoutLinksMigrated) {
  linkLegacyPlans(state.plans, state.workouts);
  state.workoutLinksMigrated = true;
  persist();
}
function persist(){localStorage.setItem(storageKey,JSON.stringify(state))}
let selected=today(),tab='Plan',sheet='',edit=null,editingGoal=null,lastFocus=null,confirmAction=null,toastTimer;
const metricLabels={workouts:'Workouts',sets:'Sets',reps:'Reps'};
const periodLabels={week:'This week',month:'This month'};
function totals(logs){
  let sets=0,reps=0;
  for(const log of logs)for(const ex of log.exercises)for(const set of ex.sets){sets++;reps+=set.reps}
  return {workouts:logs.length,sets,reps};
}
function periodLogs(period){
  const now=today(),start=period==='week'?monday(now):now.slice(0,8)+'01';
  return Object.entries(state.logs).filter(([date])=>date>=start&&date<=now).map(([,log])=>log);
}
function goalCard(goal){
  const amount=totals(periodLogs(goal.period))[goal.metric];
  return `<button class="goal goallink" data-action="goal" data-id="${esc(goal.id)}"><div class="between"><div class="grow"><h3>${esc(goal.name)}</h3><p class="sub">${periodLabels[goal.period]} · ${metricLabels[goal.metric]}</p></div><span class="goal-count">${amount} / ${goal.target}</span></div><div class="progress-track"><div class="progress-fill" style="width:${Math.min(100,amount/goal.target*100)}%"></div></div></button>`;
}
function btn(action,label,cls='text-btn',symbol=''){
  return `<button type="button" class="${cls}" data-action="${action}">${symbol?icon(symbol,17):''}${esc(label)}</button>`;
}
function weekView(){
  const first=monday(selected),last=addDays(first,6);
  const heading=compactDate(first)+' – '+format(last,dayObj(first).getMonth()===dayObj(last).getMonth()?{day:'numeric'}:{month:'short',day:'numeric'});
  let days='';
  for(let i=0;i<7;i++){
    const date=addDays(first,i),chosen=date===selected;
    days+=`<button class="day ${chosen?'selected':''} ${date===today()?'today':''}" data-action="day" data-date="${date}" aria-label="${fullDate(date)}" aria-pressed="${chosen}"><span class="mini">${format(date,{weekday:'short'})}</span><b>${dayObj(date).getDate()}</b><i class="dot ${state.plans[date]?'on':''}"></i></button>`;
  }
  return `<div class="week"><div class="between week-head"><span class="week-label">${heading}</span><div class="arrows"><button class="arrow" aria-label="Previous week" data-action="prev">${icon('left',17)}</button><button class="arrow" aria-label="Next week" data-action="next">${icon('right',17)}</button></div></div><div class="days">${days}</div></div>`;
}
function pageHead(label,title){return `<div class="pagehead"><p class="eyebrow">${esc(label)}</p><h1>${esc(title)}</h1></div>`}
function section(title,action=''){return `<div class="sectionhead"><h2>${esc(title)}</h2>${action}</div>`}
function planView(){
  const plan=state.plans[selected],draft=state.drafts[selected],log=state.logs[selected];
  const future=selected>today();
  let action=log?'detail':!plan||future?'edit':'session';
  let label=log?'View workout':!plan?'Add workout':future?'Edit workout':draft?'Resume workout':'Start workout';
  let meta=plan?qty(plan.exercises.length,'exercise')+' · '+qty(plan.exercises.reduce((n,e)=>n+e.sets,0),'set'):'Schedule exercises for this day.';
  const hero=`<article class="hero"><div class="hero-grid"></div><img class="hero-art" src="weight.png" alt=""><div class="hero-content"><div class="eyebrow">${log?'Workout logged':selected===today()?"Today’s session":'Scheduled day'}</div><h2 class="hero-title">${plan?esc(plan.title):'Open day'}</h2><p>${meta}</p>${btn(action,label,'primary',log?'check':!plan?'plus':future?'edit':'play')}</div></article>`;
  let list='';
  if(plan){
    list=section('Exercises',!log&&!draft?btn('edit','Edit plan','text-btn','edit'):'');
    list+='<div class="exercise-list">'+plan.exercises.map((ex,i)=>{
      const visual=ex.name.toLowerCase().includes('push')?'push':ex.name.toLowerCase().includes('row')?'row':'dumbbell';
      return `<button class="exercise" data-action="${log?'detail':draft?'session':'edit'}" data-index="${i}"><span class="tile ${['sage','peach','blue','lilac'][i%4]}">${icon(visual,25)}</span><span class="grow"><strong>${esc(ex.name)}</strong><span class="sub" style="display:block">${qty(ex.sets,'set')} × ${qty(ex.reps,'rep')}${ex.kg?' · '+ex.kg+' kg':''}</span></span>${icon('right',15)}</button>`;
    }).join('')+'</div>';
  }
  const controls='<div class="plan-actions">'+(!draft&&!log?btn('choose-workout','Choose workout','primary','dumbbell'):'')+btn('create-schedule','Create schedule','secondary','calendar')+'</div>';
  return pageHead(fullDate(selected),'Training plan')+weekView()+controls+hero+list+section('Goal progress',btn('goals','All goals','text-btn','target'))+(state.goals.length?goalCard(state.goals[0]):btn('new-goal','Add a goal','secondary wide','plus'));
}
function goalsView(){
  const stats=totals(periodLogs('week'));
  const cards=Object.keys(metricLabels).map(k=>`<div class="stat"><span class="stat-value">${stats[k]}</span><span class="mini">${metricLabels[k]}</span></div>`).join('');
  return pageHead('Progress','Fitness goals')+section('This week')+'<div class="stats">'+cards+'</div>'+section('My goals',btn('new-goal','Add goal','text-btn','plus'))+'<div class="goal-list">'+(state.goals.map(goalCard).join('')||'<div class="empty"><strong>Set your first goal</strong>Choose a weekly or monthly target for workouts, sets, or reps.</div>')+'</div>';
}
function historyView(){
  const dates=Object.keys(state.logs).sort().reverse();
  const exportButton='<button type="button" class="secondary wide history-export" data-action="export-history" '+(dates.length?'':'disabled')+'>Export history (CSV)</button>';
  return pageHead('Workout log','History')+exportButton+'<div class="history-list">'+(dates.map(date=>{
    const log=state.logs[date],t=totals([log]);
    return `<button data-action="detail" data-date="${date}" class="entry"><div class="between"><div class="grow"><p class="eyebrow">${format(date,{month:'short',day:'numeric',year:'numeric'})}</p><h3>${esc(log.title)}</h3><p class="sub">${qty(t.sets,'set')} · ${qty(t.reps,'rep')}</p></div>${icon('right',18)}</div></button>`;
  }).join('')||'<div class="empty"><strong>Your first workout goes here</strong>Open a workout in Plan, check off your sets, and finish it to see your log.</div>')+'</div>';
}
function historyCsv(logs){
  function textCell(value){
    let text=String(value);
    if (/^\s*[=+@-]|^[\t\r\n]/.test(text)) text="'"+text;
    return '"'+text.replace(/"/g,'""')+'"';
  }
  const lines=['date,workout,exercise_number,exercise,logged_set,reps,kg'];
  for(const date of Object.keys(logs).sort()){
    const workout=logs[date];
    workout.exercises.forEach((exercise,i)=>{
      exercise.sets.forEach((set,j)=>{
        lines.push([date,textCell(workout.title),i+1,textCell(exercise.name),j+1,set.reps,set.kg].join(','));
      });
    });
  }
  return '\uFEFF'+lines.join('\r\n')+'\r\n';
}
function exportHistory(){
  if(!Object.keys(state.logs).length)return;
  if(window.FormlogExport){
    window.FormlogExport.chooseDestination();
    return;
  }
  const file=new Blob([historyCsv(state.logs)],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(file);
  const link=document.createElement('a');
  link.href=url;link.download='Formlog-history-'+today()+'.csv';
  document.body.appendChild(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function writeAndroidHistory(){
  const csv=historyCsv(state.logs);
  // Keep individual WebView bridge messages small even for years of history.
  for(let start=0;start<csv.length;){
    let end=Math.min(start+32768,csv.length);
    const lastUnit=csv.charCodeAt(end-1);
    if(end<csv.length&&lastUnit>=0xd800&&lastUnit<=0xdbff)end--;
    FormlogExport.writeHistory(csv.slice(start,end),start===0,end===csv.length);
    start=end;
  }
}
function render(){
  $('#main').innerHTML=tab==='Plan'?planView():tab==='Workouts'?workoutsView():tab==='Goals'?goalsView():historyView();
  $('#nav').innerHTML=['Plan','Workouts','Goals','History'].map((name,i)=>`<button data-action="nav" data-tab="${name}" class="navitem ${name===tab?'active':''}" ${name===tab?'aria-current="page"':''}><span class="nav-icon">${icon(['plan','dumbbell','target','history'][i],21)}</span>${name}</button>`).join('');
}
function goTab(name){tab=name;render();window.scrollTo(0,0)}
function notify(message){
  $('#toast').textContent=message;$('#toast').className='show';clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>$('#toast').className='',2200);
}
function openSheet(type,title,content){
  if(!sheet)lastFocus=document.activeElement;
  sheet=type;
  $('#overlay').innerHTML=`<section role="dialog" aria-modal="true" aria-labelledby="sheet-title" class="sheet"><div class="handle"></div><div class="between sheet-head"><h2 id="sheet-title" tabindex="-1">${esc(title)}</h2><button class="icon-btn" data-action="close" aria-label="Close dialog">${icon('close',18)}</button></div>${content}<div class="error" id="error" role="alert"></div></section>`;
  $('#overlay').hidden=false;$('#shell').setAttribute('aria-hidden','true');$('#shell').inert=true;
  document.body.style.overflow='hidden';$('#sheet-title').focus();
}
function closeSheet(){
  sheet='';confirmAction=null;$('#overlay').hidden=true;$('#overlay').innerHTML='';
  $('#shell').inert=false;$('#shell').removeAttribute('aria-hidden');document.body.style.overflow='';
  if(lastFocus&&lastFocus.isConnected)lastFocus.focus();lastFocus=null;
}
function ask(title,body,yes,run,back){
  confirmAction={run,back};openSheet('confirm',title,'<p>'+esc(body)+'</p><div class="actions">'+btn('cancel-confirm','Go back','secondary')+btn('confirm',yes,'primary')+'</div>');
}
function textField(label,field,value,max=60){
  return `<label>${label}<input required maxlength="${max}" data-field="${field}" value="${esc(value)}" autocomplete="off"></label>`;
}
function numberField(label,field,value,min,max,step=1){
  return `<label>${label}<input required type="number" inputmode="${step===1?'numeric':'decimal'}" min="${min}" max="${max}" step="${step}" data-field="${field}" value="${esc(value)}"></label>`;
}
function editor(initialIndex){
  const exercises=edit.exercises.map((ex,i)=>`<div class="editor-ex" data-ex="${i}"><div class="between"><span class="mini">Exercise ${i+1}</span><button class="icon-btn" type="button" aria-label="Remove exercise ${i+1}" data-action="remove-ex" data-index="${i}">${icon('trash',16)}</button></div>${textField('Exercise name','name',ex.name)}<div class="fields">${numberField('Sets','sets',ex.sets,1,50)}${numberField('Reps','reps',ex.reps,1,999)}${numberField('Load (kg)','kg',ex.kg,0,9999,.1)}</div></div>`).join('');
  const creating=Boolean(edit.schedule);
  const title=edit.library?(edit.id?'Edit saved workout':'Create saved workout'):creating?'Create schedule':state.plans[selected]?'Edit workout':'Add workout';
  const dates=edit.library?'':creating?scheduleFields(edit.schedule):`<p class="session-meta sub">${fullDate(selected)}</p>`;
  const reuse = edit.workoutId && state.workouts.some(w => w.id === edit.workoutId)
    ? `<label><input type="checkbox" id="update-library" ${edit.updateLibrary === false ? '' : 'checked'}> Also update saved workout for future use</label>` : '';
  const remove=edit.library?(edit.id?btn('remove-saved','Remove from library','text-btn danger'):''):!creating&&state.plans[selected]?btn('delete-plan','Delete workout','text-btn danger'):'';
  openSheet('edit',title,`<form id="plan-form">${textField(creating?'Schedule name':'Workout name','title',edit.title,70)}${dates}${section('Exercises',btn('import-ex','Import exercises','text-btn','plus'))}${exercises}${btn('add-ex','Add exercise','secondary wide','plus')}${reuse}<div class="actions">${remove}<button class="primary">${edit.library?'Save to library':creating?'Save schedule':'Save workout'}</button></div></form>`);
  if(initialIndex!==undefined){const element=$('[data-ex="'+initialIndex+'"]');if(element)element.scrollIntoView({block:'center'})}
}
function readEdit(){
  if ($('#update-library')) edit.updateLibrary = $('#update-library').checked;
  edit.title=$('[data-field="title"]').value;
  if(edit.schedule){
    edit.schedule={date:$('#schedule-date').value,weekly:$('#schedule-repeat').value==='weekly',
      weeks:$('#schedule-weeks').value,days:Array.from(document.querySelectorAll('[name="weekday"]:checked'),input=>Number(input.value))};
  }
  edit.exercises=Array.from(document.querySelectorAll('[data-ex]'),el=>{
    const val=field=>el.querySelector('[data-field="'+field+'"]').value;
    return makeExercise(val('name'),val('sets'),val('reps'),val('kg'));
  });
}
function startEdit(index){edit=clone(state.plans[selected]||{title:'',exercises:[makeExercise()]});editor(index)}
function goalEditor(id){
  editingGoal=id;
  const g=state.goals.find(goal=>goal.id===id)||{name:'',metric:'workouts',period:'week',target:3};
  const options=(items,selectedValue)=>Object.entries(items).map(([value,name])=>`<option value="${value}" ${selectedValue===value?'selected':''}>${name}</option>`).join('');
  openSheet('goal',id?'Edit goal':'Add goal',`<form id="goal-form">${textField('Goal name','name',g.name)}<label>Measure<select data-field="metric">${options(metricLabels,g.metric)}</select></label><label>Period<select data-field="period">${options({week:'Weekly',month:'Monthly'},g.period)}</select></label>${numberField('Target','target',g.target,1,999999)}<p class="hint">Finished workouts update your progress automatically.</p><div class="actions">${id?btn('delete-goal','Delete goal','text-btn danger'):''}<button class="primary">Save goal</button></div></form>`);
}
function getSession(){
  if(!state.drafts[selected]){
    const plan=state.plans[selected];
    state.drafts[selected]={title:plan.title,exercises:plan.exercises.map(ex=>({
      name:ex.name,sets:Array.from({length:ex.sets},()=>({reps:ex.reps,kg:ex.kg,done:false}))
    }))};
    persist();render();
  }
  return state.drafts[selected];
}
function countChecked(draft){return draft.exercises.reduce((sum,ex)=>sum+ex.sets.filter(s=>s.done).length,0)}
function sessionView(){
  const draft=getSession();
  const groups=draft.exercises.map((ex,i)=>{
    const rows=ex.sets.map((s,j)=>`<div class="setrow" data-group="${i}" data-set="${j}"><span class="index">${j+1}</span><input type="number" aria-label="${esc(ex.name)} set ${j+1} reps" data-field="reps" required inputmode="numeric" min="1" max="999" step="1" value="${esc(s.reps)}"><input type="number" aria-label="${esc(ex.name)} set ${j+1} load in kilograms" data-field="kg" required inputmode="decimal" min="0" max="9999" step=".1" value="${esc(s.kg)}"><button type="button" aria-label="Mark ${esc(ex.name)} set ${j+1} complete" aria-pressed="${s.done}" class="check ${s.done?'done':''}" data-action="check">${s.done?icon('check',19):''}</button></div>`).join('');
    return `<div class="session-ex"><h3>${esc(ex.name)}</h3><div class="setrow labels"><span>Set</span><span>Reps</span><span>Kg</span><span>Done</span></div>${rows}</div>`;
  }).join('');
  openSheet('session',draft.title,`<p class="session-meta sub">${fullDate(selected)} · <span id="checked-count">${qty(countChecked(draft),'set')} logged</span></p>${groups}<div class="actions">${btn('discard','Discard session','text-btn danger')}${btn('finish','Finish workout','primary','check')}</div>`);
}
function finishWorkout(){
  const draft=state.drafts[selected];
  const exercises=draft.exercises.map(ex=>({name:ex.name,sets:ex.sets.filter(s=>s.done).map(s=>({reps:Number(s.reps),kg:Number(s.kg)}))})).filter(ex=>ex.sets.length);
  state.logs[selected]={title:draft.title,exercises};delete state.drafts[selected];persist();
  closeSheet();render();detail(selected);
}
function validRow(row){for(const input of row.querySelectorAll('input')){if(!input.reportValidity())return false}return true}
function detail(date){
  const log=state.logs[date],counts=totals([log]);
  const groups=log.exercises.map(ex=>`<div class="detail-ex"><h3>${esc(ex.name)}</h3>${ex.sets.map((s,i)=>`<div class="between detail-line"><span>Logged set ${i+1}</span><strong>${qty(s.reps,'rep')}${s.kg?' · '+s.kg+' kg':''}</strong></div>`).join('')}</div>`).join('');
  openSheet('detail',log.title,`<p class="eyebrow">Workout complete</p><p class="sub">${fullDate(date)} · ${qty(counts.sets,'set')} · ${qty(counts.reps,'rep')}</p>${groups}<div class="actions">${btn('close','Done','primary')}</div>`);
}
function calendar(){
  openSheet('calendar','Choose a day',`<form id="date-form"><label>Workout date<input id="jump-date" type="date" required value="${selected}" min="1900-01-01" max="9998-12-31"></label><div class="actions">${btn('today','Today','secondary')}<button class="primary">Open day</button></div></form>`);
}
function goBack(){
  if(sheet==='import'){editor();return true}
  if(sheet==='confirm'){const back=confirmAction.back;confirmAction=null;back();return true}
  if(sheet){closeSheet();return true}
  if(tab!=='Plan'){goTab('Plan');return true}
  return false;
}
function setDay(date){selected=date;closeSheet();goTab('Plan')}
document.addEventListener('click',event=>{
  const b=event.target.closest('[data-action]');if(!b)return;
  const action=b.dataset.action;
  switch(action){
    case 'nav':goTab(b.dataset.tab);break;
    case 'calendar':calendar();break;
    case 'close':goBack();break;
    case 'day':setDay(b.dataset.date);break;
    case 'prev':case 'next':selected=addDays(selected,action==='prev'?-7:7);render();break;
    case 'today':setDay(today());break;
    case 'goals':goTab('Goals');break;
    case 'goal':goalEditor(b.dataset.id);break;
    case 'new-goal':goalEditor(null);break;
    case 'edit':startEdit(b.dataset.index);break;
    case 'choose-workout':chooseWorkout();break;
    case 'new-saved':editSavedWorkout();break;
    case 'save-day':editSavedWorkout(null,state.plans[selected]);break;
    case 'edit-saved':editSavedWorkout(b.dataset.id);break;
    case 'use-saved':assignWorkout(b.dataset.id);break;
    case 'remove-saved':removeSavedWorkout();break;
    case 'create-schedule':newSchedule();break;
    case 'import-ex':readEdit();showImport();break;
    case 'add-ex':readEdit();edit.exercises.push(makeExercise());editor(edit.exercises.length-1);break;
    case 'remove-ex':readEdit();edit.exercises.splice(Number(b.dataset.index),1);editor();break;
    case 'delete-plan':readEdit();ask('Delete workout?','This removes the scheduled workout for '+compactDate(selected)+'.','Delete workout',()=>{
      delete state.plans[selected];persist();closeSheet();render();
    },()=>editor());break;
    case 'delete-goal':ask('Delete goal?','Your logged workouts will stay in History.','Delete goal',()=>{
      state.goals=state.goals.filter(g=>g.id!==editingGoal);persist();closeSheet();render();
    },()=>goalEditor(editingGoal));break;
    case 'session':sessionView();break;
    case 'check':{
      const row=b.closest('.setrow'),draft=state.drafts[selected],s=draft.exercises[row.dataset.group].sets[row.dataset.set];
      if(!s.done&&!validRow(row))break;
      s.done=!s.done;persist();b.classList.toggle('done',s.done);b.setAttribute('aria-pressed',String(s.done));b.innerHTML=s.done?icon('check',19):'';
      $('#checked-count').textContent=qty(countChecked(draft),'set')+' logged';$('#error').textContent='';break;
    }
    case 'finish':{
      const draft=state.drafts[selected],checked=countChecked(draft);
      if(!checked){$('#error').textContent='Check off at least one completed set to finish.';break}
      const confirmedRows=Array.from(document.querySelectorAll('.setrow')).filter(r=>r.querySelector('.done'));
      if(!confirmedRows.every(validRow))break;
      const total=draft.exercises.reduce((sum,ex)=>sum+ex.sets.length,0);
      if(checked<total)ask('Finish this workout?','You checked off '+checked+' of '+qty(total,'set')+'. Only completed sets will count toward your goals.','Save workout',finishWorkout,sessionView);
      else finishWorkout();break;
    }
    case 'discard':ask('Discard session?','This clears the sets logged in this session. Your scheduled workout stays in your plan.','Discard session',()=>{
      delete state.drafts[selected];persist();closeSheet();render();
    },sessionView);break;
    case 'confirm':{const run=confirmAction.run;confirmAction=null;run();break}
    case 'cancel-confirm':goBack();break;
    case 'detail':detail(b.dataset.date||selected);break;
    case 'export-history':exportHistory();break;
  }
});
document.addEventListener('input',event=>{
  const row=event.target.closest('.setrow[data-set]');
  if(sheet!=='session'||!row)return;
  const set=state.drafts[selected].exercises[row.dataset.group].sets[row.dataset.set];
  set[event.target.dataset.field]=event.target.value;persist();
});
document.addEventListener('submit',event=>{
  event.preventDefault();
  if(event.target.id==='date-form'){setDay($('#jump-date').value);return}
  if(event.target.id==='plan-form'){
    readEdit();edit.title=edit.title.trim();
    if(!edit.title||!edit.exercises.length||edit.exercises.some(ex=>!ex.name.trim())){
      $('#error').textContent='Enter a workout name and at least one named exercise.';return;
    }
    const plan={title:edit.title,exercises:edit.exercises.map(ex=>makeExercise(ex.name.trim(),Number(ex.sets),Number(ex.reps),Number(ex.kg)))};
    if(edit.library){saveLibraryWorkout(plan);return}
    if(edit.schedule){saveSchedule(plan);return}
    const savedWorkout = state.workouts.find(w => w.id === edit.workoutId);
    if (savedWorkout) {
      plan.workoutId = savedWorkout.id;
      if (edit.updateLibrary) Object.assign(savedWorkout, {title:plan.title, exercises:clone(plan.exercises)});
    } else if (!state.plans[selected]) {
      plan.workoutId = rememberWorkout(state.workouts,plan).id;
    }
    state.plans[selected]=plan;
    persist();closeSheet();render();notify('Workout scheduled');return;
  }
  if(event.target.id==='goal-form'){
    const val=f=>$('[data-field="'+f+'"]').value;
    const name=val('name').trim();if(!name){$('#error').textContent='Enter a goal name.';return}
    const goal={id:editingGoal||'g'+Date.now().toString(36),name,metric:val('metric'),period:val('period'),target:Number(val('target'))};
    const index=state.goals.findIndex(g=>g.id===goal.id);
    if(index<0)state.goals.push(goal);else state.goals[index]=goal;
    persist();closeSheet();render();notify('Goal saved');
  }
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&goBack()){e.preventDefault();return}
  if(e.key!=='Tab'||!sheet)return;
  const nodes=Array.from($('#overlay').querySelectorAll('input,select,button,textarea')).filter(el=>!el.disabled&&el.getClientRects().length);
  if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes[nodes.length-1].focus()}
  else if(!e.shiftKey&&document.activeElement===nodes[nodes.length-1]){e.preventDefault();nodes[0].focus()}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!sheet)render()});
$('#calendar').innerHTML=icon('calendar',20);render();
