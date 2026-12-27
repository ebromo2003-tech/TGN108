// One set of question states drives the overview, navigation, grading and review.
const hasWork = (item,answer)=>item.fields ? answer?.some(v=>normalizeAnswer(v)) : Boolean(normalizeAnswer(answer));
function responseFields(item,value) {
  if(item.options) return item.options.map((choice,index)=>`<label class="choice"><span class="choice-letter" aria-hidden="true">${String.fromCharCode(65+index)}</span><span dir="auto">${rich(choice)}</span><input type="radio" name="assessment-choice" value="${index}" ${choice===value?'checked':''}></label>`).join('');
  if(item.fields) return `<div class="blank-fields">${item.fields.map((field,index)=>`<label>الفراغ <bdi>${index+1}</bdi><input data-answer-field="${index}" type="text" dir="ltr" value="${escapeHTML(value?.[index])}" maxlength="160" spellcheck="false" autocomplete="off" autocapitalize="off"></label>`).join('')}</div>`;
  return `<label class="written">إجابتك<textarea name="written" dir="auto" rows="${item.answer.includes('\n')?4:2}" maxlength="1000" spellcheck="false">${escapeHTML(value)}</textarea></label>`;
}
function questionMap(paper,position,draft,compact=false) {
  return questionsFor(paper.id,draft).map((item,index)=>{
    const done=responded(item,draft.answers[item.id]);
    const marked=draft.flags.includes(item.id);
    const here=position===index+1;
    const status=done?'مُجاب':hasWork(item,draft.answers[item.id])?'إجابة ناقصة':'دون إجابة';
    const label=`السؤال ${index+1}، ${status}${marked?'، للمراجعة':''}`;
    const classes=[done?'answered':'',marked?'flagged':'',here?'current':''].join(' ');
    if(compact) return `<i class="${classes}" aria-hidden="true">${here?`<b>${position}</b>`:''}</i>`;
    return `<a href="${questionLink(paper.id,index+1)}" ${here?'aria-current="step"':''} class="${classes}" aria-label="${label}" title="${label}"><bdi>${papers.includes(paper)?item.number:index+1}</bdi></a>`;
  }).join('');
}
function flagText(flagged){
  return uiIcon('flag',16)+(flagged?' إلغاء علامة المراجعة':' علّم للمراجعة');
}
function paperPage(paper,position) {
  const draft=getDraft(paper.id);
  const questions=questionsFor(paper.id,draft);
  const item=questions[position-1];
  if(draft.position!==position){draft.position=position;save();}
  const flagged=draft.flags.includes(item.id);
  const past=papers.includes(paper);
  const numbered=item.fields?numberedBlanks(item.code):item.code;
  return `<article class="section subpage assessment">
    <header class="test-heading"><div><p class="eyebrow">${paper.id==='practice'?'الاختبار التجريبي النهائي':paper.name}</p>
    <h1>${past?item.group:paper.id==='focus'?'ثبّت ما راجعته':'اختبار جاهزيتك'}</h1></div>
    <button class="quiet" data-restart>${uiIcon('reset',17)} ${past?'ابدأ الورقة من جديد':'بدء اختبار جديد'}</button></header>
    <div class="assessment-layout">
      <aside class="question-sidebar" aria-label="تقدّم المحاولة">
        <div class="panel test-meter">
        <div class="metrics">
          <div><span>أنت عند السؤال</span><strong>${position}</strong> من ${questions.length}</div>
          <div><span id="response-label">إجابات مكتملة</span><strong id="done-count"></strong> / ${questions.length}</div>
          <div><span>غير مكتملة</span><strong id="left-count"></strong></div>
          <div><span>${uiIcon('flag',15)} للمراجعة</span><strong id="flag-count"></strong></div>
        </div>
        <div class="meter-copy"><span id="answer-count" role="status"></span><span id="done-percent"></span></div>
        <progress class="question-progress" aria-label="أجزاء مكتملة" max="${questions.length}" value="0"></progress>
        <div class="rail"></div>
        <div class="map-links"><div class="map-key"><span>مكانك الآن</span><span>لها إجابة</span><span>متبقٍّ</span><span>${uiIcon('flag',13)} للمراجعة</span></div>
          <button type="button" class="quiet" data-map aria-controls="question-map" aria-expanded="false">خريطة الأسئلة وإجاباتك</button>
        </div>
        <nav id="question-map" aria-label="أجزاء الاختبار" hidden></nav>
        </div>
        <div class="review-actions"><a id="remaining-link" class="quiet"></a>
        <button class="button button-soft" type="button" data-submit>مراجعة وتسليم ${uiIcon('arrow')}</button></div>
      </aside>
      <section class="panel question-panel" aria-labelledby="question-heading">
        <div class="question-meta"><div><span>${past?item.group+' · '+item.number:lessonIndex.get(item.lessonId).title}</span> ${markLabel(item.marks)}${item.page?' · ص '+item.page:''}</div>
          <button class="quiet" id="flag-question" aria-pressed="${flagged}" type="button">${flagText(flagged)}</button></div>
        <h2 id="question-heading">${rich(item.prompt)}</h2>
        ${codeBlock(numbered)}
        <form id="assessment-form"><fieldset><legend class="sr-only">الإجابة</legend>${responseFields(item,draft.answers[item.id])}</fieldset></form>
        <div class="actions question-actions">
          ${position>1?link(questionLink(paper.id,position-1),'السابق','outline','→'):''}
          ${position<questions.length?link(questionLink(paper.id,position+1),'التالي','yellow'):'<button class="button button-yellow" type="button" data-submit>سلّم الإجابات</button>'}
        </div>
      </section>
    </div>
  </article>`;
}
function updateAssessment(){
  const {paper,position}=view;
  const draft=getDraft(paper.id);
  const questions=questionsFor(paper.id,draft);
  const incomplete=questions.filter(q=>!responded(q,draft.answers[q.id]));
  const count=questions.length-incomplete.length;
  const partial=incomplete.filter(q=>hasWork(q,draft.answers[q.id])).length;
  const unavailable=storageMessage.parentElement.classList.contains('storage-warning');
  const set=(id,value)=>{
    const target=document.getElementById(id);
    if(target.textContent!==String(value))target.textContent=value;
  };
  set('done-count',count);
  set('response-label',unavailable?'إجابات مكتملة':'إجابات محفوظة');
  set('left-count',incomplete.length);
  set('flag-count',draft.flags.length);
  set('answer-count',`${count} من ${questions.length} مكتمل${partial?' · '+partial+' بإجابة جزئية':''} · ${unavailable?'الحفظ مؤقت':'يمكنك تعديل إجاباتك'}`);
  set('done-percent',Math.round(100*count/questions.length)+'% من الأسئلة');
  main.querySelector('.question-progress').value=count;
  main.querySelector('.rail').innerHTML=questionMap(paper,position,draft,true);
  for(const b of main.querySelectorAll('[data-submit]')){
    b.classList.toggle('button-yellow',!incomplete.length);
    b.classList.toggle('button-soft',!!incomplete.length);
  }
  const remaining=document.getElementById('remaining-link');
  const target=incomplete[0]??questions.find(q=>draft.flags.includes(q.id));
  remaining.hidden=!target;
  if(target){
    remaining.href=questionLink(paper.id,questions.indexOf(target)+1);
    remaining.textContent=incomplete.length?'أول جزء غير مكتمل':'أول جزء للمراجعة';
  }
  document.getElementById('question-map').innerHTML=questionMap(paper,position,draft);
}
function submissionReview(paper,draft){
  const questions=questionsFor(paper.id,draft);
  return [
    ['علّمتها للمراجعة',item=>draft.flags.includes(item.id)],
    ['أجزاء غير مكتملة',item=>!responded(item,draft.answers[item.id])]
  ].map(([title,include])=>{
    const links=questions.map((item,i)=>include(item)?`<a href="${questionLink(paper.id,i+1)}" aria-label="السؤال ${i+1}، ${title}"><bdi>${papers.includes(paper)?item.number:i+1}</bdi></a>`:'').join('');
    return links?`<section><h3>${title}</h3><div>${links}</div></section>`:'';
  }).join('');
}
function resultSummary(attempt,report,overview=false){
  const {items,points,max,percent}=report;
  const correct=items.filter(row=>row.points===row.item.marks).length;
  const blank=items.filter(row=>!hasWork(row.item,row.response)).length;
  return `<div class="result-hero panel"><div><p>درجتك</p><strong><bdi>${points} / ${max}</bdi></strong></div><span><bdi>${percent}%</bdi></span>
    <dl>${[['صحيحة',correct],['تحتاج مراجعة',items.length-blank-correct],['بدون إجابة',blank]].map(([label,n])=>`<div><dt>${label}</dt><dd>${n}</dd></div>`).join('')}</dl>
    ${overview?link('#result/'+attempt.id,'راجع إجاباتك','soft'):correct!==items.length?'<button type="button" class="button button-soft" data-review>راجع أخطاءك ←</button>':''}
    <a class="quiet" href="${attempt.paper==='focus'?'#practice':questionLink(attempt.paper,progress.drafts[attempt.paper]?.position??1)}">${progress.drafts[attempt.paper]?'تابع محاولتك':papers.includes(paperById(attempt.paper))?'حلّ الورقة مجددًا':'اختبر نفسك مرة ثانية'}</a>
  </div>`;
}
function studyPlan(report) {
  const entries=[...report.topics].sort(([,a],[,b])=>a.points/a.max-b.points/b.max||(b.max-b.points)-(a.max-a.points));
  const review=entries.filter(([,t])=>t.points<t.max);
  const hasPractice=practiceForTopics(review.map(([id])=>id)).length>0;
  const grade=t=>`<bdi>${roundMarks(t.points)} / ${t.max}</bdi>`;
  return `<section class="study-plan" aria-labelledby="plan-title">
    <p class="eyebrow">خطة مبنية على إجاباتك</p>
    <h2 id="plan-title">${review.length?'خطوتك القادمة، بوضوح.':'أحسنت، أكملت المحاولة بلا أخطاء.'}</h2>
    <ol>${review.slice(0,3).map(([id,t],i)=>{
      const lesson=lessonIndex.get(id);
      const missed=report.items.filter(r=>r.item.lessonId===id&&r.points<r.item.marks);
      const empty=missed.filter(r=>!hasWork(r.item,r.response)).length;
      return `<li><bdi>${digits(i+1)}</bdi><div><small>${i===0?'ابدأ هنا':'ثم راجع'} · ${grade(t)} درجات</small>
        <h3>${lesson.title}</h3><p>${rich(lesson.goal)}</p><small>للمراجعة ${missed.length} · دون إجابة ${empty}</small></div>
        ${i===0?link(lessonLink(id),'راجع الفكرة','yellow'):`<a class="quiet" href="${lessonLink(id)}">راجع الفكرة</a>`}</li>`;
    }).join('')}</ol>
    ${hasPractice?`<div class="focused-cta"><span>بعد المراجعة، تدرّب على الموضوعات التي فاتتك.</span>
      <button type="button" class="button button-yellow" data-focus>إعادة مركّزة على نقاط الضعف ${uiIcon('arrow')}</button></div>`:''}
    <details class="topic-details"><summary>تفاصيل أدائك حسب الموضوع <small>عدد الموضوعات ${entries.length}</small></summary>
      ${entries.map(([id,t])=>`<a href="${lessonLink(id)}"><span>${lessonIndex.get(id).title}</span><progress aria-label="درجتك في ${lessonIndex.get(id).title}" max="${t.max}" value="${t.points}"></progress>${grade(t)}</a>`).join('')}
    </details></section>`;
}
function beginFocused(attempt) {
  const {topics}=summarize(questionsFor(attempt.paper,attempt),attempt.answers);
  const questionIds=practiceForTopics([...topics].filter(([,v])=>v.points<v.max).map(([id])=>id));
  if(!questionIds.length)return;
  const prior=progress.drafts.focus;
  function start(){
    progress.drafts.focus={version:2,position:1,answers:{},flags:[],questionIds};
    save();
    location.hash=questionLink('focus',1);
  }
  if(!prior)return start();
  if(prior.questionIds.join()===questionIds.join())location.hash=questionLink('focus',prior.position);
  else confirmAction('لديك تدريب مركّز لم يكتمل','سيُستبدل التدريب المركّز الحالي فقط. تبقى أوراقك واختبارك الكامل محفوظة.','ابدأ التدريب',start);
}
