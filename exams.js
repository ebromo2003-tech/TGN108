const question = (lessonId, prompt, answer, explain, options, code, extra = {}) =>
  ({lessonId, prompt, answer, explain, options, code, marks: 2, ...extra});
const fill = (lessonId, prompt, code, words, explain, solution, output, input) =>
  question(lessonId, prompt, words.map(([word]) => word).join('  ·  '), explain, null, code, {
    fields: words.map(([word, points, alternatives]) => ({word, points, alternatives})),
    marks: words.reduce((total, [, points]) => total + points, 0),
    solution, expected: output, input,
  });
const traceA = 'a = 1\nb = 0\nc = 0\nwhile a < 3:\n    b = b + 2\n    c = c + 1\n    a = a + 1\nz = b + c\nprint(z)';
const traceB = 'a = 9\nb = 16\nc = 0\nwhile a > 3:\n    a = a - 2\n    b = b / 2\n    c = c + 3\nz = b + c\nprint(z)';
const eligibility = 'activity = float(input())\nabsence = int(input())\nif activity > 85 and absence < 3:\n    print("يجتاز")\nelif activity > 70 and absence < 10:\n    print("يقدم مشروع إضافي")\nelse:\n    print("لا يجتاز")';
const coupon = 'import __________\ncoupon = ["d-3", "d-7", "d-5", "d-10", ...]  # 100 entries in the paper\nw = random.__________(__________, __________)\nprint("The winner is : ", __________ __________ __________)';

