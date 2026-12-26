const main = document.getElementById('main');
const nav = document.getElementById('navigation');
const menu = document.querySelector('.menu-toggle');
const dialog = document.getElementById('confirm-dialog');
const storageMessage = document.getElementById('storage-message');
function storageStatus(warning = '') {
  storageMessage.parentElement.classList.toggle('storage-warning', Boolean(warning));
  const message = warning || 'تقدّمك محفوظ على هذا الجهاز.';
  if (storageMessage.textContent !== message) storageMessage.textContent = message;
}
let progress = newProgress();
try {
  progress = cleanProgress(JSON.parse(localStorage.getItem(storageKey)));
} catch (error) {
  storageStatus(error instanceof SyntaxError
    ? 'تعذّرت قراءة التقدّم السابق. يمكنك البدء من جديد.'
    : 'التخزين غير متاح. يبقى تقدّمك محفوظًا أثناء فتح الصفحة.');
}

const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
}[char]));
const rich = value => formatLessonText(value, escapeHTML);
const digits = value => escapeHTML(value).padStart(2, '0');
const bookURL = 'TGN%20108.pdf';
const workbookURL = 'TGN%20108%20-%20Practice.pdf';
const communityURL = 'https://chat.whatsapp.com/J7XzjPqa9M46z1OTnnagK7';
const lessonLink = id => '#lesson/' + id;
const questionLink = (id, position) => '#paper/' + id + '/' + position;
const cleanPath = path => path.split('/').map(encodeURIComponent).join('/');
const link = (href, label, style = 'soft', arrow = '←') =>
  `<a class="button button-${style}" href="${escapeHTML(href)}">${escapeHTML(label)}${arrow ? `<span class="button-arrow" aria-hidden="true">${arrow}</span>` : ''}</a>`;
const crumb = (where, label) => `<a class="back-link" href="${where}">→ ${label}</a>`;
const codeBlock = (code, label = 'Python') => code
  ? `<figure class="code"><figcaption><i aria-hidden="true"></i><button type="button" data-copy>نسخ الكود</button><span>${escapeHTML(label)}</span></figcaption><pre tabindex="0" dir="ltr"><code>${pythonMarkup(code)}</code></pre></figure>` : '';
const output = text => /[\u0600-\u06ff]/.test(text)
  ? `<pre class="output output-ar" tabindex="0" dir="rtl">${escapeHTML(text)}</pre>`
  : `<pre class="output" tabindex="0" dir="ltr">${escapeHTML(text)}</pre>`;
const save = () => {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
    storageStatus();
  } catch {
    storageStatus('التخزين غير متاح. يبقى تقدّمك محفوظًا أثناء فتح الصفحة.');
  }
};
const firstPending = () => coreLessons.find(item => !progress.completed.includes(item.id));
const continueLesson = () => progress.last && !supportIds.has(progress.last) && !progress.completed.includes(progress.last)
  ? progress.last : firstPending()?.id ?? coreLessons[0].id;
const startLink = () => firstPending() ? lessonLink(continueLesson()) : '#practice';
const startLabel = () => !firstPending() ? 'اختبر فهمك' : progress.last || progress.completed.length ? 'تابع التعلّم' : 'ابدأ التعلّم';
const unitState = id => {
  const list = coreLessons.filter(item => item.unit === id);
  return {list, completed: list.filter(item => progress.completed.includes(item.id)).length};
};

function progressPanel() {
  const count = coreLessons.filter(item => progress.completed.includes(item.id)).length;
  const percent = Math.round(count * 100 / coreLessons.length);
  const path = units.map(([id, , short], index) => {
    const {list, completed} = unitState(id);
    const state = completed === list.length ? 'unit-complete' : firstPending()?.unit === id ? 'unit-current' : '';
    return `<a class="${state}" href="#catalog/${id}" ${state==='unit-current'?'aria-current="step"':''} title="${units[index][1]} · ${completed} من ${list.length}" aria-label="${short}، ${completed} من ${list.length}"><b>${state === 'unit-complete' ? '✓' : index + 1}</b><span>${short}</span></a>`;
  }).join('');
  return `<div class="progress-panel">
    <p>تقدّمك في المقرر</p>
    <div class="progress-pill" role="progressbar" aria-label="تقدّمك في المقرر" aria-valuenow="${count}" aria-valuemax="${coreLessons.length}">
      <i class="liquid" style="width:${percent}%" aria-hidden="true"></i>
      <span><strong>${count}</strong> من ${coreLessons.length} درسًا</span><bdi>${percent}%</bdi>
    </div>
    <div class="progress-path">${path}</div>
    ${link(startLink(), firstPending() ? lessonIndex.get(continueLesson()).title : 'اختبر فهمك','outline')}
  </div>`;
}

function sectionHead(kicker, title, description = '') {
  return `<header class="section-head"><p class="eyebrow">${kicker}</p><h1>${title}</h1>${description ? `<p class="lead">${description}</p>` : ''}</header>`;
}

function catalogRows(expanded = '', all = false) {
  return units.map(([id, name, , description], index) => {
    const {list, completed} = unitState(id);
    return `<details class="unit-row" id="unit-${id}" ${all || expanded === id ? 'open' : ''}>
      <summary><span class="row-number">${digits(index + 1)}</span><span class="row-title"><strong>${name}</strong><small>${description}</small></span>
      <span class="row-status">${completed === list.length ? '✓ مكتمل' : completed ? 'قيد المراجعة' : 'لم يبدأ'} <bdi>${completed} / ${list.length}</bdi><progress max="${list.length}" value="${completed}" aria-label="تقدم الوحدة"></progress></span><span class="row-toggle" aria-hidden="true">↓</span></summary>
      <div class="unit-lessons">${list.map(item => `<a href="${lessonLink(item.id)}"><span>${escapeHTML(item.title)}</span><small>${progress.completed.includes(item.id) ? 'مكتمل' : 'افتح الدرس'} <span aria-hidden="true">←</span></small></a>`).join('')}</div>
    </details>`;
  }).join('');
}

