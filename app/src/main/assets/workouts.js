'use strict';

function sameWorkout(a, b) {
  return a.title === b.title && JSON.stringify(a.exercises) === JSON.stringify(b.exercises);
}

function rememberWorkout(library, plan) {
  const existing = library.find(workout => sameWorkout(workout, plan));
  if (existing) return existing;
  const id = Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
  const workout = {id, title:plan.title, exercises:clone(plan.exercises)};
  library.push(workout);
  return workout;
}

function linkLegacyPlans(plans, library) {
  for (const plan of Object.values(plans)) {
    if (plan.workoutId) continue;
    const named = library.filter(workout => workout.title === plan.title);
    const exact = named.filter(workout => sameWorkout(workout, plan));
    const matches = exact.length ? exact : named;
    if (matches.length === 1) plan.workoutId = matches[0].id;
  }
}

function workoutList(action) {
  if (!state.workouts.length) return '<p class="empty">Save your first workout to choose it on any training day.</p>';
  return '<div class="history-list">' + state.workouts.map(workout => {
    const summary = workout.exercises.map(ex => ex.name+' '+ex.sets+'×'+ex.reps+(ex.kg?' · '+ex.kg+' kg':'')).join(', ');
    return `<button class="entry" data-action="${action}" data-id="${esc(workout.id)}"><div class="between"><div class="grow"><h3>${esc(workout.title)}</h3><p class="sub">${esc(summary)}</p></div>${icon('right',17)}</div></button>`;
  }).join('') + '</div>';
}

function workoutsView() {
  const plan = state.plans[selected];
  const saveDay = plan && !state.workouts.some(w => sameWorkout(w, plan)) ?
    btn('save-day','Save '+compactDate(selected)+' workout to library','secondary wide') : '';
  return pageHead('Library','Saved workouts') + btn('new-saved','Create workout','primary wide','plus') +
    saveDay + section('My workouts') + workoutList('edit-saved');
}

function chooseWorkout() {
  openSheet('choose-workout','Choose workout',`<p class="session-meta sub">${fullDate(selected)}</p>`+
    workoutList('use-saved')+btn('new-saved','Create workout','secondary wide','plus'));
}

function editSavedWorkout(id, dayPlan) {
  const workout = id ? state.workouts.find(w => w.id === id) : dayPlan;
  edit = {title:workout ? workout.title : '', exercises:workout ? clone(workout.exercises) : [makeExercise()],
    id, library:true, fromPicker:sheet==='choose-workout'};
  editor();
}

function saveLibraryWorkout(plan) {
  if (edit.id) {
    const workout = state.workouts.find(w => w.id === edit.id);
    Object.assign(workout, plan);
  } else rememberWorkout(state.workouts, plan);
  persist();
  closeSheet();
  render();
  if (edit.fromPicker) chooseWorkout();
  notify('Workout saved to library');
}

function removeSavedWorkout() {
  readEdit();
  ask('Remove saved workout?', 'Remove this routine from your library? Scheduled days and logs will stay on your calendar.', 'Remove', () => {
    state.workouts = state.workouts.filter(w => w.id !== edit.id);
    persist(); closeSheet(); render(); notify('Workout removed from library');
  }, () => editor());
}

function assignWorkout(id) {
  const workout = state.workouts.find(w => w.id === id);
  if (!workout || state.drafts[selected] || state.logs[selected]) return;
  const plan = state.plans[selected];
  function assign() {
    state.plans[selected] = {workoutId:id, title:workout.title, exercises:clone(workout.exercises)};
    persist(); closeSheet(); render(); notify('Workout selected for '+compactDate(selected));
  }
  if (plan && !sameWorkout(plan,workout)) {
    ask('Replace workout?', 'Replace '+plan.title+' on '+compactDate(selected)+' with '+workout.title+'?', 'Replace workout', assign, chooseWorkout);
  } else assign();
}