const papers = [
  {id:'final', name:'امتحان نهاية الفصل الثاني', year:'2025/2026', questionFile:'TGN-108/TGN 108 Q.pdf', keyFile:'TGN-108/TGN 108 A.pdf',
    groups:[
      ['اختيار الإجابة الصحيحة', 1, [
        question('random','ما الدالة التي تعطي عددًا عشريًا عشوائيًا؟','random','تنتج random.random() عددًا عشريًا من 0 شاملًا إلى 1 مستبعدًا.',['randint','randrange','random','strfrime']),
        question('dates','ماذا يعرض البرنامج؟','اليوم: Friday','تعيد %A اسم اليوم. وافق 1 أبريل 2022 يوم الجمعة، فتُطبع كلمة Friday وحدها.',['السنة: 2022','الشهر: April','اليوم: Friday','الشهر: 4'],'from datetime import datetime\nx = datetime(2022, 4, 1)\nm = x.strftime("%A")\nprint(m)',{expected:'Friday'}),
        question('loop-control','ما ناتج البرنامج؟','2','تُطبع 2، وعند الوصول إلى 10 تنتهي الحلقة قبل الطباعة.',['10','2','[2,10,12]','2, 10'],'m = [2, 10, 12]\nfor y in m:\n    if y == 10:\n        break\n    print(y)',{expected:'2'}),
        question('dates','ما ناتج البرنامج؟','20','day يعيد رقم يوم الشهر.',['Saturday','5','2024','20'],'import datetime\nx = datetime.datetime(2024, 5, 20).day\nprint(x)',{expected:'20',page:2}),
        question('random','ما أكبر عدد ممكن؟','20','الحد 21 مستبعد. مع خطوة 1 تكون القيمة الأخيرة 20.',['2','3','20','21'],'a = random.randrange(3, 21)',{page:2}),
      ]],
      ['توقّع المخرجات', 3, [
        question('random','اكتب أحد المخرجات الممكنة.','2 أو 3 أو 4','randint تضمّ الحدين. يكفي أي عدد واحد من المجموعة.',null,'import random\nt = random.randint(2, 4)\nprint(t)',{accepted:['2','3','4'],outputs:['2','3','4']}),
        question('dates','اكتب السنة وفق سنة الامتحان.','2026','يعرض الكود سنة تاريخ الجهاز. نموذج الامتحان يذكر سنة 2026.',null,'from datetime import date\ny = date.today().year\nprint(y)',{dynamic:'year'}),
        question('dates','اكتب سطر الإخراج كاملًا.','Month = 4','ترجع month رقم الشهر. تضع print مسافة بين النص والقيمة.',null,'from datetime import date\nd = date(2026, 4, 1)\nm = d.month\nprint("Month =", m)',{expected:'Month = 4',partial:['4','Month - 4']}),
        question('loop-control','اكتب المخرجات من ورقة السؤال، سطرًا لكل قيمة.','a\nw\na','continue تتخطى c. نموذج الإجابة المرفق يغيّر الكلمة إلى break، وعندئذ تكون a وحدها صحيحة لنسخة النموذج.',null,'lett = ["a", "c", "w", "a"]\nfor v in lett:\n    if v == "c":\n        continue\n    print(v)',{expected:'a\nw\na',note:'اختلاف بين الورقة والنموذج. التصحيح هنا يتبع نسخة السؤال المعروضة.',keyVariant:'a',keyCode:'lett = ["a", "c", "w", "a"]\nfor v in lett:\n    if v == "c":\n        break\n    print(v)'}),
        question('multi-if','اكتب سطر الإخراج كاملًا.','14 - Cold weather','14 أقل من 20، فيعمل الفرع الأول فقط.',null,'temp = 14\nif temp < 20:\n    print(temp, "- Cold weather")\nelif temp == 20:\n    print(temp, "- Mild weather")\nelse:\n    print(temp, "- Hot weather")',{expected:'14 - Cold weather',partial:['14','Cold weather','cold weather']}),
        question('functions','اكتب ناتج الاستدعاء.','7','يمرّر v القيمة 5. تضيف الدالة 2 وتطبع 7.',null,'def Addw2(num):\n    t = num + 2\n    print(t)\n\nv = 5\nAddw2(v)',{expected:'7'}),
      ]],
      ['إكمال الكود', 4, [
        fill('random','أكمل اختيار هدية عشوائية من القائمة.','import __________\ngifts = ["Bag", "Laptop", "Car"]\nx = random.__________(__________(__________))\nprint("Your gift is:", __________[__________])',
          [['random',2],['randrange',1],['len',1],['gifts',1],['gifts',1],['x',1]],
          'len(gifts) تساوي 3، لذلك يختار randrange فهرسًا من 0 إلى 2.',
          'import random\ngifts = ["Bag", "Laptop", "Car"]\nx = random.randrange(len(gifts))\nprint("Your gift is:", gifts[x])',['Your gift is: Bag','Your gift is: Laptop','Your gift is: Car']),
        fill('loop-control','اطبع كلمات القائمة مع تخطّي كل كلمة طولها 8 أو أكثر.','words = ["School", "Notebook", "Table", "Router"]\nfor __________ __________ __________:\n    if len(i) >= 8:\n        __________\n    print(i)',
          [['i',1],['in',1],['words',1],['continue',2]],'Notebook طولها 8، فتتخطّى الحلقة طباعتها.',
          'words = ["School", "Notebook", "Table", "Router"]\nfor i in words:\n    if len(i) >= 8:\n        continue\n    print(i)','School\nTable\nRouter'),
        fill('functions','أكمل دالة ترجع قيمة الضريبة وتطبعها في البرنامج الرئيسي.','def __________(__________):\n    tax = amount * 0.2\n    __________ __________\n\namount = float(input())\ntaxTopay = __________(__________)\nprint(taxTopay)',
          [['getTax',1],['amount',1],['return',2],['tax',1],['getTax',1],['amount',1]],'تُضرب قيمة amount في 0.2 وتُرجع الدالة الضريبة، مثل 20.0 عند إدخال 100.',
          'def getTax(amount):\n    tax = amount * 0.2\n    return tax\n\namount = float(input())\ntaxTopay = getTax(amount)\nprint(taxTopay)','20.0','100\n'),
      ]],
      ['تتبّع قيم while', 5, [
        question('while-loop','ما قيمة a بعد الحلقة؟','3','تنتقل a من 1 إلى 2 ثم إلى 3، وعندها يفشل الشرط.',['2','3','4','5'],traceA,{expected:'6'}),
        question('while-loop','ما قيمة b بعد الحلقة؟','4','تضيف كل دورة 2 إلى b. دورتان تعطيان 4.',['2','3','4','5'],traceA),
        question('while-loop','ما قيمة c بعد الحلقة؟','2','يبدأ c عند 0 ويزيد بمقدار 1 لكل دورة.',['3','2','1','4'],traceA),
        question('while-loop','ما قيمة z بعد الحلقة؟','6','خارج الحلقة يجمع البرنامج 4 و2.',['4','8','6','12'],traceA,{marks:1}),
      ]],
      ['اكتشاف الأخطاء', 6, [
        question('errors','حدّد الجزء الخطأ في الاستيراد.','randrange','استورد الوحدة random، ثم استخدم random.randint.',null,'import randrange\nd = random.randint(2, 4)\nprint(d)',{marks:3,solution:'import random\nd = random.randint(2, 4)\nprint(d)',expected:['2','3','4']}),
        question('functions','حدّد الجزء الخطأ في استدعاء الدالة.','gMod(num)','num غير معرّف والدالة تتوقع وسيطين. مرّر n1 وn2.',null,'def gMod(a, b):\n    res = a % b\n    print(res)\n\nn1 = 2\nn2 = 4\ngMod(num)',{marks:3,accepted:['gMod(num)','(num)','num'],solution:'def gMod(a, b):\n    res = a % b\n    print(res)\n\nn1 = 2\nn2 = 4\ngMod(n1, n2)',expected:'2'}),
        question('syntax','ما الرمز الناقص بعد رأس الحلقة؟',':','أضف النقطتين بعد sID وقبل كتلة الحلقة.',null,'sID = ["d-11", "d-12", "d-13"]\nfor y in sID\n    print(y)',{marks:3,solution:'sID = ["d-11", "d-12", "d-13"]\nfor y in sID:\n    print(y)',expected:'d-11\nd-12\nd-13'}),
        question('if-else','حدّد الرأس الخطأ أو موضعه.','elif:','elif تتطلب شرطًا. عند وجود فرعين فقط يكون else: الاختيار المناسب.',null,'test1 = 20\nif test1 >= 10:\n    print("Pass")\nelif:\n    print("Fail")',{marks:3,accepted:['elif:',':','elif'],solution:'test1 = 20\nif test1 >= 10:\n    print("Pass")\nelse:\n    print("Fail")',expected:'Pass'}),
      ]],
    ]},
  {id:'second', name:'امتحان الدور الثاني', year:'2025/2026', questionFile:'tqn-108/tqn 108 Q.pdf', keyFile:'tqn-108/tqn 108 an.pdf',
    groups:[
      ['اختيار الإجابة الصحيحة', 1, [
        question('random','أي دالة تختار عددًا صحيحًا عشوائيًا من مضاعفات 3 داخل نطاق؟','randrange','ابدأ من مضاعف للعدد 3 واجعل الخطوة 3، مثل random.randrange(3, 15, 3).',['randint','range','randrange','random']),
        question('dates','ما ناتج البرنامج؟','May','%B يعرض اسم الشهر كاملًا.',['Monday','05','25','May'],'import datetime\nx = datetime.datetime(2026, 5, 25)\nprint(x.strftime("%B"))',{expected:'May'}),
        question('multi-if','ما ناتج البرنامج؟','الخيار الأول','الشرط الأول صادق، فتتخطّى السلسلة فحص elif.',['الخيار الأول','الخيار الثاني','الخيار الثالث'],'x = 15\ny = 20\nif x > 10 and y > 15:\n    print("الخيار الأول")\nelif x == 15 and y >= 20:\n    print("الخيار الثاني")\nelse:\n    print("الخيار الثالث")',{expected:'الخيار الأول'}),
        question('while-loop','ماذا يحدث عند تشغيل الكود؟','حلقة لا نهائية','لا يتغير i، فيظل الشرط صادقًا وتستمر طباعة 1.',['الأعداد من 1 إلى 4','طباعة العدد 1 ثلاث مرات','حلقة لا نهائية'],'i = 1\nwhile i < 5:\n    print(i)',{infinite:true}),
      ]],
      ['توقّع المخرجات', 2, [
        question('random','ما أكبر قيمة ممكنة؟','15','الخطوة 5 تعطينا 5 و10 و15، وتتوقّف قبل 20.',null,'import random\nnum = random.randrange(5, 20, 5)\nprint(num)',{outputs:['5','10','15']}),
        question('dates','اكتب سطر الإخراج كاملًا.','Month is May','%B ينتج اسم الشهر May. تضع print مسافة بين الجزأين.',null,'from datetime import date\nd = date(2026, 5, 15)\nm = d.strftime("%B")\nprint("Month is", m)',{expected:'Month is May',partial:['May','Month is']}),
        question('loop-control','اكتب القيم المطبوعة بترتيبها، كل قيمة في سطر.','14\n15','تتخطّى الحلقة القيم التي لا تتجاوز 10، ومنها 10 نفسها.',null,'mark = [14, 9, 15, 10]\nfor i in mark:\n    if i <= 10:\n        continue\n    print(i)',{expected:'14\n15',partial:['14','15'],extraLinePartial:true}),
        question('while-loop','اكتب المخرجات، سطرًا لكل قيمة.','8\n6\n4','يحدث إنقاص x قبل الضرب والطباعة. آخر دورة تبدأ عند x = 3.',null,'x = 5\nwhile x >= 3:\n    x = x - 1\n    y = x * 2\n    print(y)',{expected:'8\n6\n4'}),
        question('functions','اكتب سطر الإخراج كاملًا.','Ticket Price = 5','تدخل القيمة 15 فرع else فيصبح السعر 5.',null,'def ticket(age):\n    if age < 12:\n        price = 3\n    else:\n        price = 5\n    print("Ticket Price =", price)\n\nticket(15)',{expected:'Ticket Price = 5',partial:['5','Ticket Price']}),
        question('for-loop','اكتب قيمة العدّاد المطبوعة.','7','عدد الحروف 6، ويضيف الحرف o وحدتين بدل واحدة.',null,'word = "python"\ncount = 0\nfor letter in word:\n    if letter == "o":\n        count = count + 2\n    else:\n        count = count + 1\nprint(count)',{expected:'7'}),
      ]],
      ['تتبّع جدول شروط النجاح', 3, [
        question('multi-if','ما النتيجة عند activity = 90 وabsence = 11؟','لا يجتاز','الغياب 11 يفشل شرطي الغياب، فتعمل else.',null,eligibility,{input:'90\n11\n',expected:'لا يجتاز'}),
        question('multi-if','ما النتيجة عند activity = 85 وabsence = 3؟','يقدم مشروع إضافي','85 ليست أكبر من 85 و3 ليست أقل من 3. الفرع الثاني صادق.',null,eligibility,{input:'85\n3\n',expected:'يقدم مشروع إضافي',accepted:['يقدم مشروع إضافي','يقدّم مشروعًا إضافيًا','يقدم مشروعاً إضافياً']}),
        question('multi-if','ما النتيجة عند activity = 60 وabsence = 1؟','لا يجتاز','لا تتجاوز الدرجة 70، فلا ينجح أي من الفرعين.',null,eligibility,{input:'60\n1\n',expected:'لا يجتاز'}),
        question('multi-if','ما النتيجة عند activity = 87 وabsence = 2؟','يجتاز','تجاوزت الدرجة 85 والغياب أقل من 3. الفرع الأول يكفي.',null,eligibility,{input:'87\n2\n',expected:'يجتاز'}),
        question('multi-if','ما النتيجة عند activity = 71 وabsence = 7؟','يقدم مشروع إضافي','تفشل شروط الاجتياز المباشر، ثم يتحقق شرط الدرجة > 70 والغياب < 10.',null,eligibility,{input:'71\n7\n',expected:'يقدم مشروع إضافي',accepted:['يقدم مشروع إضافي','يقدّم مشروعًا إضافيًا','يقدم مشروعاً إضافياً']}),
      ]],
      ['إكمال الكود', 3, [
        fill('random','اختر عنصرًا عشوائيًا من قائمة coupon التي تحتوي 100 عنصر. اكتب زوج الأقواس المربعة والفهرس في خانتين منفصلتين.',coupon,
          [['random',0.5],['randrange',1],['0',0.5],['100',0.5],['coupon',0.5],['[]',0.5,['[ ]']],['w',0.5]],
          'الفهارس من 0 إلى 99. في الحل القابل للتشغيل تولّد القائمة 100 عنصر للتوضيح.',
          'import random\ncoupon = [f"d-{i}" for i in range(100)]\nw = random.randrange(0, 100)\nprint("The winner is : ", coupon[w])'),
        fill('dates','اعرض اسم يوم العيد الوطني لمملكة البحرين في 16 ديسمبر 2026. اكتب زوج الأقواس ودليل التنسيق في خانتين منفصلتين.','__________ datetime __________ date\ny = __________(2026, 12, 16)\ndayn = y.__________ __________ __________\nprint(dayn)',
          [['from',0.5],['import',0.5],['date',1],['strftime',1],['()',0.5,['( )']],['"%A"',0.5,["'%A'"]]],
          'صيغة %A تعيد اسم اليوم Wednesday في الإعداد الإنجليزي.',
          'from datetime import date\ny = date(2026, 12, 16)\ndayn = y.strftime("%A")\nprint(dayn)','Wednesday'),
        fill('operators','احسب مجموع الأعداد الفردية في القائمة num.','num = [3, 6, 7, 9]\nNsum = 0\nfor __________ __________ __________:\n    if i __________ 2 == __________:\n        Nsum = __________ + i\n    else:\n        __________\nprint(Nsum)',
          [['i',0.5],['in',0.5],['num',1],['%',0.5],['1',0.5],['Nsum',1],['continue',1]],
          'باقي قسمة 3 و7 و9 على 2 يساوي 1، فتُجمع ويُتخطّى العدد 6. المجموع 19.',
          'num = [3, 6, 7, 9]\nNsum = 0\nfor i in num:\n    if i % 2 == 1:\n        Nsum = Nsum + i\n    else:\n        continue\nprint(Nsum)','19'),
        {...fill('functions','أكمل دالة السعر النهائي بعد خصم 15%.','def __________(__________):\n    fprice = price * 0.85\n    __________ __________\n\nprice = float(input())\nfprice = __________(__________)\n__________(__________)',
          [['getfinalPrice',0.5],['price',0.5],['return',0.5],['fprice',0.5],['getfinalPrice',0.5],['price',0.5],['print',0.5],['fprice',0.5]],
          'بعد خصم 15% يتبقّى 85%. خزّن نتيجة الدالة ثم اطبعها.',
          'def getfinalPrice(price):\n    fprice = price * 0.85\n    return fprice\n\nprice = float(input())\nfprice = getfinalPrice(price)\nprint(fprice)','85.0','100\n'),page:4},
      ]],
      ['تتبّع قيم while', 4, [
        question('while-loop','ما قيمة a بعد الحلقة؟','3','يتناقص a من 9 إلى 7 ثم 5 ثم 3.',['3','5','7'],traceB,{expected:'11.0'}),
        question('while-loop','ما قيمة b بعد الحلقة؟','2','القيمة العددية 2، وتمثيلها في بايثون 2.0 لأن / ترجع float.',['2','4','8'],traceB),
        question('while-loop','ما قيمة c بعد الحلقة؟','9','تضيف كل دورة 3. ثلاث دورات تعطي 9.',['3','6','9'],traceB),
        question('while-loop','ما قيمة z بعد الحلقة؟','11','الاختيار العددي 11. الطباعة الفعلية 11.0 بسبب b العشرية.',['10','11','12'],traceB),
      ]],
      ['اكتشاف الأخطاء', 5, [
        question('syntax','ما الخطأ في السطر الثاني؟','المسافة البادئة','أزح print أربع مسافات لتدخل في جسم الدالة.',null,'def print_list(lst):\nprint(lst)\n\nlst = [3, 5, 6]\nprint_list(lst)',{accepted:['المسافة البادئة','print','indentation','مسافة بادئة'],solution:'def print_list(lst):\n    print(lst)\n\nlst = [3, 5, 6]\nprint_list(lst)',expected:'[3, 5, 6]'}),
        question('loop-control','حدّد الكلمة التي تسبب الخطأ.','contnu','اكتب continue لتتخطّى القيمة 2.',null,'mlist = [12, 3, 2]\nfor i in mlist:\n    if i < 3:\n        contnu\n    print(i)',{solution:'mlist = [12, 3, 2]\nfor i in mlist:\n    if i < 3:\n        continue\n    print(i)',expected:'12\n3'}),
        question('dates','حدّد الرمز الخطأ أو ما ينقصه.','%A','الاقتباس يصلح تركيب الكود. لتحقيق معنى Month Name أيضًا، استخدم "%B" لأن "%A" يعرض اسم اليوم.',null,'from datetime import date\nd = date.today()\nm = d.strftime(%A)\nprint("Month Name =", m)',{accepted:['%A','""',"''",'“”','علامتا الاقتباس','الاقتباس'],solution:'from datetime import date\nd = date.today()\nm = d.strftime("%B")\nprint("Month Name =", m)',dynamic:'month',note:'النموذج يحدد الاقتباس المفقود. التصحيح المعروض يصلح أيضًا تعارض اسم اليوم مع عبارة Month Name.'}),
      ]],
    ]},
];
papers[1].groups[3][2][2].marks = 4;

