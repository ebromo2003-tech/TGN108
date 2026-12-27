/* The browser opens the password-protected PDF locally. Never persist a code or send one over HTTP. */
(() => {
  'use strict';
  const icon=kind=>'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(kind==='lock'?'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>':kind==='eye'?'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>':kind==='hide'?'<path d="m3 3 18 18M10 5.2a13 13 0 0 1 2-.2c6 0 10 7 10 7a19 19 0 0 1-3.2 3.8M6.4 6.4A23 23 0 0 0 2 12s4 7 10 7a13 13 0 0 0 5.6-1.4M10 10a3 3 0 0 0 4 4"/>':'<path d="M20 12H4m6-6-6 6 6 6"/>')+'</svg>';
  const resultIcon=success=>'<svg class="px-result-icon '+(success?'px-result-correct':'px-result-incorrect')+'" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><circle cx="16" cy="16" r="14.3" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="16" cy="16" r="11.6" fill="currentColor"/><path d="'+(success?'m9.5 16 4.3 4.2 8.8-9.3':'m11.5 11.5 9 9m0-9-9 9')+'" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const loadingCycle=()=>'<svg class="ba-spinner" viewBox="0 0 32 32" aria-hidden="true" focusable="false" fill="none">'+Array.from({length:12},(_,i)=>'<g transform="rotate('+(i*30)+' 16 16)"><path class="ba-spinner-tick" d="M16 3.5v5" style="--ba-tick:'+i+';--ba-opacity:'+(.2+i*.065).toFixed(3)+'"/></g>').join('')+'</svg>';
  const dialog = document.querySelector('#booklet-access');
  const find = selector => dialog.querySelector(selector);
  const panel = find('.ba-panel');
  const form = find('form');
  const input = find('#booklet-code');
  const reveal = find('.ba-reveal');
  const check = find('[data-booklet=verify]');
  const open = find('[data-booklet=open]');
  const ready = find('.ba-ready');
  const feedback = find('.ba-feedback');
  const fallback = find('.ba-fallback');
  const editions = {
    booklet: ['المذكرة الأصلية', 'مذكرة تقن 108 مع الحلول', 'brand/book-cover.webp'],
    practice: ['مذكرة التدريب', 'نسخة التدريب بدون حلول', 'brand/practice-cover.webp']
  };
  let edition, request, session, reader, expiry, attempts = 0;

  for (const node of dialog.querySelectorAll('.px-dialog-icon,.ba-lock')) node.innerHTML = icon('lock');
  for (const node of dialog.querySelectorAll('.button-arrow')) node.innerHTML = icon('arrow');
  find('.ba-success').insertAdjacentHTML('afterbegin',resultIcon(true));

  function mask(show) {
    input.type = show ? 'text' : 'password';
    reveal.setAttribute('aria-pressed',String(show));
    reveal.setAttribute('aria-label',show ? 'إخفاء رمز الوصول' : 'إظهار رمز الوصول');
    reveal.innerHTML = icon(show ? 'hide' : 'eye');
  }

  function message(state='idle', text='لن يُحفظ الرمز على هذا الجهاز.') {
    feedback.dataset.state = state;
    feedback.innerHTML = state === 'error' ? resultIcon(false) : state === 'busy' ? loadingCycle() : '';
    const copy = document.createElement('span');
    copy.textContent = text;
    feedback.append(copy);
  }

  function busy(on) {
    panel.dataset.state = on ? 'busy' : 'entry';
    input.readOnly = reveal.disabled = check.disabled = on;
    check.setAttribute('aria-busy', String(on));
    check.firstElementChild.textContent = on ? 'يرجى الانتظار' : 'تحقّق من الرمز';
  }

  function reset() {
    request?.abort();
    request = null;
    clearTimeout(expiry);
    session?.destroy().catch(()=>{});
    session = null;
    input.value = '';
    input.removeAttribute('aria-invalid');
    mask(false);
    busy(false);
    message();
    ready.hidden = fallback.hidden = true;
    form.hidden = false;
  }

  function show(id) {
    if (dialog.open || !Object.hasOwn(editions,id)) return;
    reset();
    edition = id;
    const [title,label,cover] = editions[id];
    find('#ba-title').textContent = title;
    find('.ba-preview strong').textContent = label;
    find('.ba-preview img').src = cover;
    find('.ba-preview img').alt = 'غلاف ' + label;
    find('.ba-fallback a').href = 'protected/' + id + '.pdf';
    // Local file URLs cannot load module workers. Let the native PDF reader ask for the same code.
    if (location.protocol === 'file:' || !globalThis.crypto?.subtle) {
      form.hidden = true;
      fallback.hidden = false;
      find('#ba-description').hidden = true;
      const hosted = find('.ba-hosted');
      hosted.href = 'https://ebromo2003-tech.github.io/TGN108/#home/'+id;
      hosted.hidden = false;
    }
    dialog.showModal();
    dialog.scrollTop = 0;
    (form.hidden ? find('.ba-fallback a') : input).focus({preventScroll:true});
  }

  function error(text,invalid=false) {
    busy(false);
    message('error',text);
    if(invalid) input.setAttribute('aria-invalid','true');
    input.focus({preventScroll:true});
    if(invalid) input.select();
    feedback.scrollIntoView({block:'nearest'});
  }

  async function getFile(name,signal,cache='default') {
    const response = await fetch('protected/'+name,{signal,cache,credentials:'omit',referrerPolicy:'no-referrer'});
    if (!response.ok) throw Error('download');
    return response;
  }

  async function loadEdition(id,sha256,signal) {
    const file = await getFile(id+'.pdf?v='+sha256.slice(0,12),signal);
    const length = Number(file.headers.get('content-length'));
    if (!file.body || !length || file.headers.get('content-encoding') || length > 64000000) {
      return {edition:id,sha256,data:await file.arrayBuffer()};
    }
    const stream = file.body.getReader(), bytes = new Uint8Array(length);
    let loaded=0,reported=0;
    while (true) {
      const {done,value} = await stream.read();
      if (done) break;
      signal.throwIfAborted();
      bytes.set(value,loaded);
      loaded+=value.length;
      const percent = Math.floor(loaded*100/length);
      if(percent>=reported+5 && percent<100 && request?.signal===signal){
        reported=percent;
        feedback.querySelector('span').textContent='جارٍ تحميل المذكرة… '+percent+'٪';
      }
    }
    return {edition:id,sha256,data:bytes.buffer};
  }

  async function loadReader() {
    if(!reader) {
      const url = new URL('./booklet-reader.mjs', document.baseURI);
      if (attempts++) url.searchParams.set('retry',String(attempts));
      reader = await import(url.href);
    }
    return reader;
  }

  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if (!dialog.open || request || form.hidden) return;
    if (!input.value.trim()) return error('أدخل رمز الوصول أولًا، ثم حاول مجددًا.',true);
    input.removeAttribute('aria-invalid');
    busy(true);
    mask(false);
    message('busy','جارٍ التحقّق من الرمز…');
    const operation = request = new AbortController();
    const {signal} = operation;
    const timeout = setTimeout(()=>operation.abort(),90000);
    try {
      const [manifest,library] = await Promise.all([getFile('editions.json',signal,'no-cache'),loadReader()]);
      const {sha256} = (await manifest.json())[edition];
      const probe = await getFile('check.pdf?v='+sha256.slice(0,12),signal);
      await library.checkCode(await probe.arrayBuffer(),input.value.trim(),signal);
      signal.throwIfAborted();
      message('busy','جارٍ تحميل المذكرة…');
      const file = await loadEdition(edition,sha256,signal);
      signal.throwIfAborted();
      message('busy','جارٍ تجهيز الصفحات…');
      const prepared = await library.prepareBooklet({...file,password:input.value.trim(),signal});
      if (!dialog.open || request !== operation || signal.aborted) {
        await prepared.destroy();
        signal.throwIfAborted();
        return;
      }
      session = prepared;
      input.value = '';
      busy(false);
      form.hidden = true;
      ready.hidden = false;
      open.focus();
      dialog.scrollTop = 0;
      expiry = setTimeout(()=>{
        reset();
        error('انتهت مهلة فتح المذكرة. أدخل الرمز من جديد.');
      },600000);
    } catch (failure) {
      if (!dialog.open || request !== operation) return;
      if (failure.name === 'PasswordException') {
        error('رمز الوصول غير صحيح. راجع الأحرف والشرطات ثم حاول مجددًا.',true);
      } else {
        operation.abort();
        error('تعذّر تحميل المذكرة. تحقّق من الاتصال وأعد المحاولة، أو افتح الملف المحمي مباشرة.');
        fallback.hidden = false;
      }
    } finally {
      clearTimeout(timeout);
      if (request === operation) request = null;
    }
  });

  input.addEventListener('input',()=>{
    input.removeAttribute('aria-invalid');
    if (feedback.dataset.state !== 'idle') message();
  });
  reveal.addEventListener('click',()=>{
    mask(input.type==='password');
    input.focus({preventScroll:true});
  });
  open.addEventListener('click',()=>{
    if(!session) return;
    const documentSession = session;
    session = null;
    clearTimeout(expiry);
    dialog.close();
    reader.openBookletReader(documentSession);
  });
  document.addEventListener('click',event=>{
    const trigger = event.target.closest('button[data-edition]');
    if(trigger) show(trigger.dataset.edition);
  });
  dialog.addEventListener('click',event=>{
    if(event.target.closest('[data-dismiss]')) dialog.close();
    else if(event.target===dialog) {
      const r = dialog.getBoundingClientRect();
      if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) dialog.close();
    }
  });
  dialog.addEventListener('close',()=>{if(!dialog.open)reset();});
  function openFromLink() {
    const match = /^#home\/(booklet|practice)$/.exec(location.hash);
    if(!match) return;
    const trigger = document.querySelector('button[data-edition="'+match[1]+'"]');
    trigger?.scrollIntoView({block:'center',behavior:'instant'});
    trigger?.focus({preventScroll:true});
    show(match[1]);
  }
  for(const event of ['hashchange','pagehide']) window.addEventListener(event,()=>{
    if(dialog.open) {dialog.close(); reset();}
    if(event==='hashchange') openFromLink();
  });
  openFromLink();
})();