function awards() {
  const badges = units.map(([id, name]) => {
    const {list, completed} = unitState(id);
    return [name, list.length === completed];
  });
  badges.push(['أول محاولة', progress.history.length > 0]);
  return `<details class="awards"><summary>إنجازاتك في المراجعة <bdi>${badges.filter(([,done]) => done).length} / ${badges.length}</bdi></summary>
    <ul>${badges.map(([name, done]) => `<li class="${done ? 'earned' : ''}"><span>${done ? '✓' : '○'}</span> ${name}</li>`).join('')}</ul></details>`;
}

let invitesShown = false;
let clearInvites = () => {};
function invites() {
  if (invitesShown || innerHeight < 500) return '';
  const cards = [
    ['lessons','#lessons','الشروح التفاعلية','تصفّح الدروس','<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M8 5 19 12 8 19Z"/></svg>'],
    ['community',communityURL,'مجتمع تقن','انضم عبر واتساب','<img src="brand/whatsapp.svg" width="28" height="28" alt="">'],
  ];
  return `<aside class="invites" hidden aria-label="روابط سريعة">${cards.filter(([id]) => !progress.dismissed.includes(id))
    .map(([id,url,title,description,symbol]) => `<div><a href="${url}" ${id === 'community' ? 'target="_blank" rel="noopener"' : ''}>
    <span aria-hidden="true">${symbol}</span><strong>${title}</strong><small>${description} <b aria-hidden="true">↗</b></small></a>
    <button type="button" data-dismiss="${id}" aria-label="إخفاء إشعار ${title}"><svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">
    <circle cx="20" cy="20" r="15" stroke="#deebe3"/><circle class="countdown" cx="20" cy="20" r="15" pathLength="100" stroke-dasharray="100" stroke="#26967f" transform="rotate(-90 20 20)"/>
    <path stroke="currentColor" stroke-width="1.5" d="M16 16 24 24M24 16 16 24"/></svg></button></div>`).join('')}</aside>`;
}

function scheduleInvites() {
  const stack = document.querySelector('.invites');
  if (!stack?.childElementCount) return;
  const events = new AbortController();
  const options = {signal:events.signal};
  const show = setTimeout(() => {
    if (document.hidden || dialog.open || nav.hasAttribute('data-open') || window.scrollY > 60) return clearInvites();
    invitesShown = true;
    stack.hidden = false;
  }, 350);
  const expiry = setTimeout(() => {
    if (stack.matches(':focus-within,:hover')) {
      const leave = () => { if (!stack.matches(':focus-within,:hover')) clearInvites(); };
      stack.addEventListener('pointerleave',leave,options);
      stack.addEventListener('focusout',()=>queueMicrotask(leave),options);
    } else clearInvites();
  }, 24350);
  clearInvites = () => {
    clearTimeout(show);
    clearTimeout(expiry);
    events.abort();
    if (stack.contains(document.activeElement)) document.querySelector('.brand').focus({preventScroll:true});
    stack.remove();
    clearInvites = () => {};
  };
  document.addEventListener('visibilitychange', () => {if (document.hidden) clearInvites();},options);
  window.addEventListener('scroll', () => {if (scrollY > 60) clearInvites();},options);
  document.addEventListener('keydown',event=>{if(event.key==='Escape') clearInvites();},options);
  document.addEventListener('pointerdown',event=>{if (!stack.contains(event.target)) clearInvites();},options);
  stack.addEventListener('click',event=>{ if(event.target.closest('a')) setTimeout(clearInvites,0); },options);
}

function home() {
  const questions = examIndex.get(practice.id);
  const draft = progress.drafts.practice;
  return `<section class="hero" aria-labelledby="hero-title">
    <div class="hero-inner">
      <div class="hero-copy">
        <div class="hero-mark"><img src="brand/symbol.webp" alt="" width="62" height="73"><span>البرمجة بلغة البايثون</span></div>
        <div class="course-mark"><h1 id="hero-title">تقن <bdi>108</bdi></h1></div>
        <p class="hero-subtitle">مذكرة المقرر الشاملة</p>
        <div class="brand-bars" aria-hidden="true"><i></i><i></i><i></i></div>
        <p class="credit">إعداد: إبراهيم علي</p>
        <p class="country">مملكة البحرين <span class="flag-bh" aria-hidden="true"></span></p>
        <div class="actions">${link(startLink(),startLabel(),'yellow')}${link('#catalog','استكشف المحتوى','soft','↓')}</div>
      </div>
      <div class="hero-progress">${progressPanel()}</div>
    </div>
  </section>
  ${invites()}
  <section class="section home-section" aria-labelledby="course-heading">
    <div class="section-head"><p class="eyebrow">01 / المقرر</p><h2 id="course-heading">الفهرس.</h2><p class="lead">اختر وحدة وجرّب أمثلتها، ثم حلّ أسئلتها من الامتحانين.</p></div>
    <div class="catalog course-catalog">${catalogRows()}</div>
    ${awards()}
  </section>
  <section class="teaser section" aria-labelledby="teaser-title">
    <div><p class="eyebrow">جرّب قبل ما تبدأ</p><h2 id="teaser-title">أين تتوقف الحلقة؟</h2><p>نفس القيم، ومخرجات مختلفة عند تغيير أمر واحد.</p>${link('#lesson/loop-control','افهم الفرق بالتجربة','yellow')}</div>
    ${loopDemo()}
  </section>
  <section class="exam-banner" aria-labelledby="exam-heading"><div class="section split">
    <div><p class="eyebrow">02 / الامتحانات السابقة</p><h2 id="exam-heading">جرّب تحلّها<br>قبل ما تشوف الحل.</h2><p>ورقتان من العام الدراسي 2025/2026 مع شرح طريقة الحل بعد التسليم.</p>${link('#exams','افتح أوراق الأسئلة','yellow')}</div>
    <div class="banner-metric"><bdi>48</bdi><span>جزءًا من ورقتَي الامتحان</span></div>
  </div></section>
  <section class="practice-strip" aria-labelledby="practice-heading">
    <div class="section quick-grid">
      <div class="quick-practice">
        <p class="eyebrow">اختبار تجريبي</p>
        <h2 id="practice-heading">اختبر فهمك</h2>
        <p><bdi>${questions.length}</bdi> سؤالًا · <bdi>${totalMarks(questions)}</bdi> درجة</p>
        ${link(draft ? questionLink(practice.id,draft.position) : '#practice',draft ? 'أكمل الاختبار' : 'ابدأ الاختبار','yellow')}
      </div>
      <figure class="book-reference">
        <div class="book-thumb"><img src="brand/book-cover.webp" width="222" height="315" loading="lazy" alt="غلاف مذكرة تقن 108"></div>
        <figcaption>
          <strong>المذكرة الأصلية</strong>
          <a class="button button-soft" href="${bookURL}" target="_blank" rel="noopener" aria-label="افتح المرجع مع الحلول في تبويب جديد">افتح المرجع <span aria-hidden="true">↗</span></a>
          <a class="workbook-link" href="${workbookURL}" target="_blank" rel="noopener" aria-label="نسخة التدريب بدون حلول في تبويب جديد">نسخة التدريب <span aria-hidden="true">↗</span></a>
        </figcaption>
      </figure>
    </div>
  </section>`;
}

