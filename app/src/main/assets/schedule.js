'use strict';

const weekdayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function newSchedule() {
  let date = selected;
  while (state.plans[date] || state.logs[date] || state.drafts[date]) date = addDays(date, 1);
  edit = {
    title: '', exercises: [makeExercise()],
    schedule: {date, weekly: false, weeks: 4, days: [(dayObj(date).getDay() + 6) % 7]}
  };
  editor();
}

function scheduleFields(schedule) {
  const days = weekdayLabels.map((day, i) =>
    `<label><input type="checkbox" name="weekday" value="${i}" ${schedule.days.includes(i) ? 'checked' : ''}><span>${day}</span></label>`
  ).join('');
  return `<label>Start date<input type="date" id="schedule-date" required min="1900-01-01" max="9998-12-31" value="${esc(schedule.date)}"></label>
    <label>Repeat<select id="schedule-repeat"><option value="once">Once</option><option value="weekly" ${schedule.weekly ? 'selected' : ''}>Weekly</option></select></label>
    <fieldset id="repeat-fields" ${schedule.weekly ? '' : 'disabled hidden'}><legend>Workout days</legend><div class="weekdays">${days}</div>
    <label>Number of weeks<input id="schedule-weeks" type="number" inputmode="numeric" min="1" max="52" required value="${esc(schedule.weeks)}"></label></fieldset>`;
}

function saveSchedule(plan) {
  const schedule = edit.schedule;
  const dates = [];
  if (schedule.weekly && !schedule.days.length) {
    $('#error').textContent = 'Choose at least one workout day.';
    return;
  }
  const span = schedule.weekly ? Number(schedule.weeks) * 7 : 1;
  for (let offset = 0; offset < span; offset++) {
    const date = addDays(schedule.date, offset);
    const weekday = (dayObj(date).getDay() + 6) % 7;
    if (!schedule.weekly || schedule.days.includes(weekday)) dates.push(date);
  }
  const conflict = dates.find(date => state.plans[date] || state.drafts[date] || state.logs[date]);
  if (conflict) {
    $('#error').textContent = fullDate(conflict) + ' already has a workout. Choose another start date or workout day.';
    return;
  }
  const newPlans = Object.assign({}, state.plans);
  const workouts = state.workouts.slice();
  plan.workoutId = rememberWorkout(workouts,plan).id;
  for (const date of dates) newPlans[date] = clone(plan);
  const next = Object.assign({}, state, {plans: newPlans, workouts});
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    $('#error').textContent = 'Device storage is full. Try fewer weeks or exercises.';
    return;
  }
  state = next;
  setDay(dates[0]);
  notify(qty(dates.length, 'workout') + ' scheduled');
}

function showImport() {
  openSheet('import', 'Import exercises', `<form id="import-form">
    <label>Choose a CSV or text file<input id="exercise-file" type="file" accept=".csv,.txt,.tsv,text/*"></label>
    <label>Or paste exercises<textarea id="exercise-rows" rows="6" placeholder="Goblet squat,3,10,12.5&#10;Push-up,3,8,0"></textarea></label>
    <p class="hint">One exercise per line. Use name, sets, reps, kg, or paste columns from a spreadsheet. A name alone defaults to 3 sets of 10 at 0 kg.</p>
    <div class="actions">${btn('close', 'Back', 'secondary')}<button class="primary">Add to workout</button></div></form>`);
}

// Each exercise occupies one row. Quoted cells may contain delimiters and doubled quotes.
function splitExerciseRow(line, delimiter) {
  const cells = [];
  let cell = '', quoted = false, closed = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (line[i + 1] === '"') { cell += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (c === delimiter) {
      cells.push(cell.trim()); cell = ''; closed = false;
    } else if (!closed && c === '"' && !cell.trim()) {
      cell = ''; quoted = true;
    } else if (c === '"' || (closed && c.trim())) {
      throw new Error('Check the quotation marks.');
    } else cell += c;
  }
  if (quoted) throw new Error('Close the quoted field.');
  cells.push(cell.trim());
  return cells;
}

function parseExercises(input) {
  const lines = input.replace(/^\uFEFF/, '').split(/\r\n?|\n/);
  const first = lines.find(line => line.trim());
  if (!first) throw new Error('Choose a file or paste at least one exercise.');
  const delimiter = first.includes('\t') ? '\t' : ',';
  const result = [];
  let firstRow = true;
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue;
    try {
      const cells = splitExerciseRow(line, delimiter);
      const header = cells.map(cell => cell.toLowerCase());
      if (firstRow && ['exercise', 'exercise name', 'name'].includes(header[0]) && header[1] === 'sets') {
        if (header.length > 4 || (header.length >= 3 && header[2] !== 'reps') ||
            (header.length === 4 && !['kg', 'load (kg)', 'weight (kg)', 'weight', 'load'].includes(header[3]))) {
          throw new Error('Use the column order name, sets, reps, kg.');
        }
        firstRow = false;
        continue;
      }
      firstRow = false;
      const [name, sets, reps, kg] = cells;
      if (cells.length > 4) throw new Error('Use up to four columns. Put names containing commas in double quotes.');
      if (!name || name.length > 60) throw new Error('Enter an exercise name of 1 to 60 characters.');
      function number(raw, fallback, pattern, min, max, message) {
        if (!raw) return fallback;
        if (!pattern.test(raw) || Number(raw) < min || Number(raw) > max) throw new Error(message);
        return Number(raw);
      }
      result.push(makeExercise(name,
        number(sets, 3, /^\d+$/, 1, 50, 'Sets must be a whole number from 1 to 50.'),
        number(reps, 10, /^\d+$/, 1, 999, 'Reps must be a whole number from 1 to 999.'),
        number(kg, 0, /^(?:\d+(?:\.\d)?|\.\d)$/, 0, 9999, 'Load must be 0 to 9999 kg, with at most one decimal place.')));
    } catch (error) {
      throw new Error('Row ' + (index + 1) + ': ' + error.message);
    }
  }
  if (!result.length) throw new Error('Add an exercise below the header.');
  return result;
}

document.addEventListener('change', event => {
  if (event.target.id === 'schedule-repeat') {
    const weekly = event.target.value === 'weekly';
    $('#repeat-fields').disabled = !weekly;
    $('#repeat-fields').hidden = !weekly;
  }
  if (event.target.id !== 'exercise-file') return;
  const file = event.target.files[0];
  if (!file) return;
  const area = $('#exercise-rows'), submit = $('#import-form .primary');
  const reader = new FileReader();
  const current = () => area.isConnected && event.target.files[0] === file;
  submit.disabled = true;
  reader.onload = () => {
    if (!current()) return;
    area.value = reader.result;
    $('#error').textContent = '';
    submit.disabled = false;
  };
  reader.onerror = () => {
    if (!current()) return;
    $('#error').textContent = 'Could not read the file. Choose it again or paste the rows.';
    submit.disabled = false;
  };
  reader.readAsText(file);
});

document.addEventListener('submit', event => {
  if (event.target.id !== 'import-form') return;
  event.preventDefault();
  let rows;
  try { rows = parseExercises($('#exercise-rows').value); }
  catch (error) { $('#error').textContent = error.message; return; }
  const firstExercise = edit.exercises[0];
  if (edit.exercises.length === 1 && !firstExercise.name.trim() &&
      Number(firstExercise.sets) === 3 && Number(firstExercise.reps) === 10 && Number(firstExercise.kg) === 0) edit.exercises = [];
  edit.exercises = edit.exercises.concat(rows);
  editor();
  notify(qty(rows.length, 'exercise') + ' added');
});
