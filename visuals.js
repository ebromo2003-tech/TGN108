const printAsset = (name, className = '') => `<img src="brand/print/${name}.png" class="${className}" alt="">`;
// Isolate date format specifiers, punctuation and comparison operators in RTL prose.
function formatLessonText(value, escape) {
  return String(value ?? '').split(/`([^`]+)`/g).map((piece, i) => {
    const text = escape(piece);
    return i%2 ? `<bdi dir="ltr"><code>${text}</code></bdi>`
      : text.replace(/\b[A-Za-z_]\w*(?:\.\w+)*\([\w., ]*\)|%[a-zA-Z]\b|\b(?:elif|else):|(?:\b[A-Za-z_]\w* )?(?:&gt;|&lt;|=)=? \d+(?:\.\d+)?/g, '<bdi dir="ltr">$&</bdi>');
  }).join('');
}
function pythonMarkup(code) {
  const pattern = /("[^\n"]*"|'[^\n']*'|#[^\n]*|\b(?:for|in|if|else|elif|break|continue|while|def|return|import|from|True|False|None)\b|\b(?:len|range|abs|round|print|int|float|input|sorted|sum|str|type)\b|\b\d+(?:\.\d+)?\b|\[\d+\]_{2})/g;
  return code.split(pattern).map((part, index) => {
    const value = part.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    if (!(index % 2)) return value;
    let tone = 'keyword';
    if (/^["']/.test(part)) tone = 'literal';
    else if (/^[0-9]/.test(part)) tone = 'number';
    else if (part.startsWith('#')) tone = 'comment';
    else if (part.startsWith('[')) tone = 'blank';
    else if (/^(len|range|abs|round|print|int|float|input|sorted|sum|str|type)$/.test(part)) tone = 'builtin';
    return `<span class="token-${tone}">${value}</span>`;
  }).join('');
}

function numberedBlanks(code) {
  let index = 0;
  return code.replace(/_{10}/g, () => `[${++index}]__`);
}

const examTraces = {
  final: [['البداية',1,0,0],['الأولى',2,2,1],['الثانية',3,4,2]],
  second: [['البداية',9,16,0],['الأولى',7,'8.0',3],['الثانية',5,'4.0',6],['الثالثة',3,'2.0',9]],
};
function valueTable(headings, rows) {
  return `<div class="table-frame"><table class="value-table"><thead><tr>${headings.map(cell => `<th scope="col"><bdi>${cell}</bdi></th>`).join('')}</tr></thead>
    <tbody>${rows.map(row => `<tr>${row.map(value => `<td><bdi>${value}</bdi></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const typeCards = [
  ['int','123','عدد صحيح','20'],['float','0.0','عدد عشري','3.5'],['str','“ ”','نص','"05"'],['bool','◉','قيمة منطقية','True'],['list','[ ]','قائمة','[2, 4]'],
];
const operations = [
  ['+','جمع','10 + 5',15],['−','طرح','10 - 5',5],['*','ضرب','10 * 2',20],
  ['/','قسمة','9 / 2','4.5'],['//','قسمة أرضية','9 // 2',4],['%','باقي القسمة','9 % 2',1],
];
// All illustrations are vector paths shared by the browser and A4 layouts.
const glyphs = {
  aim:'M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5 M12 12l7-7 M17 7V4l3-3v3h3l-3 3Z',
  branch:'M12 2l5 4-5 4-5-4 5-4ZM12 10v3H5v4m7-4h7v4M2 17h6v5H2zM16 17h6v5h-6z',
  cycle:'M3 10a9 9 0 0 1 16-4l2 3m0-6v6h-6M21 14a9 9 0 0 1-16 4l-2-3m0 6v-6h6',
  write:'M14 5l5 5M4 15 17 2l5 5L9 20l-7 2 2-7ZM4 15l5 5M14 21h8',
  read:'M4 3h16v13H4zM2 20h20M8 8l-2 2 2 2m8-4 2 2-2 2m-3-5-2 6',
  output:'M3 4h18v14H3zM8 21h8m-4-3v3M7 8l3 3-3 3m6 0h4',
  pick:'M2 5h6v6H2zM2 15h6v6H2zM4 7l2 2 4-6M13 8h9m-9 10h9',
  debug:'M15 15l7 7M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM10 6v5m0 2v.1',
  steps:'M3 4h5v4H3zM3 16h5v4H3zM12 6h9m-9 12h9M5 8v8',
  stop:'M6 2h12l4 4v12l-4 4H6l-4-4V6zM9 9h6v6H9z',
  sum:'M19 5V3H5l8 9-8 9h14v-2',
  enter:'M4 5h16v14H4M2 12h13m-5-5 5 5-5 5',
  next:'M4 12h16m-6-6 6 6-6 6',
  flag:'M5 22V3h14l-3 5 3 5H5',
};
const glyph = name => `<svg viewBox="0 0 24 24" class="glyph" focusable="false" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[name]}"/></svg>`;
const focusTopics = {
  start:['تشغيل البرنامج','قراءة الناتج'],algorithm:['المدخلات والمعالجة','المخرجات'],flow:['رمز القرار','مسار نعم أو لا'],
  syntax:['رأس الكتلة','المسافات البادئة'],types:['نوع القيمة','علامات الاقتباس'],io:['تحويل النص','صيغة الطباعة'],
  operators:['ترتيب العمليات','القسمة والباقي'],numeric:['التقريب','التحويل إلى عدد صحيح'],lists:['الفهرس والقيمة','تغيّر القائمة'],
  'simple-if':['حدّ المساواة','السطر خارج الشرط'],'if-else':['أيّ فرع يعمل؟','القيمة بعد الفرع'],
  'multi-if':['أول فرع صادق','ترتيب الشروط'],'for-loop':['نهاية النطاق','عدد الدورات والمجموع'],
  'while-loop':['التحديث قبل الطباعة','آخر اختبار للشرط'],'loop-control':['موضع التخطّي','توقّف الحلقة'],
  dates:['رقم اليوم واسمه','تنسيق الشهر'],random:['الحدود المشمولة','أكبر قيمة ممكنة'],
  functions:['الوسائط','الفرق بين الإرجاع والطباعة'],errors:['موضع الخطأ','التصحيح واختباره'],
  review:['الأمانة في التعلّم','حماية بياناتك'],digital:['الأمانة في التعلّم','حماية بياناتك'],
};
const focusLine = (id, text) => `<div class="focus-line">${glyph('aim')}<strong>ركّز على</strong><span>${text || focusTopics[id].join(' • ')}</span></div>`;
function ideaCards(ideas) {
  return `<div class="idea-cards">${ideas.map(([symbol,heading,value,detail])=>`<div><strong>${glyph(symbol)}${heading}</strong><bdi dir="ltr">${value}</bdi><span>${detail}</span></div>`).join('')}</div>`;
}
const branches = [
  ['if','activity &gt; 85','absence &lt; 3','يجتاز',87,2],
  ['elif','activity &gt; 70','absence &lt; 10','مشروع إضافي',85,3],
  ['else','فشل الشرطان','السابقان','لا يجتاز',90,11],
];
function conditionCards(){
  return `<div class="branch-cards">${branches.map(([name,grade,absent,result,a,b])=>`<div data-branch="${name}"><bdi class="branch-name">${name}</bdi>
    <div class="branch-test">${name==='else'?'عند فشل الفرعين السابقين':`<bdi dir="ltr">${grade}</bdi> <bdi>and</bdi> <bdi dir="ltr">${absent}</bdi>`}</div>
    <span>درجة ${a} · غياب ${b}</span><strong>${result}</strong></div>`).join('')}</div>`;
}
function rangeCards(){
  const ranges=[[4],[2,8,2],[9,1,-3],[2,5,-1]];
  return `<div class="range-cards">${ranges.map(args=>{
    const [start,stop,step=1]=args.length===1?[0,args[0]]:args;
    const list=[];
    for(let i=start;step>0?i<stop:i>stop;i+=step) list.push(i);
    const values = list.map(n=>`<b>${n}</b>`).join(glyph('next'));
    return `<div><code dir="ltr">range(${args.join(', ')})</code><div dir="ltr">${values||'<span>نطاق فارغ</span>'}</div><span>الدورات <bdi>${list.length}</bdi></span></div>`;
  }).join('')}</div>`;
}
function diagram(id) {
  switch (id) {
    case 'syntax': return ideaCards([['read','رأس الشرط','if x &gt; 0:','اختمه بنقطتين'],['enter','داخله','    print(x)','أزح السطر أربع مسافات'],['output','بعده','print("Done")','يُنفّذ في الحالتين']]);
    case 'io': return ideaCards([['enter','المدخل','"4.5"','نص من لوحة المفاتيح'],['cycle','التحويل','float("4.5")','تصبح القيمة 4.5'],['output','المخرج','4.5 * 2','الناتج 9.0']]);
    case 'numeric': return ideaCards([['sum','القيمة المطلقة','abs(-3.9)','3.9'],['cycle','التقريب','round(3.9)','4'],['enter','التحويل','int(3.9)','3']]);
    case 'simple-if': return ideaCards([['branch','قبل الحد','49 &gt;= 50','Done'],['aim','عند الحد','50 &gt;= 50','Pass ثم Done'],['next','بعد الحد','51 &gt;= 50','Pass ثم Done']]);
    case 'if-else': return ideaCards([['branch','الاختبار','age &lt; 12','هل العمر أقل من 12؟'],['flag','إذا تحقّق','age = 11','السعر 3'],['next','وإلّا','age = 12','السعر 5']]);
    case 'while-steps': return ideaCards([['branch','اختبر','x &gt;= 3','قبل كل دورة'],['cycle','حدّث','x -= 1','اطرح واحدًا'],['output','اطبع','print(x * 2)','ثم عُد إلى الشرط']]);
    case 'errors': return ideaCards([['debug','حدّد الموضع','SyntaxError','افحص الرموز'],['read','راجع الإزاحة','IndentationError','افحص بداية الكتلة'],['write','دقّق الاسم','NameError','هل عرّفت الاسم؟']]);
    case 'algorithm': return ideaCards([['enter','المدخلات','4, 5','أبعاد المستطيل'],['sum','المعالجة','4 * 5','اضرب البعدين'],['output','المخرجات','20','المساحة']]);
    case 'loop-steps': return ideaCards([['flag','أول دورة','0 + 2 = 2','أول قيمة 2'],['sum','ثاني دورة','2 + 4 = 6','أضف 4'],['stop','ثالث دورة','6 + 6 = 12','توقّف قبل 8']]);
    case 'types':
      return `<div class="type-cards">${typeCards.map(([type,symbol,name,value]) => `<div><bdi>${type}</bdi><strong dir="ltr">${symbol}</strong><span>${name}</span><code>${value}</code></div>`).join('')}</div>`;
    case 'operators':
      return `<div class="operations">${operations.map(([symbol,label,expression,result]) => `<div><b>${label}</b><bdi>${symbol}</bdi><code dir="ltr">${expression} = <strong>${result}</strong></code></div>`).join('')}</div>`;
    case 'lists':
      return valueTable(['الفهرس',0,1,2,3], [['القيمة','School','Notebook','Table','Router'],['الطول',6,8,5,6],['الفهرس السالب',-4,-3,-2,-1]]);
    case 'for-loop':
      return rangeCards();
    case 'while-loop':
      return valueTable(['قبل الاختبار','الشرط','بعد الطرح','المطبوع'],[[5,'True',4,8],[4,'True',3,6],[3,'True',2,4],[2,'False','توقّف','—']]);
    case 'loop-control':
      return valueTable(['الأمر','a','c','w','a'],[['break','تُطبع','خروج','—','—'],['continue','تُطبع','تخطٍّ','تُطبع','تُطبع']]);
    case 'multi-if':
      return conditionCards();
    case 'dates':
      return valueTable(['التاريخ','اليوم','الشهر','السنة'],[['2026-05-25','.day → 25','.month → 5','.year → 2026'],['strftime','%A → Monday','%B → May','%Y → 2026']]);
    case 'random':
      return valueTable(['بعد import random','القيم الممكنة','الحد الأخير'],[['random.random()','0 ≤ x < 1','مستبعد'],['random.randint(2, 4)','2, 3, 4','مشمول'],['random.randrange(2, 4)','2, 3','مستبعد'],['random.randrange(5, 20, 5)','5, 10, 15','مستبعد']]);
    case 'functions':
      return `<div class="function-path"><span>الاستدعاء<bdi>getTax(100)</bdi></span>←<span>داخل الدالة<bdi>100 * 0.2</bdi></span>←<span>القيمة المُعادة<bdi>20.0</bdi></span></div>`;
    default: return '';
  }
}