function loopDemo() {
  return `<div class="teaser-demo" data-mode="break">
    <p>عند الحرف <bdi>c</bdi>، أيّ أمر ستستخدم؟</p>
    <div class="letter-run" dir="ltr" aria-hidden="true"><span>a</span><span>c</span><span>w</span><span>a</span></div>
    <div class="segmented" role="group" aria-label="أمر التحكم"><button type="button" data-demo="break" aria-pressed="true"><bdi>break</bdi></button><button type="button" data-demo="continue" aria-pressed="false"><bdi>continue</bdi></button></div>
    <div id="demo-output" aria-live="polite">${demoContent('break')}</div>
  </div>`;
}
function demoContent(mode) {
  return output(mode === 'break' ? 'a' : 'a\nw\na') +
    `<p>${mode === 'break' ? 'تخرج الحلقة عند c وتبقى a الأولى.' : 'تتخطّى الحلقة c وتتابع طباعة بقية الحروف.'}</p>`;
}

function catalog(expanded, all) {
  return `<div class="section subpage course-index">
    <div class="catalog-layout">${sectionHead('تقن 108 / المقرر', all ? 'شروح المقرر.' : 'خذها فكرة، فكرة.', 'اختر درسًا من وحدات المقرر. اختبر فهمك آخر كل درس لمتابعة تقدّمك.')}<aside>${progressPanel()}</aside></div>
    <div class="catalog course-catalog">${catalogRows(expanded, all)}</div>
    <details class="related panel" ${expanded === 'support' ? 'open' : ''}><summary>مراجعة إضافية عند الحاجة</summary>
      <div class="unit-lessons">${supportLessons.map(item => `<a href="${lessonLink(item.id)}">${item.title}<small>افتح الشرح ←</small></a>`).join('')}</div></details>
  </div>`;
}

const flowVisual = `<figure class="flow-visual" aria-label="خريطة قرار النجاح" data-branch="yes">
  <figcaption data-lab="flow"><label>غيّر الدرجة <input type="number" min="0" max="100" step="any" value="50"></label></figcaption>
  <span class="flow-terminal">ابدأ</span><i aria-hidden="true">↓</i><span class="flow-io">اقرأ الدرجة</span><i aria-hidden="true">↓</i>
  <strong class="flow-decision"><bdi dir="ltr">score &gt;= 50?</bdi></strong>
  <div class="flow-branches"><div><small>نعم ↓</small><span class="flow-io">اطبع Pass</span></div><div><small>لا ↓</small><span class="flow-io">اطبع Try again</span></div></div>
  <i aria-hidden="true">↓</i><span class="flow-terminal">انتهِ</span>
  <p class="lab-result" id="lab-result" role="status">عند 50 يتحقّق الشرط لأن المساواة مقبولة. يُطبع Pass.</p>
</figure>`;

function learningLab(id) {
  if (id === 'loop-control') return `<details class="related panel"><summary>جرّب تغيير أمر الحلقة</summary>${loopDemo()}</details>`;
  if (id === 'multi-if') return `<section class="panel learning-lab"><h2>غيّر الدرجة والغياب</h2>
    <p>جرّب قيمة تقع عند الحد ولاحظ أي فرع يعمل، مثل 85 أو 3.</p>
    <div class="lab-controls" data-lab="decision"><label>درجة الأعمال<input type="number" min="0" max="100" step="any" value="85"></label>
    <label>عدد الغيابات<input type="number" min="0" max="100" step="1" value="3"></label></div>
    <p class="lab-result" id="lab-result" role="status">الفرع الثاني يعمل · يقدّم مشروعًا إضافيًا</p></section>`;
  if (id === 'for-loop' || id === 'random') return `<section class="panel learning-lab"><h2>${id === 'random' ? 'اكتشف القيم الممكنة' : 'ابنِ النطاق'}</h2>
    <p>غيّر البداية والنهاية والخطوة. الحد النهائي مستبعد في كلتا الحالتين.</p>
    <div class="lab-controls" data-lab="range"><label>البداية<input type="number" min="-99" max="99" step="1" value="5"></label>
    <label>النهاية المستبعدة<input type="number" min="-99" max="99" step="1" value="20"></label>
    <label>الخطوة<input type="number" min="-20" max="20" step="1" value="5"></label></div>
    <p class="lab-result" id="lab-result" role="status"><bdi dir="ltr">5, 10, 15</bdi></p></section>`;
  return '';
}

function updateLab(controls) {
  const inputs = [...controls.querySelectorAll('input')];
  const target = document.getElementById('lab-result');
  if (inputs.some(input => input.value === '' || !input.validity.valid)) {
    if(controls.dataset.lab==='flow') controls.parentElement.dataset.branch = '';
    target.textContent = 'أدخل قيمًا ضمن حدود الحقول.';
    return;
  }
  const [first, second, step] = inputs.map(input => input.valueAsNumber);
  if (controls.dataset.lab === 'flow') {
    controls.parentElement.dataset.branch = first>=50?'yes':'no';
    target.textContent = first === 50 ? 'عند 50 يتحقّق الشرط لأن المساواة مقبولة. يُطبع Pass.'
      : first>50 ? `الدرجة ${first} أكبر من 50. يُطبع Pass.` : `الدرجة ${first} أصغر من 50. يُطبع Try again.`;
    return;
  }
  if (controls.dataset.lab === 'decision') {
    target.textContent = first > 85 && second < 3 ? 'الفرع الأول يعمل · يجتاز'
      : first > 70 && second < 10 ? 'الفرع الثاني يعمل · يقدّم مشروعًا إضافيًا' : 'فرع else يعمل · لا يجتاز';
    return;
  }
  if (step === 0) {
    target.textContent = 'اختر خطوة غير صفرية. القيمة 0 تسبب ValueError.';
    return;
  }
  const values = [];
  for (let n = first; step > 0 ? n < second : n > second; n += step) values.push(n);
  target.innerHTML = values.length ? `<bdi dir="ltr">${values.join(', ')}</bdi>` : 'النطاق فارغ. غيّر اتجاه الخطوة أو الحدود.';
}

