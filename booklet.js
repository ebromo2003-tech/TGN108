(() => {
const workbook = new URLSearchParams(location.search).get('edition') === 'practice';
const quizURL = 'https://ebromo2003-tech.github.io/TGN108/#practice';
const pages = [];
const title = workbook ? 'نسخة التدريب' : 'الشرح والحلول';
const html = value => String(value ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const inline = value => formatLessonText(value, html);
const lessonById = id => lessons.find(item => item.id === id);
const art = printAsset;
const qr = `<a class="qr" href="${quizURL}" aria-label="اختبر نفسك"><img src="brand/practice.png" alt="اختبر نفسك"></a>`;
document.title = 'تقن 108 | ' + title;

function add(id, content, kind = '') {
  pages.push({id,content,kind});
  return pages.length;
}

function header(heading, subtitle, icon = 'learn') {
  return `<header class="chapter">${art(icon,icon)}<h1>${heading}</h1><p>${subtitle}</p></header>`;
}

function block(label, body, tone = 'blue') {
  return `<section class="block ${tone}"><h2>${label}</h2>${body}</section>`;
}
function codeBox(code,label = 'الكود') {
  return `<figure><figcaption>${label}</figcaption><pre dir="ltr">${pythonMarkup(code)}</pre></figure>`;
}
function result(value) {
  const arabic = /[\u0600-\u06ff]/.test(value);
  return `<div class="answer"><span>الناتج</span><pre dir="${arabic ? 'rtl' : 'ltr'}">${html(value)}</pre></div>`;
}
const note = text => `<div class="note">${art('light')}<p>${inline(text)}</p></div>`;
const rows = items => `<dl>${items.map(([name,text])=>`<div><dt>${inline(name)}</dt><dd>${inline(text)}</dd></div>`).join('')}</dl>`;
const example = (id,showTrace=true) => {
  const {example,trace} = lessonById(id);
  return `<div class="pair">${codeBox(example.code)}<div class="worked">
    ${example.input ? `<p>المدخلات بالترتيب <bdi>${example.input.trim().split('\n').join(' → ')}</bdi></p>` : ''}
    ${result(example.output)}${showTrace?`<ol>${trace.map(([,text])=>`<li>${inline(text)}</li>`).join('')}</ol>`:''}</div></div>`;
};
function checks(ids) {
  return block('تأكّد من فهمك',ids.map(id=>{
    const [prompt,options,correct,explanation] = lessonById(id).check;
    return `<div class="check" data-check="${id}"><strong>${inline(prompt)}</strong>
      <div class="options">${options.map((option,i)=>`<span>${'أبجده'[i]} · <bdi>${inline(option)}</bdi></span>`).join('')}</div>
      ${workbook ? `<div class="write">${glyph('write')} إجابتي</div>` : `<p class="reason">الإجابة (${'أبجده'[correct]}) · ${inline(explanation)}</p>`}</div>`;
  }).join(''),'gold');
}

add('cover',`${art('cover-top','cover-top')}
  <div class="cover-title"><h1>تقن <bdi>108</bdi></h1></div>
  <h2>مذكرة البرمجة بلغة البايثون</h2>${art('stripe','stripe')}
  <p class="edition">${title}</p>${art('cover-bottom','cover-bottom')}`,'cover');
add('contents','');

const chapters = [
  ['types','أنواع البيانات والمتغيرات','ما الفرق بين الرقم والنص؟','data'],
  ['syntax','قراءة الكود والإدخال والإخراج','المسافة البادئة تحدّد متى يُنفّذ السطر.','code'],
  ['operators','العمليات والدوال العددية','احسب بالترتيب وميّز القسمة من باقي القسمة.','math'],
  ['lists','القوائم والفهارس','الفهرس يحدّد الموقع، والقيمة هي ما تجده فيه.','data'],
  ['multi-if','الشروط واتخاذ القرار','اختبر الحدود ثم اختر أول فرع صادق.','branch'],
  ['for-loop','حلقة for والنطاق range','اكتب القيم قبل حساب عدد الدورات.','settings'],
  ['while-loop','تتبّع حلقة while','اختبر الشرط، حدّث القيم، ثم أعد الاختبار.','settings'],
  ['loop-control','تخطّي الدورة وإيقاف الحلقة','قارن أثر الأمرين على الحروف نفسها.','code'],
  ['dates','التاريخ والوقت','افصل بين رقم اليوم واسمه، وبين رقم الشهر واسمه.','settings'],
  ['random','الأعداد العشوائية','حدّد مجال القيم الممكنة قبل اختيار الإجابة.','math'],
  ['functions','بناء الدوال واستدعاؤها','تتبّع القيمة من الاستدعاء إلى الإرجاع.','code'],
  ['errors','اكتشاف الأخطاء وتصحيحها','افحص رأس الكتلة، والمسافات، ثم الأسماء والقيم.','code'],
];
const relatedLessons = {syntax:['io'],operators:['numeric'],'multi-if':['simple-if','if-else']};
const chapterPage = {};
const flow = `<div class="decision">
  <div class="terminal">البداية</div><i>↓</i><div class="input">أدخل الدرجة</div>
  <i>↓</i><div class="diamond"><bdi>score ≥ 50?</bdi></div>
  <div class="branches"><div>نعم ↓<span>اطبع Pass</span></div><div>لا ↓<span>اطبع Try again</span></div></div>
  <div class="terminal">النهاية</div></div>`;
const linksToExam = id => {
  const ids = [id,...(relatedLessons[id] ?? [])];
  const links = papers.flatMap(paper=>flatten(paper).filter(q => ids.includes(q.lessonId) ||
    ids.some(key=>moreQuestions[key]?.includes(q.id))).slice(0,2).map(q=>
    `<a href="#${q.id}">${paper.id==='final' ? 'نهاية الفصل' : 'الدور الثاني'} <bdi>${q.number}</bdi></a>`));
  return links.length ? `<div class="jump">طبّق الفكرة ${links.join('')}</div>` : '';
};

function conceptPage(id) {
  const item = lessonById(id);
  const basics = block('الفكرة الأساسية',rows(item.concepts));
  const apply = block('مثال محلول',example(id),'green');
  const visual = diagram(id);
  switch(id) {
    case 'types':
      return block('كيف تتعرّف على النوع؟',visual) + block('المتغيّر والثابت',rows(item.concepts.slice(1)),'green') +
        apply + note('عند إدخال 007، احتفظ به نصًا إذا كان رمزًا، وحوّله إلى عدد عند إجراء عملية حسابية.') + checks([id]);
    case 'syntax':
      return block('اقرأ السطر في مكانه',rows(item.concepts.slice(0,3))) +
        block('من الإدخال إلى الإخراج', rows(lessonById('io').concepts) + example('io'),'green') +
        note('تتبع سطر الطباعة داخل الكتلة وخارجها. تحقّق من النص والمسافات وحالة الحروف.') + checks([id,'io']);
    case 'operators':
      return block('العوامل الحسابية',visual + rows([['`**`','الأسّ قبل الضرب والجمع. `3 ** 2 + 1` يعطي 10.'],item.concepts[3]])) +
        block('التحويل والتقريب',rows(lessonById('numeric').concepts)+example('numeric'),'green') +
        note('القسمة الأرضية تتّجه إلى الأسفل. `-9 // 2` تساوي ‎-5، بينما `int(-4.5)` تساوي ‎-4.') + checks([id,'numeric']);
    case 'lists':
      return block('أول فهرس يساوي صفرًا',visual+rows(item.concepts.slice(0,2))) +
        block('هل تغيّرت القائمة؟',rows(item.concepts.slice(2))+example(id),'green') +
        note('الفهرس الأخير يساوي طول القائمة ناقص واحد. عند وجود أربعة عناصر تبدأ الفهارس من 0 وتنتهي عند 3.') + checks([id]);
    case 'multi-if':
      return block('الشروط البسيطة والكاملة',`<div class="pair">${flow}<div>${codeBox(lessonById('flow').example.code)}<p>إذا حذفت فرع else، انتهى القرار عند فشل الشرط من دون طباعة. تضع كل فرع على مستوى if نفسه.</p></div></div>`) +
        block('أيّ فرع سيعمل؟',visual+rows([lessonById('operators').concepts[1],lessonById('operators').concepts[2],item.concepts[2]]),'green') +
        note('أول فرع صادق يحسم النتيجة. عند درجة 85 وغياب 3 يفشل الشرط الأول، وينجح الثاني فيُطلب مشروع إضافي.') +
        checks([id]);
    case 'for-loop':
      return block('البداية والحد والخطوة',visual+rows([item.concepts[0],['النطاق','`range(start, stop, step)` تستبعد `stop`. البداية الافتراضية 0 والخطوة 1.']])) +
        block('تتبّع المجموع دورة بدورة',rows([['العنصر والفهرس','`for x in items:` تعطي القيم. للفهارس استخدم `range(len(items))`.'],item.concepts[3]])+example(id,false)+diagram('loop-steps'),'green') +
        note('الخطوة صفر تثير ValueError. وقد يكون النطاق فارغًا إذا كانت الخطوة تسير بعيدًا عن الحد.') + checks([id]);
    case 'while-loop':
      return block('كيف تتكرّر الأوامر؟',diagram('while-steps')+rows([['البداية','ابدأ بقيمة لـ `x`. إذا كان الشرط خطأ من البداية، لا تُنفّذ كتلة الحلقة.'],['النهاية','حدّث القيمة حتى يفشل الشرط. تعمل كتلة `else` الاختيارية عند الانتهاء الطبيعي، وتتجاوزها `break`.']])) +
        block('تتبّع القيم حتى يتوقف التنفيذ',example(id,false)+visual,'green') +
        note('آخر دورة تبدأ عند `x = 3`. تتغيّر القيمة إلى 2 وتُطبع 4. عند فحص 2 يفشل الشرط فلا توجد طباعة جديدة.') + checks([id]);
    case 'loop-control':
      return basics + block('عند الوصول إلى الحرف c',example(id)+visual,'green') +
        note('إذا جاء تحديث عدّاد while بعد continue فقد لا يصل إليه التنفيذ. افحص التحديث قبل اعتماد إجابتك.') + checks([id]);
    case 'dates':
      return block('رقم أم اسم؟',visual+rows([item.concepts[0],item.concepts[1]])) +
        block('نسّق التاريخ',example(id)+rows(item.concepts.slice(2)),'green') +
        note('عند استعمال date.today() اعتمد تاريخ التشغيل. في الامتحان المرفق كانت السنة 2026.') + checks([id]);
    case 'random':
      return block('ابدأ باستيراد المكتبة',visual+rows([item.concepts[3]]))+
        block('اختيار هدية من قائمة',`<div class="pair">${codeBox('import random\ngifts = ["Bag", "Laptop", "Car"]\nx = random.randrange(len(gifts))\nprint(gifts[x])')}
        <div>${valueTable(['الفهرس',0,1,2], [['الهدية','Bag','Laptop','Car']])}<p>طول القائمة 3. إذا اختير الفهرس 1 يُطبع Laptop. وقد تختلف النتيجة في التشغيل التالي.</p></div></div>`,'green') +
        block('كيف أحدّد أكبر قيمة؟',rows([['الخطوة 1','ابدأ من الحد الأول وتوقّف قبل الحد الأخير.'],['الخطوة 5','في `randrange(5, 20, 5)` اكتب 5 ثم 10 ثم 15، وتوقّف قبل 20.']]),'green')+
        note('إذا طلب السؤال ناتجًا ممكنًا، اكتب قيمة واحدة مسموحة. وإذا طلب أكبر قيمة، اختر أكبر عنصر في النطاق.')+checks([id]);
    case 'functions':
      return block('من البرنامج الرئيسي إلى الدالة',visual+rows(item.concepts))+
        block('احسب الضريبة وأرجع القيمة',example(id),'green')+
        note('الضريبة 20% من 100 تساوي 20.0. أمّا المبلغ بعد خصم 15% من 100 فيساوي 85.0. راجع المطلوب قبل اختيار معامل الضرب.')+checks([id]);
    case 'errors':
      return basics + block('من رسالة الخطأ إلى التصحيح',valueTable(['الموضع','سبب الخطأ','التصحيح'],[
        ['if x = 2:','تعيين بدل المقارنة','if x == 2:'],['contnu','اسم غير معرّف','continue'],['elif:','شرط مفقود','else: أو elif x > 0:'],['strftime(%A)','رمز التنسيق نص','strftime("%A")']])+example(id),'green')+
        note('إذا طُلِب تحديد الجزء الخاطئ فاكتبه كما هو أولًا، ثم راجع النسخة المصحّحة.')+checks([id]);
  }
}
for(const [id, subtitle] of chapters) {
  const n = add('lesson-'+id, header('أساسيات المادة',subtitle) + focusLine(id) + conceptPage(id) + linksToExam(id),'learn-page');
  chapterPage[id] = n;
  for(const key of relatedLessons[id] ?? []) chapterPage[key] = n;
}
add('quick',header('راجع قبل الحل','أسئلة قصيرة على الأساسيات')+
  block('الشروط والطباعة',example('simple-if')+example('if-else'),'green')+
  checks(['simple-if','if-else'])+
  block('احسب قبل أن تطبع',example('operators'))+
  note('القيمة المنطقية تحمل True أو False. حدّد أولًا ناتج كل مقارنة ثم اربط النتائج بعوامل المنطق.'),'learn-page');
add('extra',header('مراجعة إضافية','من المسألة إلى البرنامج')+
  block('خطّط للحل',rows(lessonById('algorithm').concepts)+example('algorithm'))+
  block('اقرأ الخريطة',rows(lessonById('flow').concepts),'green')+
  block('شغّل الكود بأمان',`<p>اكتب `+inline('`print("Ready")`')+` في محرّر Python 3 مثل Thonny. احفظ الملف بامتداد <bdi>.py</bdi> ثم شغّله. تظهر كلمة Ready. غيّر قيمة واحدة واختبر النتيجة.</p>`+rows(lessonById('digital').concepts),'gold'),'learn-page');

const groupPages = [];
const sourceName = paper => paper.id==='final' ? 'نهاية الفصل الثاني' : 'الدور الثاني';
const questionTitle = (q) => `<div class="label"><bdi>${q.number}</bdi><span>${inline(q.prompt)}</span><small>${q.marks} د</small></div>`;
const entry = (q,body) => `<article class="problem" id="${q.id}" data-question="${q.id}">${questionTitle(q)}${body}</article>`;
const writeSpace = (count = 2) => `<div class="writing">${Array.from({length:count},()=>'<i></i>').join('')}</div>`;
function solution(q) {
  if (workbook) {
    if(q.options) return `<div class="reply pick-one"><strong>${glyph('pick')} ظلّل دائرة واحدة</strong>
      <div class="bubbles">${q.options.map((_,i)=>`<span><i></i>${'أبجده'[i]}</span>`).join('')}</div></div>`;
    return `<div class="reply"><strong>${glyph('output')} المخرجات بالترتيب</strong>${writeSpace(3)}</div>`;
  }
  return `<div class="answer"><span>${glyph(q.options?'pick':'output')} الإجابة</span><pre dir="auto">${html(q.answer)}</pre></div><aside class="explain">${art('light')}<p>${inline(q.explain)}</p></aside>`;
}
function questionCard(q) {
  const options = q.options ? `<div class="options">${q.options.map((o,i)=>`<span>${'أبجد'[i]} · <bdi>${html(o)}</bdi></span>`).join('')}</div>` : '';
  if(q.fields) {
    const outputs = Array.isArray(q.expected) ? q.expected.join(' أو ') : q.expected;
    const spaces = q.fields.map((_,i)=>`<span><bdi>${i+1}</bdi><i></i></span>`).join('');
    return entry(q,`<div class="pair">${codeBox(numberedBlanks(q.code),'أكمل الفراغات')}
      ${workbook ? `<div class="reply"><strong>${glyph('write')} اكتب كل جزء عند رقمه</strong><div class="spaces">${spaces}</div></div>` : codeBox(q.solution,'الكود المكتمل')}</div>
      ${workbook ? '' : `<div class="why">${q.input ? `<strong>مدخل المثال ${q.input.trim()} · </strong>` : ''}${inline(q.explain)}
      ${outputs && !Array.isArray(q.expected) && !q.explain.includes(outputs) ? `<bdi dir="ltr">${html(outputs.replaceAll('\n',' → '))}</bdi>` : ''}</div>`}`);
  }
  if (q.solution) {
    return entry(q,`<div class="pair error-pair">${codeBox(q.code,'الكود الأصلي')}
      ${workbook ? `<div class="fix-pair"><div class="reply"><strong>${glyph('debug')} موضع الخطأ</strong>${writeSpace(1)}</div><div class="reply"><strong>${glyph('write')} السطر بعد التصحيح</strong>${writeSpace(1)}</div></div>` :
        codeBox(q.solution,'بعد التصحيح')}</div>${workbook?'':`<p class="why"><bdi dir="ltr" class="wrong">${html(q.answer)}</bdi> · ${inline(q.explain)}</p>`}`);
  }
  const question = (q.code ? codeBox(q.code) : '') + options;
  return entry(q,`<div class="pair"><div>${question}</div><div>${solution(q)}</div></div>`);
}

function traceQuestions(group, paper) {
  const loop = group[0].lessonId === 'while-loop';
  const trace = loop ? examTraces[paper.id].map((row,i) => workbook && i ? [row[0],'','',''] : row) : null;
  const prompt = loop ? `<div class="pair">${codeBox(group[0].code)}<div>${valueTable(['الدورة','a','b','c'],trace)}
    <p>استعمل قيم آخر صف لحساب <bdi>z = b + c</bdi> بعد الخروج من الحلقة.</p></div></div>` : codeBox(group[0].code);
  const table = group.map(q => `<tr id="${q.id}" data-question="${q.id}"><td><bdi>${q.number}</bdi><small>${q.marks} د</small></td>
    <td>${inline(q.prompt)}${q.options ? `<div class="options">${q.options.map(x=>`<span>${x}</span>`).join('')}</div>`:''}</td>
    <td>${workbook ? '<i class="guide"></i>' : `<bdi>${html(q.answer)}</bdi>`}</td><td>${workbook ? '<i class="guide"></i><i class="guide"></i>' : inline(q.explain)}</td></tr>`).join('');
  return block('تتبّع الكود',prompt) + block('سجّل النتيجة والسبب',`<table class="trace"><thead><tr><th>الجزء</th><th>المطلوب</th><th>النتيجة</th><th>السبب</th></tr></thead><tbody>${table}</tbody></table>`,'green') +
    note(loop ? 'افحص شرط while قبل كل دورة. انتبه إلى الفرق بين القيمة العددية وصيغة عرضها عند الطباعة.' : 'اقرأ الشرطين معًا داخل كل فرع. اختبر الفرع التالي فقط إذا فشل الفرع السابق.');
}

const splits = {final:[[3,2],[3,3],[3],[4],[4]],second:[[4],[3,3],[5],[2,2],[4],[3]]};
const tips = [
  'تأكّد مما يطلبه السؤال. اقرأ اسم الدالة بدقة ثم اختبر الحدود أو الشرط المناسب.',
  'اكتب كل ما يطبعه البرنامج، بما فيه النص والمسافات. ابدأ سطرًا جديدًا بعد كل أمر print عادي.',
  'اقرأ كل فراغ مع ما قبله وما بعده، وراجع حالة الأحرف وعدد الأقواس.',
  'ميّز موضع الخطأ عن تصحيحه. اقرأ السطر السابق وافحص الإزاحة واسم الدالة والوسائط.',
];
for(const paper of papers) {
  const questions = flatten(paper);
  const numbers = [];
  paper.groups.forEach(([group,,items],index)=>{
    const batch = questions.filter(q=>q.number.startsWith((index+1)+'.'));
    if (batch.length !== items.length) throw new Error(group);
    numbers.push(pages.length+1);
    for(const size of splits[paper.id][index]) {
      const part = batch.splice(0,size);
      const first = part[0];
      const sameCode = size >= 3 && first.code && part.every(q=>q.code === first.code);
      const pageLabel = [...new Set(part.map(q=>q.page))].join('، ');
      const start = part[0].number;
      const end = part.at(-1).number;
      const tag = `<div class="meta"><b>${sourceName(paper)} · <bdi>${paper.year}</bdi></b><span>الأجزاء <bdi>${size > 1 ? start+' – '+end : start}</bdi> · ص ${pageLabel} من الأصل</span></div>`;
      const groupTitle = workbook ? 'تدرّب على الامتحان' : 'حل الامتحان السابق';
      let body = '';
      if(sameCode) body = traceQuestions(part,paper);
      else {
        body = `<div class="problems">${part.map(questionCard).join('')}</div>`;
        const tipIndex = first.fields ? 2 : first.solution ? 3 : first.options ? 0 : 1;
        if (first.id === 'second-4-1') {
          body+=block('كيف تكتب الإجابة في خانتين؟',workbook ?
            '<p>اكتب السطرين بعد تركيب كل زوج من الفراغات. تحقّق من موضع الفهرس ودليل التنسيق.</p>'+writeSpace(2) :
            rows([['الجزء 4.1','ضع `[]` في الفراغ 6 و`w` في الفراغ 7. عند تركيب السطر يوضع الفهرس بين القوسين هكذا `coupon[w]`.'],
              ['الجزء 4.2','ضع `()` في الفراغ 5 و`"%A"` في الفراغ 6. عند التشغيل يمرَّر النص داخل القوسين هكذا `strftime("%A")`.']]),'green');
        }
        if (first.id === 'second-4-3') {
          body+=block('تتبّع المجموع بعد كل دورة',valueTable(['العنصر',3,6,7,9],workbook ?
            [['هل هو فردي؟','','','',''],['Nsum','','','','']] :
            [['هل هو فردي؟','نعم','لا','نعم','نعم'],['Nsum',3,3,10,19]]),'green');
        }
        if(first.id==='final-1-4') body+=block('حدّد المطلوب',workbook?'<p>دوّن حدود المجال وفسّر اختيارك في كل جزء.</p>'+writeSpace(3):rows([['الجزء 4','السنة هي 2024 والشهر 5 واليوم 20. الخاصية day تأخذ الجزء الثالث.'],['الجزء 5','بداية المجال 3 مشمولة. عند الوصول إلى 21 نتوقف، فيبقى 20 أكبر اختيار ممكن.']]),'green');
        const hints = {
          'final-3-1': 'في الجزء الأخير تتبّع قيمة الضريبة من الاستدعاء حتى الطباعة. راجع الرسم في صفحة الدوال.',
          'second-4-3': 'يُحسب الجزء 4.3 من أربع درجات. وُزّعت درجات الفراغات بالتناسب مع الأوزان في نموذج الإجابة.',
          'final-1-4': 'في الجزء 1.5 افترض أنّ المكتبة استُوردت مسبقًا بالأمر `import random`.',
        };
        if(size < 4) body+=note(hints[first.id] ?? tips[tipIndex]);
      }
      add('group-'+first.id,header(groupTitle,group,'exam')+tag+body,`exam-page size-${size} ${first.fields ? 'fill-page' : ''} ${first.solution && !first.fields ? 'error-page' : ''}`);
    }
    if (batch.length) throw new Error('Incomplete exam group');
  });
  groupPages.push(numbers);
}

const advice = [
  ['study','ابدأ بالمهارة التي تتعثر فيها. جرّب المثال ثم اشرح نتيجته بكلماتك.'],
  ['types','حدّد نوع القيمة أولًا. انتبه إلى الاقتباس وإلى الفرق بين / و // .'],
  ['run','تتبّع ترتيب الأسطر، واكتب المخرجات في أسطرها الصحيحة.'],
  ['chart','اختبر حالة الحدّ والمساواة في كل شرط. راجع أثر break وcontinue.'],
  ['code','راجع الاستيراد وأسماء الدوال وعدد الوسائط، ثم تحقّق من المسافة البادئة.'],
];
const lastPage=add('ready',header('جاهز للامتحان؟','توصيات مهمة للطالب','ready')+
  `<div class="advice">${advice.map(([icon,text],i)=>`<div><b>${i+1}</b>${art(icon)}<p>${text}</p></div>`).join('')}</div>
  <section class="finish"><h2>اختبر نفسك في تقن 108</h2><div><p><strong>امسح الرمز أو اضغط عليه</strong>حلّ 20 سؤالًا ثم راجع تصحيح كل إجابة.</p>${qr}${art('practice','laptop')}</div></section>`,'recommendations');

const chips = chapters.map(([id,name,,icon]) => `<a href="#lesson-${id}">${art(icon)}<b>${name}</b><span>ص ${chapterPage[id]}</span></a>`);
const examIndexRows = papers.map((paper,i) => `<div class="paper-index"><h3>${sourceName(paper)} · 60 درجة</h3>
  ${paper.groups.map(([name],g)=>`<a href="#${paper.id}-${g+1}-1"><b>${g+1}</b>${name}<span>ص ${groupPages[i][g]}</span></a>`).join('')}</div>`);
pages[1].content = header('رحلة المراجعة','فهرس تقن 108','road') +
  block('١ · أساسيات المادة',`<div class="chips">${chips.join('')}</div><div class="sub-links"><a href="#quick">أسئلة قصيرة · ص 15</a><a href="#extra">مراجعة إضافية · ص 16</a></div>`) +
  block('٢ · امتحانا <bdi>2025 / 2026</bdi>',`<div class="paper-grid">${examIndexRows.join('')}</div>`,'green')+
  block('٣ · الختام',`<div class="index-end"><a href="#ready">${art('light')} توصيات للطالب · ص ${lastPage}</a>${qr}<a href="${quizURL}">اختبر نفسك</a></div>`,'gold');
document.body.classList.toggle('workbook',workbook);
document.getElementById('booklet').innerHTML = pages.map(({id,content,kind},index) => {
  if(id === 'cover') return `<section id="cover" class="sheet cover">${content}</section>`;
  return `<section class="sheet ${kind}" id="${id}">
    ${art('corner','corner')}${art('sweep','sweep')}<div class="running">تقن 108</div>
    <div class="page-content">${content}</div>
    <footer><a href="#contents" aria-label="الفهرس">${art('footer')}</a><bdi>${index+1}</bdi></footer>
  </section>`;
}).join('');
chapters.forEach(([id,,,icon]) => {
  const labels = document.querySelectorAll('#lesson-'+id+' .block h2');
  const topicIcons={'multi-if':'branch','for-loop':'steps','while-loop':'cycle','loop-control':'stop','functions':'enter','errors':'debug'};
  labels.forEach((label,i) => {
    const symbol = label.parentElement.classList.contains('gold')?'pick':i===0?topicIcons[id]:'read';
    label.insertAdjacentHTML('afterbegin',symbol ? glyph(symbol):art(icon,'symbol'));
  });
});
})();
