// Shared navigation, progress and learning views.
const symbols = {
  medal:'<circle cx="12" cy="9" r="7"/><path d="m8 16-2 6 6-3 6 3-2-6M9.5 9l1.7 1.7L15 7"/>',
  pending:'<circle cx="12" cy="9" r="7"/><path d="m8 16-2 6 6-3 6 3-2-6M10 9h4"/>',
  check:'<circle cx="12" cy="12" r="10"/><path d="m7 12 3 3 7-7"/>',
  clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l3 2"/>',
  idle:'<circle cx="12" cy="12" r="10"/><path d="M8 12h8"/>',
  arrow:'<path d="M21 12H3m7-7-7 7 7 7"/>',
  flag:'<path d="M4 22V3m0 1c5-5 11 4 16-1v11c-5 5-11-4-16 1" fill="currentColor"/>',
  reset:'<path d="M3 4v6h6M3 10a9 9 0 1 1 2 8"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',
  info:'<circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-10v.1"/>',
  goal:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  play:'<path d="M6 4v16l13-8Z"/>'
};
function uiIcon(name,size=18) {
  return `<svg class="ui-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[name]}</svg>`;
}
function markLabel(n) {
  return n===1?'درجة واحدة':n===2?'درجتان':n+' '+(n<=10?'درجات':'درجة');
}
function trail(label,href) {
  return `<nav class="trail section" aria-label="مسار الصفحة"><a href="#home">تقن 108</a><span aria-hidden="true">/</span>${href?`<a href="${href}">${label}</a>`:`<span aria-current="page">${label}</span>`}</nav>`;
}
function unitStatus(id) {
  const {list,completed}=unitState(id);
  const active=list.some(l=>progress.visited.includes(l.id));
  const done=completed===list.length;
  const next=list.find(l=>l.id===progress.last&&!progress.completed.includes(l.id)) ??
    list.find(l=>!progress.completed.includes(l.id)) ?? list[0];
  return {list,completed,next,done,active,state:done?'check':active?'clock':'idle'};
}
function progressPanel() {
  const count=coreLessons.filter(l=>progress.completed.includes(l.id)).length;
  const percent=Math.round(100*count/coreLessons.length);
  const path=units.map(([id,title,short],i)=>{
    const {state,list,completed,done}=unitStatus(id);
    const current=firstPending() && lessonIndex.get(continueLesson()).unit===id;
    return `<a class="unit-${state} ${current?'unit-current':''}" href="#catalog/${id}" ${current?'aria-current="step"':''} aria-label="${state==='idle'?i+1+' ':''}${short}، ${title}، ${completed} من ${list.length}">
      <b>${done||state==='clock'?uiIcon(state):i+1}</b><span>${short}</span></a>`;
  }).join('');
  const label=firstPending()?(count||progress.last?'أكمل: ':'ابدأ: ')+lessonIndex.get(continueLesson()).title:'اختبر فهمك';
  return `<div class="progress-panel">
    <p>تقدّمك في المقرر</p>
    <div class="progress-pill" role="progressbar" aria-label="تقدّمك في المقرر" aria-valuenow="${count}" aria-valuemax="${coreLessons.length}">
      <i class="liquid" style="width:${percent}%" aria-hidden="true"></i>
      <span><strong>${count}</strong> من ${coreLessons.length} درسًا</span><bdi>${percent}%</bdi>
    </div>
    <div class="progress-path">${path}</div>
    ${link(startLink(),label,'outline')}
  </div>`;
}
function catalogRows(expanded='',all=false) {
  return units.map(([id,name,,description],i)=>{
    const {list,completed,active,done,state,next}=unitStatus(id);
    const details=done?'الوحدة مكتملة':active?`المكتمل ${completed} من ${list.length}`:list.length===2?'درسان':'3 دروس';
    const open=all||id===expanded;
    const action=done?'مراجعة مجددًا':active?'تابع المراجعة':'ابدأ الدرس';
    return `<div class="unit-row is-${state}" id="unit-${id}" ${open?'data-open':''}>
      <div class="unit-bar">
        <button type="button" class="row-expand" aria-expanded="${open}" aria-controls="lessons-${id}">
        <span class="row-number">${digits(i+1)}</span>
        <span class="row-title"><strong>${name}</strong><small>${description}</small></span>
        <span class="row-status"><span>${uiIcon(state)} ${done?'مكتمل':active?'قيد المراجعة':'لم يبدأ'}</span><small>${details}</small>
        <progress max="${list.length}" value="${completed}" aria-label="الدروس المكتملة في ${name}"></progress></span>
        </button>
        <a class="row-start" href="${lessonLink(next.id)}" aria-label="${action}، ${next.title}">${action} ${uiIcon('arrow',16)}</a>
      </div>
      <div class="unit-lessons" id="lessons-${id}" ${open?'':'hidden'}>${list.map(item=>`<a href="${lessonLink(item.id)}"><span>${item.title}</span><small>${progress.completed.includes(item.id)?'مكتمل':'افتح الدرس'} ${uiIcon('arrow',15)}</small></a>`).join('')}</div>
    </div>`;
  }).join('');
}
const milestones=[
  ['أول خطوة صحيحة','أجب عن سؤال فهم في أحد الدروس بشكل صحيح.'],
  ['وحدة مكتملة','اجتز أسئلة الفهم في جميع دروس وحدة واحدة.'],
  ['أساس متين','أكمل وحدات المقرر الست.'],
  ['طبّقت على الورقة','أجب عن جميع أجزاء ورقة امتحان سابقة وسلّمها.'],
  ['أنهيت محاولتك','سلّم الاختبار التجريبي واطّلع على النتيجة.'],
  ['جاهزية قوية','حقّق 80% أو أكثر في اختبار أو ورقة كاملة.'],
  ['خطوة للأمام','ارفع درجتك في محاولتين متتاليتين للورقة أو الاختبار نفسه.']
];
function updateBadges() {
  const prior=progress.badges;
  progress.badges=earnedBadges(progress);
  return progress.badges.filter(i=>!prior.includes(i)).map(i=>milestones[i][0]);
}
function awards() {
  return `<details class="awards">
    <summary><span class="medallion">${uiIcon('medal',23)}</span>
    <span>إنجازاتك في المراجعة<small>إنجازات حقّقتها مع تقدّمك</small></span>
    <span class="award-count"><bdi>${progress.badges.length}</bdi> من 7</span><span class="award-toggle" aria-hidden="true">+</span></summary>
    <ul>${milestones.map(([name,desc],i)=>{
      const done=progress.badges.includes(i);
      return `<li class="${done?'earned':''}"><span class="medallion">${uiIcon(done?'medal':'pending',23)}</span>
        <div><strong>${name}</strong><p>${desc}</p><small>${done?'✓ حقّقته':'هدفك القادم'}</small></div></li>`;
    }).join('')}</ul>
  </details>`;
}
function homeIndex(){
  return `<section class="section home-section" aria-labelledby="course-heading">
    <div class="index-split">
      <aside class="index-intro"><p class="eyebrow">01 / الأساسيات</p><h2 id="course-heading">الفهرس.</h2>
        <p class="lead">وش تحتاج تراجع اليوم؟</p><p>افتح الوحدة لعرض دروسها، أو ابدأ مباشرة من آخر درس.</p>
        <a class="quiet" href="#catalog">افتح مساحة المراجعة</a>${progressPanel()}</aside>
      <div class="catalog course-catalog">${catalogRows()}</div>
    </div>${awards()}
  </section>`;
}
function catalog(expanded,all) {
  return `<div class="section subpage course-index">
    <div class="catalog-layout">${sectionHead('تقن 108 / المقرر',all?'دروس المقرر.':'خذها فكرة، فكرة.', 'ست وحدات. ابدأ بالترتيب، أو اختر الدرس الذي تحتاج إليه.')}<aside>${progressPanel()}</aside></div>
    <div class="catalog course-catalog">${catalogRows(expanded,all)}</div>
    <details class="related panel" ${expanded==='support'?'open':''}><summary>مراجعة إضافية عند الحاجة</summary>
      <div class="unit-lessons">${supportLessons.map(item=>`<a href="${lessonLink(item.id)}">${item.title}<small>افتح الشرح ←</small></a>`).join('')}</div></details>
    ${all?'':awards()}
  </div>`;
}
function videoPage(back) {
  return `<div class="cinema"><section id="tgn-video-library" aria-labelledby="video-title">
    <header><div><p>تقن 108 / الشروح</p><h1 id="video-title">الشروح المرئية</h1><p>ستة شروح من تقن 107 لمهارات مشتركة مع تقن 108. يتطلّب الفيديو اتصالًا بالإنترنت.</p></div>
      <button type="button" class="quiet jump-lessons" data-jump="all-lessons">دروس تقن 108 ↓</button>
      <a class="close-video" aria-label="إغلاق الشروح" href="${escapeHTML(back)}">${uiIcon('close')}</a></header>
    <div class="vl-content"></div>
    </section></div>
    <div class="section video-jump"><a class="quiet" href="#catalog">افتح فهرس المقرر</a>
    <a class="quiet" href="https://youtube.com/@tgn-bh?si=n0Dd_MUJnF-nXH_x" target="_blank" rel="noopener noreferrer">قناة تقن على يوتيوب ↗</a></div>
    <div id="all-lessons">${catalog('',true).replace('<h1>','<h2>').replace('</h1>','</h2>')}</div>`;
}
function libraryLink(item){
  const video=videoLibrary.lessons.find(l=>l.target===item.id);
  return video?`<a class="quiet related-video" href="#lessons/${video.id}">${uiIcon('play',16)} شاهد الشرح المرئي</a>`:'';
}
function examOverview(selected='final'){
  const id=papers.find(p=>p.id===selected)?.id||papers[0].id;
  const paper=paperById(id);
  const draft=progress.drafts[id];
  const questions=examIndex.get(id);
  let start=1;
  const groups=paper.groups.map(([group,,items],i)=>{
    const slice=questions.slice(start-1,start-1+items.length);
    const count=slice.filter(q=>responded(q,draft?.answers[q.id])).length;
    const state=count===items.length?'check':count?'clock':'idle';
    const offset=slice.findIndex(q=>!responded(q,draft?.answers[q.id]));
    const href=questionLink(id,start+Math.max(0,offset));
    start+=items.length;
    return `<li><a class="is-${state}" href="${href}"><bdi>${digits(i+1)}</bdi><strong>${group}</strong>
    <span>${markLabel(totalMarks(items))}</span><small>${uiIcon(state,15)} ${count?'أجبت عن '+count+' من '+items.length:'لم تبدأ بعد'}</small></a></li>`;
  }).join('');
  return `<div class="section subpage exam-hub">
    ${sectionHead('02 / الامتحانات السابقة','أوراق الأسئلة.','اختر الورقة، ثم ابدأ من أولها أو اختر مجموعة أسئلة. تظهر الحلول بعد التسليم.')}
    <nav class="paper-switch" aria-label="اختر ورقة الامتحان">${papers.map(p=>`<a href="#exams/${p.id}" ${p.id===id?'aria-current="page"':''}>${p.name}</a>`).join('')}</nav>
    <div class="paper-bar"><span><bdi>${paper.year}</bdi> · ${totalMarks(questions)} درجة · ${questions.length} جزءًا · 90 دقيقة في الأصل</span>
    <a href="${cleanPath(paper.questionFile)}" target="_blank" rel="noopener">عرض الورقة الأصلية ↗</a></div>
    <ol class="group-grid">${groups}</ol>
    <div class="actions">${link(questionLink(id,draft?.position??1),draft?'استأنف الحل':'ابدأ الحل','yellow')}<a class="quiet" href="#results">نتائج المحاولات</a></div>
  </div>`;
}