function lessonPage(item) {
  const [prompt, options] = item.check;
  const optional = supportIds.has(item.id);
  const path = optional ? supportLessons : coreLessons;
  const index = path.indexOf(item);
  const [,, short] = units.find(unit => unit[0] === item.unit);
  const peerLessons = optional ? supportLessons : unitState(item.unit).list;
  const connections = papers.flatMap(paper => examIndex.get(paper.id).flatMap((question, position) =>
    question.lessonId === item.id || moreQuestions[item.id]?.includes(question.id) ? [{paper, question, position}] : []));
  return `<article class="section subpage lesson-shell">
    <aside class="lesson-toc">
      ${crumb('#catalog/' + (optional ? 'support' : item.unit), 'فهرس المقرر')}
      <details ${matchMedia('(min-width:821px)').matches ? 'open' : ''}><summary>${optional ? 'مراجعة إضافية' : 'في هذه الوحدة'}</summary>
        <nav aria-label="دروس الوحدة">${peerLessons.map((peer, position) => `<a href="${lessonLink(peer.id)}" ${peer.id === item.id ? 'aria-current="page"' : ''}><bdi>${position + 1}</bdi> ${escapeHTML(peer.title)}</a>`).join('')}</nav>
      </details>
    </aside>
    <div class="lesson-page">
    ${sectionHead(optional ? 'مراجعة إضافية' : `${digits(index + 1)} / ${short}`, escapeHTML(item.title), escapeHTML(item.goal))}
    ${focusLine(item.id)}
    <nav class="lesson-steps" aria-label="أقسام الدرس">
      ${[['concept','افهم الفكرة'],['example','جرّب المثال'],['check','تحقّق من فهمك']].map(([key,text],i)=>`<button type="button" data-jump="${key}-heading" aria-controls="${key}-heading" ${i===0?'aria-current="step"':''}><b aria-hidden="true">${i+1}</b>${text}</button>`).join('')}
    </nav>
    <section aria-labelledby="concept-heading"><h2 id="concept-heading">افهم الفكرة</h2>
      ${item.id==='while-loop'?diagram('while-steps'):diagram(item.id)}
      <dl class="concept-grid">${item.concepts.slice(0,2).map(([title, text]) => `<div class="panel concept"><dt>${title}</dt><dd>${rich(text)}</dd></div>`).join('')}</dl>
      ${item.concepts.length > 2 ? `<details class="more"><summary>${item.concepts.slice(2).map(([title]) => escapeHTML(title)).join(' · ')}</summary>
        <dl>${item.concepts.slice(2).map(([title,text]) => `<div><dt>${title}</dt><dd>${rich(text)}</dd></div>`).join('')}</dl></details>` : ''}
    </section>
    ${item.id === 'flow' ? flowVisual : ''}
    <section class="lesson-example panel" aria-labelledby="example-heading">
      <h2 id="example-heading">${item.example ? 'جرّب المثال' : 'جرّب الموقف'}</h2>
      <div class="${item.example ? 'example-grid' : ''}">
        ${item.example ? `<div>${codeBlock(item.example.code)}${item.example.input ? `<p>المدخلات</p>${output(item.example.input.trimEnd())}` : ''}
        <details><summary>اكشف المخرجات</summary>${output(item.example.output)}</details></div>` : ''}
        <div class="walkthrough"><p>تتبّع المثال خطوة بخطوة</p>
          <div class="segmented trace-buttons" role="group" aria-label="خطوات التتبّع">${item.trace.map(([name], position) => `<button type="button" data-step="${position}" aria-pressed="${position === 0}">${escapeHTML(name)}</button>`).join('')}</div>
          <p class="step-content" id="step-content" aria-live="polite">${rich(item.trace[0][1])}</p>
        </div>
      </div>
    </section>
    ${item.id==='while-loop'?diagram(item.id):item.id==='for-loop'?diagram('loop-steps'):''}
    ${learningLab(item.id)}
    <aside class="exam-tip"><strong>${glyph('aim')} ${optional ? 'تذكّر' : 'في الامتحان'}</strong><p>${rich(item.tip)}</p></aside>
    <section class="panel lesson-check">
      <h2 id="check-heading">تأكّد من فهمك</h2>
      <form id="lesson-check" data-lesson="${item.id}">
        <fieldset><legend>${rich(prompt)}</legend>${options.map((option, position) => `<label class="choice"><input type="radio" name="lesson-choice" value="${position}" required><span>${rich(option)}</span></label>`).join('')}</fieldset>
        <button type="submit" class="button button-yellow">تحقّق من إجابتي</button>
        <p id="lesson-feedback" class="feedback" role="status">${progress.completed.includes(item.id) ? 'الدرس مكتمل.' : ''}</p>
      </form>
    </section>
    ${connections.length ? `<details class="panel related"><summary>حلّ أسئلة الامتحانات المرتبطة بهذا الدرس <span>(${connections.length})</span></summary><ul>${connections.map(({paper, question, position}) => `<li><a href="${questionLink(paper.id, position + 1)}">${paper.name} · ${question.group} <bdi>${question.number}</bdi> · ص ${question.page}</a></li>`).join('')}</ul></details>` : ''}
    <details class="panel related"><summary>مصادر الدرس</summary><ul>${item.sources.map(n => `<li><a href="Subject%20matiral/${encodeURIComponent(sourceFiles[n - 1])}">المصدر ${n} · <bdi>${escapeHTML(sourceFiles[n - 1])}</bdi></a></li>`).join('')}</ul></details>
    <div class="lesson-nav actions">${index > 0 ? link(lessonLink(path[index - 1].id),'الدرس السابق','outline','→') : ''}${index + 1 < path.length ? link(lessonLink(path[index + 1].id),'الدرس التالي','yellow') : link('#exams','حلّ امتحانًا','yellow')}</div>
    </div>
  </article>`;
}