const previousPracticeItems = {
  '1.1':question('start','أي امتداد مناسب لملف تودّ تشغيله كبرنامج بايثون؟','.py','امتداد .py هو الامتداد المعتاد لملفات برامج بايثون.',['.pdf','.py','.jpg']),
  '1.2':question('algorithm','يستقبل برنامج ثلاث درجات ويعرض متوسطها. ماذا تكتب في مرحلة المعالجة؟','اجمع الدرجات واقسم المجموع على 3','الحساب يحوّل المدخلات إلى المخرج المطلوب.',['استقبل الدرجات الثلاث','اعرض المتوسط','اجمع الدرجات واقسم المجموع على 3']),
  '1.3':question('flow','أي شكل يمثل عملية تحديث العداد؟','مستطيل','تحديث قيمة متغيّر عملية معالجة.',['مستطيل','معين','بيضاوي']),
  '6.2':question('digital','وجدت شرحًا من أداة ذكاء اصطناعي وترغب في الاستفادة منه في واجب. ما الخطوة المناسبة؟','تتحقق من الشرح وتراجع تعليمات المعلم وتذكر الاستعانة بالأداة','تحقّق من دقة الحل واحرص على الأمانة في نسبة المصادر.',['تنسخ الشرح كما هو','تتحقق من الشرح وتراجع تعليمات المعلم وتذكر الاستعانة بالأداة','ترسل إلى الأداة بيانات زملائك للتأكد من الإجابة']),
};

