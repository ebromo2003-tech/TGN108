const storageKey = 'tgn108-study-v1';
const assessments = [...papers, practice];
const examIndex = new Map(assessments.map(paper => [paper.id, flatten(paper)]));
const priorPractice = examIndex.get('practice').map(item => {
  const old = previousPracticeItems[item.number];
  return old ? {...old, id:item.id, number:item.number, group:item.group} : item;
});
const focusedPaper = {id:'focus',name:'تدريب مركّز'};
const paperById = id => id === 'focus' ? focusedPaper : assessments.find(item => item.id === id);
function questionsFor(paper, record) {
  if (paper === 'focus') {
    const ids = new Set(Array.isArray(record?.questionIds) ? record.questionIds : []);
    return examIndex.get('practice').filter(item => ids.has(item.id));
  }
  return paper === 'practice' && record && record.version !== 2 ? priorPractice : examIndex.get(paper);
}
const lessonIndex = new Map(lessons.map(item => [item.id, item]));
const newProgress = () => ({completed: [], visited: [], last: '', drafts: {}, history: [], dismissed: [], badges: []});
const validRecord = value => value && typeof value === 'object' && !Array.isArray(value);
const roundMarks = number => Math.round(number * 100) / 100;

function normalizeAnswer(value) {
  return String(value ?? '').normalize('NFC').replace(/\r\n?/g, '\n')
    .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
    .split('\n').map(line => line.trimEnd()).join('\n').trim();
}

function scoreQuestion(item, response) {
  if (item.fields) {
    const raw = item.fields.reduce((sum, field, index) => (
      [field.word, ...(field.alternatives ?? [])].includes(normalizeAnswer(response?.[index]))
        ? sum + field.points : sum
    ), 0);
    return raw * item.marks / item.fields.reduce((sum, field) => sum + field.points, 0);
  }
  const answer = normalizeAnswer(response);
  if (!answer) return 0;
  if ((item.accepted ?? [item.answer]).map(normalizeAnswer).includes(answer)) return item.marks;
  if (item.accepted && /[أ-ي]/.test(item.answer)) {
    const plain = value => value.replace(/[\u064b-\u065fـ]/g, '').replace(/\s+/g,' ');
    if (item.accepted.some(value => plain(value) === plain(answer))) return item.marks;
  }
  if (item.partial?.includes(answer)) return 1;
  if (item.extraLinePartial) {
    const lines = answer.split('\n').map(line => line.trim());
    if (lines.length === 3 && lines.every(line => /^\d+$/.test(line)) && lines.includes('14') && lines.indexOf('14') < lines.lastIndexOf('15')) return 1;
  }
  return 0;
}

const responded = (item, response) => item.fields
  ? Array.isArray(response) && item.fields.every((_, index) => Boolean(normalizeAnswer(response[index])))
  : Boolean(normalizeAnswer(response));

function cleanAnswers(questions, value) {
  if (!validRecord(value)) return {};
  return Object.fromEntries(questions.flatMap(item => {
    const response = value[item.id];
    if (item.fields && Array.isArray(response)) {
      return [[item.id, item.fields.map((_, index) => typeof response[index] === 'string' ? response[index].slice(0, 160) : '')]];
    }
    if (!item.fields && typeof response === 'string' && (!item.options || item.options.includes(response))) {
      return [[item.id, response.slice(0, 1000)]];
    }
    return [];
  }));
}

function cleanProgress(value) {
  const progress = newProgress();
  if (!validRecord(value)) return progress;
  if (Array.isArray(value.completed)) progress.completed = [...new Set(value.completed.filter(id => lessonIndex.has(id)))];
  if (lessonIndex.has(value.last)) progress.last = value.last;
  progress.visited = [...new Set([...(Array.isArray(value.visited) ? value.visited : []),progress.last,...progress.completed].filter(id => lessonIndex.has(id)))];
  if (Array.isArray(value.badges)) progress.badges = [...new Set(value.badges.filter(n=>Number.isInteger(n)&&n>=0&&n<7))];
  if (Array.isArray(value.dismissed)) progress.dismissed = ['community','lessons'].filter(key => value.dismissed.includes(key));
  if (validRecord(value.drafts)) {
    for (const paper of [...examIndex.keys(),'focus']) {
      const draft = value.drafts[paper];
      if (!validRecord(draft)) continue;
      const questions = questionsFor(paper, draft);
      if (!questions.length) continue;
      progress.drafts[paper] = {
        ...(paper==='focus'?{questionIds:questions.map(item=>item.id)}:{}),
        version: draft.version === 2 ? 2 : 1,
        answers: cleanAnswers(questions, draft.answers),
        flags: Array.isArray(draft.flags) ? [...new Set(draft.flags.filter(id => questions.some(item => item.id === id)))] : [],
        position: Number.isInteger(draft.position) ? Math.max(1, Math.min(questions.length, draft.position)) : 1,
      };
    }
  }
  if (Array.isArray(value.history)) {
    const ids = new Set();
    for (const attempt of value.history.slice(0, 60)) {
      if (!validRecord(attempt) || !paperById(attempt.paper) || typeof attempt.id !== 'string' ||
          !/^[a-z0-9-]{1,64}$/.test(attempt.id) || ids.has(attempt.id) || !Number.isFinite(Date.parse(attempt.date))) continue;
      const questions = questionsFor(attempt.paper,attempt);
      if(!questions.length) continue;
      ids.add(attempt.id);
      progress.history.push({id: attempt.id, date: attempt.date, paper: attempt.paper, version:attempt.version === 2 ? 2 : 1,
        ...(attempt.paper==='focus'?{questionIds:questions.map(item=>item.id)}:{}),
        answers: cleanAnswers(questions, attempt.answers)});
    }
  }
  return progress;
}

function summarize(questions, answers) {
  const topics = new Map();
  const items = questions.map(item => {
    const response = answers[item.id];
    const points = scoreQuestion(item, response);
    const topic = topics.get(item.lessonId) ?? {points: 0, max: 0};
    topic.points += points;
    topic.max += item.marks;
    topics.set(item.lessonId, topic);
    return {item, response, points};
  });
  const max = totalMarks(questions);
  const points = items.reduce((sum, item) => sum + item.points, 0);
  return {items, points: roundMarks(points), max, percent: Math.round(points * 100 / max), topics};
}

// Keep a separate draft for targeted practice. It never replaces a full paper.
function practiceForTopics(ids) {
  const topics = new Set(ids);
  return examIndex.get('practice').filter(q => topics.has(q.lessonId)).map(q => q.id);
}
function earnedBadges(state) {
  const earned = new Set(state.badges);
  const completed = new Set(state.completed);
  if (completed.size) earned.add(0);
  if (units.some(([unit])=>coreLessons.filter(l=>l.unit===unit).every(l=>completed.has(l.id)))) earned.add(1);
  if (coreLessons.every(l=>completed.has(l.id))) earned.add(2);
  const later = new Map();
  for (const record of state.history) {
    if (record.paper==='focus') continue;
    const questions=questionsFor(record.paper,record);
    const result=summarize(questions,record.answers);
    if (record.paper==='practice') earned.add(4);
    else if (questions.every(q=>responded(q,record.answers[q.id]))) earned.add(3);
    if (result.points >= result.max*.8) earned.add(5);
    if (later.get(record.paper)>result.points) earned.add(6);
    later.set(record.paper,result.points);
  }
  return [...earned];
}