function practicePage() {
  const questions = examIndex.get(practice.id);
  const draft = progress.drafts.practice;
  return `<section class="section subpage practice-landing">
    ${sectionHead('تقن 108 / اختبر', 'الاختبار التجريبي', `${questions.length} سؤالًا · ${totalMarks(questions)} درجة`)}
    <p>اختبر فهمك، ثم ارجع إلى الدروس التي تحتاج إلى مراجعتها.</p>
    <div class="actions">${link(questionLink(practice.id,draft?.position ?? 1),draft ? 'استأنف الاختبار' : 'ابدأ الاختبار','yellow')}</div>
    <div class="panel practice-instructions"><h2>تعليمات الاختبار</h2>
      <ul><li><strong>راجع قبل التسليم</strong><span>عدّل إجاباتك وعلّم الأسئلة للرجوع إليها.</span></li>
      <li><strong>الحلول بعد التسليم</strong><span>تظهر الدرجة والتفسير ورابط الدرس بعد تأكيد التسليم.</span></li>
      <li><strong>تابع على هذا الجهاز</strong><span>يحفظ المتصفح مسودتك لتعود وتكملها.</span></li>
      <li><strong>خذ وقتك</strong><span>أكمل التدريب بالسرعة التي تناسبك.</span></li></ul>
    </div>
  </section>`;
}

function examList() {
  return `<div class="section subpage">${sectionHead('02 / الامتحانات السابقة','أوراق الأسئلة.', 'حلّ كل ورقة على حدة. يمكنك التنقل بين الأجزاء وتعليم ما تريد مراجعته قبل التسليم.')}
    <div class="paper-grid">${papers.map(paper => {
      const questions = examIndex.get(paper.id);
      let start = 1;
      return `<article class="panel paper-card"><p class="eyebrow">العام الدراسي <bdi>${paper.year}</bdi></p><h2>${paper.name}</h2>
        <p>${questions.length} جزءًا · ${totalMarks(questions)} درجة · 90 دقيقة في الورقة الأصلية</p>
        <ol class="paper-groups">${paper.groups.map(([group, , items]) => {
          const href = questionLink(paper.id, start);
          start += items.length;
          return `<li><a href="${href}">${group}<span>${totalMarks(items)} درجة <span aria-hidden="true">←</span></span></a></li>`;
        }).join('')}</ol>
        <div class="actions">${link(questionLink(paper.id, progress.drafts[paper.id]?.position ?? 1), progress.drafts[paper.id] ? 'استأنف الحل' : 'ابدأ الحل','yellow')}
        ${link(cleanPath(paper.questionFile),'الورقة الأصلية','outline','↗')}</div></article>`;
    }).join('')}</div>
    <aside class="panel related"><h2>راجع أخطاءك بعد التسليم</h2><p>تظهر الدرجة والحل المشروح ورابط الدرس المرتبط بكل جزء.</p>${link('#results','نتائج المحاولات','outline')}</aside>
  </div>`;
}

function getDraft(id) {
  return progress.drafts[id] ??= {version:2, answers: {}, flags: [], position: 1};
}

function responseFields(item, value) {
  if (item.options) return item.options.map((choice, index) => `<label class="choice"><input type="radio" name="assessment-choice" value="${index}" ${choice === value ? 'checked' : ''}><span dir="auto">${rich(choice)}</span></label>`).join('');
  if (item.fields) return `<div class="blank-fields">${item.fields.map((field, index) => `<label>الفراغ <bdi>${index + 1}</bdi><input data-answer-field="${index}" type="text" dir="ltr" value="${escapeHTML(value?.[index])}" maxlength="160" spellcheck="false" autocomplete="off" autocapitalize="off"></label>`).join('')}</div>`;
  return `<label class="written">إجابتك<textarea name="written" dir="auto" rows="${item.answer.includes('\n') ? 4 : 2}" maxlength="1000" spellcheck="false">${escapeHTML(value)}</textarea></label>`;
}

function questionMap(paper, position, draft) {
  return questionsFor(paper.id,draft).map((item, index) => {
    const done = responded(item, draft.answers[item.id]);
    const marked = draft.flags.includes(item.id);
    return `<a href="${questionLink(paper.id, index + 1)}" ${position === index + 1 ? 'aria-current="step"' : ''}
      class="${done ? 'answered' : ''} ${marked ? 'flagged' : ''}" aria-label="الجزء ${item.number}، ${done ? 'مُجاب' : 'غير مكتمل'}${marked ? '، للمراجعة' : ''}"><bdi>${item.number}</bdi></a>`;
  }).join('');
}

function paperPage(paper, position) {
  const draft = getDraft(paper.id);
  const questions = questionsFor(paper.id,draft);
  const item = questions[position - 1];
  if (draft.position !== position) { draft.position = position; save(); }
  const numbered = item.fields ? numberedBlanks(item.code) : item.code;
  return `<article class="section subpage assessment">
    ${crumb(paper.id === 'practice' ? '#practice' : '#exams', paper.id === 'practice' ? 'الاختبار التدريبي' : 'أوراق الأسئلة')}
    <div class="paper-header"><h1>${paper.name}</h1><span>الجزء ${position} من ${questions.length}</span></div>
    <progress class="question-progress" aria-label="أجزاء مكتملة" max="${questions.length}" value="0"></progress>
    <div class="assessment-layout">
      <section class="panel question-panel" aria-labelledby="question-heading">
        <div class="question-meta"><span>${item.group} · <bdi>${item.number}</bdi></span><span>${item.marks} درجة${item.page ? ` · ص ${item.page}` : ''}</span></div>
        <h2 id="question-heading">${rich(item.prompt)}</h2>
        ${codeBlock(numbered)}
        <form id="assessment-form"><fieldset><legend class="sr-only">الإجابة</legend>${responseFields(item, draft.answers[item.id])}</fieldset></form>
        <div class="actions question-actions">
          ${position > 1 ? link(questionLink(paper.id, position - 1),'السابق','outline','→') : ''}
          <button class="button button-outline" id="flag-question" aria-pressed="${draft.flags.includes(item.id)}" type="button">${draft.flags.includes(item.id) ? 'إلغاء علامة المراجعة' : 'علّم للمراجعة'}</button>
          ${position < questions.length ? link(questionLink(paper.id, position + 1),'التالي','yellow') : '<button class="button button-yellow" type="button" data-submit>سلّم الإجابات</button>'}
        </div>
      </section>
      <aside class="panel question-sidebar">
        <h2>خريطة الإجابات</h2><p id="answer-count"></p>
        <nav id="question-map" aria-label="أجزاء الاختبار">${questionMap(paper, position, draft)}</nav>
        <p class="map-key">✓ تمت الإجابة · النقطة للمراجعة</p>
        <a id="remaining-link" class="back-link"></a>
        <button class="button button-soft" type="button" data-submit>سلّم الإجابات</button>
      </aside>
    </div>
  </article>`;
}