const practice = {
  id:'practice', name:'اختبار تدريبي', year:'من إعداد المذكرة',
  groups:[
    [units[0][1], null, [
      question('io','أدخل الطالب 5. ما الذي يظهر؟','55','input تُرجع نصًا وتكرار النص مرتين يعطي 55.',['10','55','5.0'],'x = input()\nprint(x * 2)',{input:'5\n',expected:'55'}),
      question('types','ما نوع ناتج القسمة؟','float','القسمة بعلامة / تعطي عددًا عشريًا حتى مع القسمة التامة.',['int','float','str'],'print(type(8 / 4).__name__)',{expected:'float'}),
      question('syntax','ما الرمز الناقص في رأس الحلقة؟',':','يحتاج رأس الحلقة إلى نقطتين قبل الكتلة المزاحة.',[':',';','='],'for n in [2, 4]\n    print(n)',{solution:'for n in [2, 4]:\n    print(n)',expected:'2\n4'}),
      question('syntax','أي اسم متغيّر يصلح كما هو؟','score_2','يمكن وضع الأرقام بعد الحرف الأول، وتُقبل الشرطة السفلية.',['2score','score_2','final-score']),
    ]],
    [units[1][1], null, [
      question('types','اكتب نوع القيمة الناتجة.','int','len تعيد عدد العناصر وهو قيمة صحيحة من نوع int.',null,'items = [3, 6, 9]\nprint(type(len(items)).__name__)',{expected:'int'}),
      question('operators','اكتب الناتجين بترتيبهما.','-3 1','في القسمة الأرضية تتجه -2.5 إلى -3. ويتحقق -5 = 2 × (-3) + 1.',null,'print(-5 // 2, -5 % 2)',{expected:'-3 1'}),
      question('io','ما الناتج إذا أدخل المستخدم 007؟','ID 007','input تعيد نصًا. يحافظ النص على الصفرين في البداية.',['ID 7','ID 007','ID 7.0'],'code = input()\nprint("ID", code)',{input:'007\n',expected:'ID 007'}),
      question('numeric','اكتب الناتج.','6','القيمة المطلقة تحوّل -5.5 إلى 5.5. في حالة التعادل تُقرب إلى العدد الزوجي 6.',null,'print(round(abs(-5.5)))',{expected:'6'}),
      question('lists','أي ترتيب يُطبع؟','[2, 3, 7]','sorted ترجع قائمة مرتّبة. بقيت القائمة الأصلية كما هي ثم أضيفت لها 3. النتيجة هنا ناتج الفرز عند الطباعة.',['[7, 2, 3]','[2, 3, 7]','[3, 2, 7]'],'scores = [7, 2]\nscores.append(3)\nprint(sorted(scores))',{expected:'[2, 3, 7]'}),
    ]],
    [units[2][1], null, [
      question('simple-if','ما المخرجات؟','Done','الحالة عند الحد 8 لا تحقق الشرط x > 8. تستمر الطباعة بعد الكتلة.',['Above','Done','Above ثم Done'],'x = 8\nif x > 8:\n    print("Above")\nprint("Done")',{expected:'Done'}),
      question('if-else','أكمل الفراغ لاختيار فرع بديل عندما يفشل شرط if.', 'else','else تُنفّذ إذا لم يتحقّق شرط if.',null,'age = 11\nif age >= 12:\n    print("Adult ticket")\n__________:\n    print("Child ticket")',{fields:[{word:'else',points:2}],solution:'age = 11\nif age >= 12:\n    print("Adult ticket")\nelse:\n    print("Child ticket")',expected:'Child ticket'}),
      question('multi-if','أي ناتج يختاره الشرط الأول الصادق؟','Gold','90 أكبر من أو يساوي 85، فيُنفّذ الفرع الأول ويُتجاوز elif.',['Gold','Silver','Bronze'],'mark = 90\nif mark >= 85:\n    print("Gold")\nelif mark >= 70:\n    print("Silver")\nelse:\n    print("Bronze")',{expected:'Gold'}),
    ]],
    [units[3][1], null, [
      question('for-loop','اكتب عدد الدورات المطبوعة بعد انتهاء الحلقة.','3','قيم النطاق هي 3 و6 و9. لا تشمل قيمة الحد 12.',null,'count = 0\nfor i in range(3, 12, 3):\n    count += 1\nprint(count)',{expected:'3'}),
      question('while-loop','كم تصل قيمة total؟','9','تضيف الدورة الأولى 5، والثانية 3، والثالثة 1. يتوقف الشرط عند -1.',null,'i = 5\ntotal = 0\nwhile i > 0:\n    total += i\n    i -= 2\nprint(total)',{expected:'9'}),
      question('loop-control','أي حرفين يطبع البرنامج قبل نهايته؟','b\nc','يتخطى a باستخدام continue، ويطبع b ثم c، ثم يخرج عند d قبل الطباعة.',null,'for letter in "abcd":\n    if letter == "a":\n        continue\n    if letter == "d":\n        break\n    print(letter)',{expected:'b\nc'}),
    ]],
    [units[4][1], null, [
      question('dates','ما رقم الشهر المعروض بتنسيق %m؟','02','%m تعرض رقم الشهر بمنزلتين.',null,'from datetime import date\nd = date(2024, 2, 29)\nprint(d.strftime("%m"))',{expected:'02'}),
      question('random','أي عدد يمكن أن ينتجه الاستدعاء؟','10','النطاق يبدأ عند 4 ويتقدم بخطوة 3، فقيمه الممكنة 4 و7 و10 و13.',['8','10','16'],'import random\nprint(random.randrange(4, 16, 3))',{outputs:['4','7','10','13']}),
      fill('functions','أكمل الدالة لترجع ضعف الرقم، ثم اطبع الناتج.','def double(n):\n    __________ n * 2\n\nresult = double(7)\n__________(result)',
        [['return',1],['print',1]],'تُرجع الدالة 14، ويطبعها الاستدعاء الأخير.','def double(n):\n    return n * 2\n\nresult = double(7)\nprint(result)','14'),
    ]],
    [units[5][1], null, [
      question('errors','أي خطأ تتوقع عند تشغيل السطر؟','NameError','الاسم total غير معرّف قبل استعماله.',['NameError','TypeError','IndentationError'],'print(total)',{expectedError:'NameError'}),
      question('functions','ما الذي يطبعه البرنامج عند استدعاء الدالة مرتين؟','6\n8','يعود الاستدعاء الأول بالقيمة 6، ويستخدمها الاستدعاء التالي ليعيد 8.',null,'def add_two(x):\n    return x + 2\n\nn = add_two(4)\nprint(n)\nprint(add_two(n))',{expected:'6\n8'}),
    ]],
  ],
};

const flatten = paper => paper.groups.flatMap(([group, page, items], groupIndex) =>
  items.map((item, index) => ({...item, group, page: item.page ?? page, number: `${groupIndex + 1}.${index + 1}`, id: `${paper.id}-${groupIndex + 1}-${index + 1}`})));

const totalMarks = questions => questions.reduce((total, item) => total + item.marks, 0);