function resultList() {
  if (!progress.history.length) return `<div class="section subpage empty-results">
    <span class="empty-icon" aria-hidden="true">◎</span>
    ${sectionHead('تقن 108 / النتائج','نتيجتك تبدأ بمحاولة.', 'تظهر درجاتك والدروس التي تحتاج إلى مراجعة بعد تسليم اختبار أو ورقة امتحان.')}
    <div class="actions">${link('#practice','اختبر مستواك','yellow')}${link('#catalog','راجع الدروس','soft','')}</div>
    </div>`;
  return `<div class="section subpage">${sectionHead('03 / النتائج','نتائجك.', 'راجع درجات محاولاتك وارجع إلى الدروس التي تحتاج إلى مزيد من التدريب.')}
    <div class="catalog">${progress.history.map(attempt => {
      const paper = assessments.find(item => item.id === attempt.paper);
      const {points, max, percent} = summarize(questionsFor(paper.id,attempt), attempt.answers);
      const date = new Intl.DateTimeFormat('ar-BH', {dateStyle:'medium'}).format(new Date(attempt.date));
      return `<a class="result-row panel" href="#result/${attempt.id}"><span><strong>${paper.name}</strong><small>${date}</small></span><bdi>${points}/${max} · ${percent}%</bdi><span aria-hidden="true">←</span></a>`;
    }).join('')}</div>
  </div>`;
}

function correction(item, response) {
  if (!item.fields) return `<p><strong>إجابتك</strong></p>${response ? output(response) : '<p>بدون إجابة</p>'}
    <p><strong>الإجابة الصحيحة</strong></p>${output(item.answer)}`;
  return valueTable(['الفراغ','إجابتك','الصواب','الحالة'],item.fields.map((field,index) => {
    const word = normalizeAnswer(response?.[index]);
    const accepted = [field.word, ...(field.alternatives ?? [])].includes(word);
    return [index+1, escapeHTML(word) || 'فارغ', escapeHTML(field.word), statusDisc(accepted)+(accepted?' صحيح':' راجع')];
  }));
}

function resultPage(attempt) {
  const paper = assessments.find(item => item.id === attempt.paper);
  const {items, points, max, percent, topics} = summarize(questionsFor(paper.id,attempt), attempt.answers);
  const focus = [...topics].filter(([, value]) => value.points < value.max)
    .sort(([, a], [, b]) => a.points / a.max - b.points / b.max).slice(0, 3);
  return `<article class="section subpage">${crumb('#results','نتائج المحاولات')}${sectionHead('03 / النتائج',paper.name)}
    <div class="result-hero panel"><div><p>درجتك</p><strong><bdi>${points} / ${max}</bdi></strong></div><span><bdi>${percent}%</bdi></span></div>
    ${focus.length ? `<section class="panel related"><h2>دروس تستحق مراجعة</h2><ul>${focus.map(([id]) => `<li><a href="${lessonLink(id)}">${lessonIndex.get(id).title}</a></li>`).join('')}</ul></section>` : ''}
    <div class="review-heading"><h2>راجع إجاباتك</h2>
    ${focus.length ? '<button type="button" class="button button-outline" data-errors aria-pressed="false">الأخطاء فقط</button>' : ''}</div>
    <div class="review-list">${items.map(({item, response, points}) => `<details class="panel review-item" data-correct="${points === item.marks}">
      <summary><bdi>${item.number}</bdi><strong>${item.group}</strong><span class="score ${points === item.marks ? 'full' : ''}">${statusDisc(points===item.marks)}<bdi>${roundMarks(points)} / ${item.marks}</bdi></span></summary>
      <p>${rich(item.prompt)}</p>${codeBlock(item.fields ? numberedBlanks(item.code) : item.code)}
      ${correction(item,response)}<p class="reason">${rich(item.explain)}</p>
      ${item.id === 'second-4-3' ? '<p>احتُسبت أوزان الفراغات بالتناسب مع الحد المطبوع للسؤال وهو 4 درجات.</p>' : ''}
      ${item.keyCode ? `<details class="more"><summary>قارن بنسخة نموذج الإجابة</summary>${codeBlock(item.keyCode)}${output(item.keyVariant)}</details>` : ''}
      ${item.lessonId === 'while-loop' && item.code?.includes('z = b + c') ? valueTable(['الدورة','a','b','c'],examTraces[paper.id]) : ''}
      ${item.solution ? codeBlock(item.solution,'الكود المصحّح') : ''}
      <div class="review-links"><a href="${lessonLink(item.lessonId)}">راجع درس ${lessonIndex.get(item.lessonId).title}</a>
        ${item.page ? `<a href="${cleanPath(paper.questionFile)}#page=${item.page}" target="_blank" rel="noopener">ورقة السؤال · ص ${item.page} ↗</a>` : ''}</div></details>`).join('')}</div>
    <div class="actions lesson-nav">${link(questionLink(paper.id, progress.drafts[paper.id]?.position ?? 1),'حاول مرة أخرى','yellow')}${link('#results','سجل النتائج','outline')}</div>
  </article>`;
}

function sourcesPage() {
  return `<article class="section subpage">${sectionHead('تقن 108','المصادر.', 'تستند الشروح إلى ملفات الكتاب الإلكتروني لتقن 108. التمارين التدريبية من إعداد المذكرة.')}
    <section class="panel related"><h2>الكتاب الإلكتروني وملحقاته</h2><ol>${sourceFiles.map(file => `<li><a href="Subject%20matiral/${encodeURIComponent(file)}"><bdi>${escapeHTML(file)}</bdi></a></li>`).join('')}</ol></section>
    <section class="panel related"><h2>أوراق الامتحانات ونماذجها</h2><ul>${papers.map(paper => `<li><a href="${cleanPath(paper.questionFile)}">${paper.name}</a> · <a href="${cleanPath(paper.keyFile)}">نموذج الإجابة</a></li>`).join('')}</ul></section>
    <section class="panel related"><h2>مرجع التصميم</h2><p><a href="https://ebromo2003-tech.github.io/TGN107/">موقع تقن 107</a></p>${link(bookURL,'مذكرة تقن 108 PDF','outline','↗')}</section>
  </article>`;
}

let route;
let view;

function closeMenu() {
  nav.removeAttribute('data-open');
  menu.setAttribute('aria-expanded', 'false');
}

function updateHeader() {
  const resume = document.getElementById('resume');
  resume.href = startLink();
  resume.firstChild.textContent = startLabel() + ' ';
  const current = {lesson:'#lessons', paper:view?.paper?.id === 'practice' ? '#practice' : '#exams', result:'#results'}[route] ?? '#' + route;
  for (const anchor of nav.querySelectorAll('a')) {
    if (anchor.getAttribute('href') === current) anchor.setAttribute('aria-current', 'page');
    else anchor.removeAttribute('aria-current');
  }
}

function updateAssessment() {
  const {paper, position} = view;
  const draft = getDraft(paper.id);
  const questions = questionsFor(paper.id,draft);
  const incomplete = questions.filter(item => !responded(item, draft.answers[item.id]));
  const count = questions.length - incomplete.length;
  document.querySelector('.question-progress').value = count;
  for(const button of main.querySelectorAll('[data-submit]')){
    button.classList.toggle('button-yellow',!incomplete.length);
    button.classList.toggle('button-soft',!!incomplete.length);
  }
  const remaining = document.getElementById('remaining-link');
  const target = incomplete[0] ?? questions.find(item => draft.flags.includes(item.id));
  remaining.hidden = !target;
  if (target) {
    remaining.href = questionLink(paper.id, questions.indexOf(target)+1);
    remaining.textContent = incomplete.length ? 'أول جزء غير مكتمل' : 'أول جزء للمراجعة';
  }
  document.getElementById('answer-count').textContent = `${count} من ${questions.length} · ${draft.flags.length} للمراجعة`;
  document.getElementById('question-map').innerHTML = questionMap(paper, position, draft);
}

let stopLearning=()=>{};
function render(focus = false) {
  clearInvites();
  const [path, id, rawPosition] = (location.hash.slice(1) || 'home').split('/');
  if (path === 'main') { main.focus(); return; }
  stopLearning();
  route = path;
  document.body.dataset.view = path;
  view = null;
  let markup;
  if (path === 'home') markup = home();
  if (path === 'catalog' || path === 'lessons') markup = catalog(id, path === 'lessons');
  if (path === 'exams') markup = examList();
  if (path === 'practice') markup = practicePage();
  if (path === 'results') markup = resultList();
  if (path === 'sources') markup = sourcesPage();
  if (path === 'lesson' && lessonIndex.has(id)) {
    view = {item: lessonIndex.get(id)};
    if (progress.last !== id) { progress.last = id; save(); }
    markup = lessonPage(view.item);
  }
  if (path === 'paper' && examIndex.has(id)) {
    const paper = assessments.find(item => item.id === id);
    const position = /^\d+$/.test(rawPosition ?? '') ? Math.max(1, Math.min(examIndex.get(id).length, Number(rawPosition))) : 1;
    view = {paper, position, question: questionsFor(id,progress.drafts[id])[position - 1]};
    markup = paperPage(paper, position);
  }
  if (path === 'result') {
    const attempt = progress.history.find(item => item.id === id);
    markup = attempt ? resultPage(attempt) : resultList();
  }
  if (!markup) {
    markup = `<section class="section subpage">${sectionHead('تقن 108','الصفحة غير موجودة.')}${link('#home','العودة للرئيسية','yellow')}</section>`;
  }
  main.innerHTML = markup;
  stopLearning=view?.item ? mountExecution(view.item) : mountLessonPreviews();
  hideNotice();
  if (path === 'home') scheduleInvites();
  closeMenu();
  updateHeader();
  if (view?.paper) updateAssessment();
  const title = main.querySelector('h1');
  document.title = path === 'home' ? 'تقن 108 | البرمجة بلغة البايثون' : title.textContent + ' | تقن 108';
  if (focus) {
    title.setAttribute('tabindex', '-1');
    title.focus({preventScroll: true});
    window.scrollTo(0, 0);
    if (path === 'catalog' && id) document.querySelector('.unit-row[open], .course-index > details[open]')?.scrollIntoView({block:'start'});
  }
}

function confirmAction(title, message, label, action) {
  document.getElementById('dialog-title').textContent = title;
  document.getElementById('dialog-description').textContent = message;
  document.getElementById('dialog-confirm').textContent = label;
  dialog.returnValue = 'cancel';
  dialog.addEventListener('close', () => {
    if (dialog.returnValue === 'confirm') action();
  }, {once:true});
  dialog.showModal();
}

let noticeTimer, noticeOrigin;
const notice = document.getElementById('notice');
function hideNotice() {
  clearTimeout(noticeTimer);
  if (notice.contains(document.activeElement) && noticeOrigin?.isConnected) noticeOrigin.focus({preventScroll:true});
  notice.hidden = true;
  notice.querySelector('p').textContent = '';
}
notice.querySelector('button').addEventListener('click',hideNotice);
function notifyStudent(message) {
  noticeOrigin = document.activeElement;
  clearTimeout(noticeTimer);
  notice.hidden = false;
  notice.querySelector('p').textContent = message;
  noticeTimer = setTimeout(hideNotice,3500);
}

async function copyExample(button) {
  const code = button.closest('figure').querySelector('code');
  try {
    await navigator.clipboard.writeText(code.textContent);
    notifyStudent('نُسخ الكود');
  } catch {
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    notifyStudent('حُدّد الكود. استخدم أمر النسخ في جهازك.');
  }
}

menu.addEventListener('click', () => {
  const open = !nav.hasAttribute('data-open');
  nav.toggleAttribute('data-open', open);
  menu.setAttribute('aria-expanded', String(open));
});
document.addEventListener('keydown', event => {
  if(event.key==='Escape' && !dialog.open) hideNotice();
  if (event.key === 'Escape' && nav.hasAttribute('data-open')) { closeMenu(); menu.focus(); }
});
document.querySelector('.skip').addEventListener('click', event => { event.preventDefault(); main.focus(); });
document.getElementById('reset').addEventListener('click', () => confirmAction('إعادة ضبط التقدّم', 'سيُحذف تقدّم الدروس والاختبارات ونتائج المحاولات من هذا الجهاز.', 'احذف التقدّم', () => {
  progress = newProgress();
  save();
  location.hash === '#home' ? render(true) : location.hash = '#home';
}));

main.addEventListener('submit', event => {
  event.preventDefault();
  if (event.target.id !== 'lesson-check') return;
  const selected = new FormData(event.target).get('lesson-choice');
  if (selected === null) return;
  const item = lessonIndex.get(event.target.dataset.lesson);
  const [,, correct, explanation] = item.check;
  const pass = Number(selected) === correct;
  const feedback = document.getElementById('lesson-feedback');
  feedback.innerHTML = statusDisc(pass)+`<span><strong>${pass ? 'أحسنت، إجابة صحيحة.' : 'لنراجع الفكرة معًا.'}</strong> ${rich(explanation)}</span>`;
  feedback.dataset.pass = String(pass);
  if (pass && !progress.completed.includes(item.id)) {
    progress.completed.push(item.id);
    save();
    updateHeader();
    const unit = unitState(item.unit);
    const finishedUnit = !supportIds.has(item.id) && unit.completed === unit.list.length;
    notifyStudent(finishedUnit ? '✓ أنجزت وحدة ' + units.find(([id]) => id === item.unit)[1] : '✓ أكملت درس ' + item.title);
  }
});

main.addEventListener('input', event => {
  if (event.target.name === 'lesson-choice') {
    const feedback = document.getElementById('lesson-feedback');
    feedback.textContent = '';
    delete feedback.dataset.pass;
  }
  const controls = event.target.closest('[data-lab]');
  if (controls) updateLab(controls);
  if (!view?.paper || !event.target.closest('#assessment-form')) return;
  const {question, paper} = view;
  const draft = getDraft(paper.id);
  if (event.target.name === 'assessment-choice') draft.answers[question.id] = question.options[Number(event.target.value)];
  if (event.target.name === 'written') draft.answers[question.id] = event.target.value;
  if ('answerField' in event.target.dataset) {
    const answers = draft.answers[question.id] ??= question.fields.map(() => '');
    answers[Number(event.target.dataset.answerField)] = event.target.value;
  }
  save();
  updateAssessment();
});

main.addEventListener('click', event => {
  const button = event.target.closest('button');
  const activeSection = button?.dataset.jump ?? (event.target.closest('.lesson-example,[data-lab]')?'example-heading':event.target.closest('.lesson-check')?'check-heading':'');
  if (activeSection && view?.item) {
    for(const step of main.querySelectorAll('[data-jump]')){
      if(step.dataset.jump===activeSection) step.setAttribute('aria-current','step');
      else step.removeAttribute('aria-current');
    }
  }
  if (!button) return;
  if ('copy' in button.dataset) return copyExample(button);
  if ('dismiss' in button.dataset) {
    progress.dismissed.push(button.dataset.dismiss);
    const stack = button.closest('.invites');
    button.parentElement.remove();
    if (!stack.childElementCount) {
      clearInvites();
      document.querySelector('.brand').focus({preventScroll:true});
    }
    else stack.querySelector('button').focus({preventScroll:true});
    save();
    return;
  }
  if ('errors' in button.dataset) {
    const filter = button.getAttribute('aria-pressed') === 'false';
    button.setAttribute('aria-pressed',String(filter));
    button.textContent = filter ? 'عرض الكل' : 'الأخطاء فقط';
    main.querySelectorAll('[data-correct="true"]').forEach(item => { item.hidden = filter; });
  }
  if ('jump' in button.dataset) {
    const heading = document.getElementById(button.dataset.jump);
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    heading.scrollIntoView({block:'start'});
  }
  if ('demo' in button.dataset || 'step' in button.dataset) {
    const mode = button.dataset.demo;
    button.parentElement.querySelectorAll('button').forEach(control => control.setAttribute('aria-pressed', String(control === button)));
    if (mode) {
      button.closest('.teaser-demo').dataset.mode = mode;
      document.getElementById('demo-output').innerHTML = demoContent(mode);
    }
    else document.getElementById('step-content').innerHTML = rich(view.item.trace[Number(button.dataset.step)][1]);
  }
  if (!view?.paper) return;
  const {question, paper} = view;
  const draft = getDraft(paper.id);
  if (button.id === 'flag-question') {
    const flagged = draft.flags.includes(question.id);
    draft.flags = flagged ? draft.flags.filter(id => id !== question.id) : [...draft.flags, question.id];
    button.setAttribute('aria-pressed', String(!flagged));
    button.textContent = flagged ? 'علّم للمراجعة' : 'إلغاء علامة المراجعة';
    save();
    updateAssessment();
  }
  if ('submit' in button.dataset) {
    const remaining = questionsFor(paper.id,draft).filter(item => !responded(item, draft.answers[item.id])).length;
    const warnings = remaining ? `لديك ${remaining} جزءًا غير مكتمل. ` : '';
    const flags = draft.flags.length ? `علّمت ${draft.flags.length} جزءًا للمراجعة. ` : '';
    confirmAction('تسليم الإجابات', warnings + flags + 'بعد التسليم تظهر الدرجة والحلول.', 'سلّم الآن', () => {
      const id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
      if (progress.drafts[paper.id] !== draft) return;
      progress.history.unshift({id, paper:paper.id, version:draft.version, date:new Date().toISOString(), answers:draft.answers});
      progress.history = progress.history.slice(0, 60);
      delete progress.drafts[paper.id];
      save();
      location.hash = '#result/' + id;
    });
  }
});

window.addEventListener('hashchange', () => render(true));
render();
