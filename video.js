// Adapted from TGN 107. Local covers, opt-in streaming and separate playback state.
const videoLibrary = (()=>{
const key = "tgn108.video-lessons.v1";
const paths = { play: "m9 5 11 7-11 7Z", back: "M4 4v6h6M4 10a8 8 0 1 1 1 8", forward: "M20 4v6h-6m6 0a8 8 0 1 0-1 8", fullscreen: "M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5", pip: "M3 5h18v14H3Zm9 7h7v5h-7Z", arrow: "M20 12H4m6-6-6 6 6 6" };
const icon = (type) => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + paths[type] + '"/></svg>';
const seekIcon = (forward) => '<svg class="vl-seek-icon" viewBox="0 0 28 28" aria-hidden="true" focusable="false"><path d="' + (forward ? "M22 8a10 10 0 1 0 1 11M22 3v5h-5" : "M6 8a10 10 0 1 1-1 11M6 3v5h5") + '"/><text x="14" y="19" text-anchor="middle">10</text></svg>';
const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const clock = (time) => {
  time = Math.max(0, Math.floor(Number(time) || 0));
  return Math.floor(time / 60) + ":" + String(time % 60).padStart(2, "0");
};
function asset(value) {
  const url = new URL(value, document.baseURI);
  if (!["http:", "https:", "file:"].includes(url.protocol)) throw Error("Invalid media URL");
  return url.href;
}
function state() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || "null");
    if (saved?.version === 1 && saved.lessons && typeof saved.lessons === "object" && !Array.isArray(saved.lessons)) return saved;
  } catch {
  }
  return { version: 1, speed: 1, lessons: {} };
}
function mountVideoLessons(root, catalog, requested) {
  if (!Array.isArray(catalog?.lessons) || !catalog.lessons.length) throw Error("No published lessons");
  const lessons = catalog.lessons.filter((l) => /^[a-z0-9-]+$/.test(l.id) && l.title && Number.isFinite(l.duration) && l.duration > 0 && l.src && l.poster);
  if (lessons.length !== catalog.lessons.length || new Set(lessons.map((l) => l.id)).size !== lessons.length) throw Error("Invalid lesson catalogue");
  const saved = state(), abort = new AbortController();
  let current = null, video = null, loaded = false, loading = false, closed = false, lastSave = 0, started = false, ended = false, desiredTime = 0;
  let speed = [0.75, 1, 1.25, 1.5, 1.75, 2].includes(saved.speed) ? saved.speed : 1;
  const content = root.querySelector(".vl-content");
  content.innerHTML = '<div class="vl-layout"><aside class="vl-playlist" aria-labelledby="vl-list-title"><div class="vl-list-heading"><h3 id="vl-list-title">الشروح المتاحة</h3><span>' + lessons.length + "</span></div><ol>" + lessons.map((l) => '<li><button type="button" class="vl-lesson" data-lesson="' + esc(l.id) + '"><span class="vl-number">' + String(l.number).padStart(2, "0") + '</span><span class="vl-lesson-copy"><strong>' + esc(l.title) + "</strong><span><bdi>" + clock(l.duration) + '</bdi><span class="vl-watch-state">جاهز للمشاهدة</span></span><span class="vl-mini-track" aria-hidden="true"><span></span></span></span>' + icon("play") + "</button></li>").join("") + '</ol><p class="vl-list-note">كل شرح يصلك بفكرته وتطبيقه.</p></aside><section class="vl-watch" aria-labelledby="vl-lesson-title"><div class="vl-watch-heading"><div><span class="vl-eyebrow">الدرس <span class="vl-current-number"></span></span><h3 id="vl-lesson-title"></h3></div><span class="vl-quality" lang="en">1080p</span></div><div class="vl-stage"><video controls playsinline preload="none" aria-label="مشغّل شرح الدرس"></video><div class="vl-cover"><button type="button" class="vl-play-button" data-video-action="play">' + icon("play") + '<span>شغّل الشرح</span></button><button type="button" class="vl-restart-link" data-video-action="restart" hidden>ابدأ من البداية</button></div><span class="vl-buffer" role="status" hidden><span class="vl-spinner" aria-hidden="true"></span>جارٍ تحميل الفيديو…</span><div class="vl-media-error" hidden role="status"><strong>تعذّر تشغيل الفيديو.</strong><p>تحقّق من الاتصال، ثم جرّب مرة ثانية.</p><div><button type="button" class="vl-retry" data-video-action="retry">أعد المحاولة</button><a class="vl-direct" target="_blank" rel="noopener noreferrer">افتح الفيديو مباشرة ↗</a></div></div></div><div class="vl-transport" role="group" aria-label="أدوات المشاهدة"><div class="vl-seek-buttons"><button type="button" class="vl-tool vl-seek-button" data-video-action="back" aria-label="رجوع 10 ثوانٍ" title="رجوع 10 ثوانٍ" disabled>' + seekIcon(false) + '<span dir="rtl">رجوع</span></button><button type="button" class="vl-tool vl-seek-button" data-video-action="forward" aria-label="تقديم 10 ثوانٍ" title="تقديم 10 ثوانٍ" disabled>' + seekIcon(true) + '<span dir="rtl">تقديم</span></button></div><span class="vl-time" dir="ltr"><bdi class="vl-current-time">0:00</bdi><span>/</span><bdi class="vl-duration"></bdi></span><label class="vl-speed">السرعة<select aria-label="سرعة تشغيل الشرح">' + [0.75, 1, 1.25, 1.5, 1.75, 2].map((n) => '<option value="' + n + '"' + (n === speed ? " selected" : "") + ">" + n + "×</option>").join("") + '</select></label><div class="vl-display-buttons"><button type="button" class="vl-tool" data-video-action="pip" aria-label="عرض الفيديو في نافذة عائمة" title="نافذة عائمة" disabled hidden>' + icon("pip") + '</button><button type="button" class="vl-tool" data-video-action="fullscreen" aria-label="عرض الفيديو بملء الشاشة" title="ملء الشاشة" disabled>' + icon("fullscreen") + '</button></div></div><div class="vl-watch-footer"><p class="vl-description"></p><div><a class="vl-practice">جرّب الدرس التفاعلي ' + icon("arrow") + '</a><span class="vl-save-status" role="status" aria-live="polite">اختر التشغيل لبدء الشرح.</span></div></div></section></div>';
  video = content.querySelector("video");
  video.controls = false;
  const cover = content.querySelector(".vl-cover"), playButton = content.querySelector(".vl-play-button"), restart = content.querySelector(".vl-restart-link"), buffer = content.querySelector(".vl-buffer"), error = content.querySelector(".vl-media-error"), status = content.querySelector(".vl-save-status");
  const pip = content.querySelector("[data-video-action=pip]");
  pip.hidden = !(document.pictureInPictureEnabled && video.requestPictureInPicture);
  function message(text) {
    if (status.textContent !== text) status.textContent = text;
  }
  function remembered(lesson) {
    const item = saved.lessons[lesson.id];
    return item && item.revision === lesson.revision && Number.isFinite(item.time) ? { ...item, time: Math.max(0, Math.min(lesson.duration, item.time)) } : null;
  }
  function progress() {
    for (const lesson of lessons) {
      const item = remembered(lesson), button = content.querySelector('[data-lesson="' + lesson.id + '"]'), pct = item?.ended ? 100 : item ? Math.min(99, item.time / lesson.duration * 100) : 0;
      button.querySelector(".vl-mini-track>span").style.width = pct + "%";
      button.querySelector(".vl-watch-state").textContent = item?.ended ? "شاهدته" : pct > 0 ? "تابع من " + clock(item.time) : "جاهز للمشاهدة";
    }
  }
  function persist(force = false) {
    if (closed || !current || !started || !loaded || !Number.isFinite(video.currentTime)) return;
    if (!force && Date.now() - lastSave < 5e3) return;
    lastSave = Date.now();
    saved.speed = speed;
    saved.lessons[current.id] = { revision: current.revision, time: video.currentTime, ended, duration: current.duration, updatedAt: Date.now() };
    try {
      localStorage.setItem(key, JSON.stringify(saved));
      if (localStorage.getItem(key) !== JSON.stringify(saved)) throw Error();
      message("موضع المشاهدة محفوظ على هذا الجهاز.");
    } catch {
      message("يمكنك المشاهدة؛ تعذّر حفظ موضعك في المتصفح.");
    }
    progress();
  }
  function waiting(value) {
    loading = value;
    buffer.hidden = !value;
  }
  function controls() {
    for (const action of ["back", "forward", "pip", "fullscreen"]) content.querySelector("[data-video-action=" + action + "]").disabled = !loaded;
    content.querySelector(".vl-current-time").textContent = clock(video.currentTime);
  }
  function resetMedia() {
    video.pause();
    video.removeAttribute("src");
    video.preload = "none";
    video.load();
    video.controls = false;
    loaded = false;
    started = false;
    waiting(false);
    controls();
  }
  function select(id) {
    const lesson = lessons.find((l) => l.id === id) || lessons[0];
    if (current?.id === lesson.id) return;
    persist(true);
    resetMedia();
    current = lesson;
    ended = false;
    desiredTime = 0;
    const prior = remembered(lesson);
    content.querySelector("#vl-lesson-title").textContent = lesson.title;
    content.querySelector(".vl-current-number").textContent = String(lesson.number).padStart(2, "0");
    content.querySelector(".vl-description").textContent = lesson.description;
    content.querySelector(".vl-duration").textContent = clock(lesson.duration);
    content.querySelector(".vl-quality").textContent = lesson.height + "p";
    video.poster = asset(lesson.poster);
    video.setAttribute("aria-label", "شرح " + lesson.title);
    content.querySelector(".vl-direct").href = asset(lesson.src);
    content.querySelector(".vl-practice").href = "#lesson/" + lesson.target;
    for (const button of content.querySelectorAll("[data-lesson]")) {
      if (button.dataset.lesson === lesson.id) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
    playButton.querySelector("span").textContent = prior?.time > 3 && !prior.ended ? "تابع من " + clock(prior.time) : prior?.ended ? "أعد المشاهدة" : "شغّل الشرح";
    restart.hidden = !(prior?.time > 3 && !prior.ended);
    cover.hidden = false;
    error.hidden = true;
    message(prior?.time > 3 && !prior.ended ? "يمكنك المتابعة من حيث توقفت." : "اختر التشغيل لبدء الشرح.");
    progress();
  }
  function fail() {
    if (closed) return;
    waiting(false);
    cover.hidden = true;
    error.hidden = false;
    message("المراجعة متاحة. يمكنك إعادة محاولة تشغيل الشرح.");
  }
  function play(fromStart = false) {
    if (!current || closed) return;
    error.hidden = true;
    const prior = remembered(current);
    desiredTime = fromStart ? 0 : prior && !prior.ended ? prior.time : 0;
    cover.hidden = true;
    waiting(true);
    ended = false;
    video.controls = true;
    if (!started) {
      started = true;
      video.preload = "metadata";
      video.src = asset(current.src);
      video.load();
    } else if (fromStart) video.currentTime = 0;
    video.playbackRate = speed;
    const promise = video.play();
    promise?.catch((e) => {
      if (closed || e.name === "AbortError") return;
      waiting(false);
      if (e.name === "NotAllowedError") {
        cover.hidden = false;
        playButton.querySelector("span").textContent = "شغّل الشرح";
      } else fail();
    });
  }
  video.addEventListener("loadedmetadata", () => {
    if (closed) return;
    loaded = true;
    video.playbackRate = speed;
    if (desiredTime > 0) video.currentTime = Math.min(desiredTime, Math.max(0, video.duration - 0.2));
    controls();
  }, { signal: abort.signal });
  video.addEventListener("timeupdate", () => {
    controls();
    persist();
  }, { signal: abort.signal });
  video.addEventListener("playing", () => {
    ended = false;
    waiting(false);
    cover.hidden = true;
    message("مشاهدة طيبة. يمكنك ضبط السرعة كما يناسبك.");
  }, { signal: abort.signal });
  video.addEventListener("waiting", () => {
    if (started && !video.paused) waiting(true);
  }, { signal: abort.signal });
  video.addEventListener("stalled", () => {
    if (started && !video.paused) waiting(true);
  }, { signal: abort.signal });
  video.addEventListener("pause", () => {
    waiting(false);
    persist(true);
  }, { signal: abort.signal });
  video.addEventListener("seeked", () => {
    waiting(false);
    controls();
    persist(true);
  }, { signal: abort.signal });
  video.addEventListener("ended", () => {
    ended = true;
    persist(true);
    waiting(false);
    message("انتهى الشرح. جرّب الدرس التفاعلي عندما تكون مستعدًا.");
  }, { signal: abort.signal });
  video.addEventListener("error", () => {
    if (started) fail();
  }, { signal: abort.signal });
  content.addEventListener("click", (event) => {
    const lesson = event.target.closest("[data-lesson]");
    if (lesson) {
      const changed = current?.id !== lesson.dataset.lesson;
      select(lesson.dataset.lesson);
      if (changed) {
        const heading = content.querySelector("#vl-lesson-title");
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
        if (matchMedia("(max-width:800px)").matches) heading.scrollIntoView({ block: "start" });
        content.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }
      return;
    }
    const action = event.target.closest("[data-video-action]")?.dataset.videoAction;
    if (!action) return;
    if (action === "play") play();
    if (action === "restart") play(true);
    if (action === "retry") {
      persist(true);
      resetMedia();
      play();
    }
    if (action === "back" && loaded) video.currentTime = Math.max(0, video.currentTime - 10);
    if (action === "forward" && loaded) video.currentTime = Math.min(video.duration, video.currentTime + 10);
    if (action === "fullscreen") {
      try {
        if (video.requestFullscreen) video.requestFullscreen().catch(() => message("يمكنك استخدام زر ملء الشاشة داخل المشغّل."));
        else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      } catch {
        message("يمكنك استخدام زر ملء الشاشة داخل المشغّل.");
      }
    }
    if (action === "pip" && loaded) {
      try {
        const task = document.pictureInPictureElement === video ? document.exitPictureInPicture() : video.requestPictureInPicture();
        task?.catch(() => message("يمكنك متابعة الفيديو داخل الصفحة."));
      } catch {
        message("يمكنك متابعة الفيديو داخل الصفحة.");
      }
    }
  }, { signal: abort.signal });
  content.querySelector(".vl-speed select").addEventListener("change", (event) => {
    speed = Number(event.target.value);
    video.playbackRate = speed;
    saved.speed = speed;
    if (started) persist(true);
    else {
      try {
        localStorage.setItem(key, JSON.stringify(saved));
      } catch {
      }
    }
    message("تم ضبط سرعة المشاهدة.");
  }, { signal: abort.signal });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && document.pictureInPictureElement !== video && video.webkitPresentationMode !== "picture-in-picture") video.pause();
  }, { signal: abort.signal });
  addEventListener("pagehide", () => persist(true), { signal: abort.signal });
  select(lessons.some((l) => l.id === requested) ? requested : lessons[0].id);
  return { select, destroy() {
    if (closed) return;
    persist(true);
    closed = true;
    abort.abort();
    video.pause();
    if (document.pictureInPictureElement === video) document.exitPictureInPicture().catch(() => {
    });
    video.removeAttribute("src");
    video.load();
  } };
}

return {mount:mountVideoLessons,key,lessons:[
  {
    "id": "types",
    "number": 1,
    "title": "أنواع البيانات",
    "description": "شرح أنواع البيانات وتطبيق على سؤال الامتحان.",
    "duration": 589.3666666667,
    "width": 1920,
    "height": 1080,
    "bytes": 37194781,
    "src": "https://ebromo2003-tech.github.io/TGN107/media/lessons/data-types-f0d1447c5bad.mp4",
    "poster": "brand/lessons/types.webp",
    "revision": "f0d1447c5bad",
    "topics": [
      "int",
      "float",
      "str",
      "bool",
      "list"
    ],
    "target": "types"
  },
  {
    "id": "operations",
    "number": 2,
    "title": "العمليات الحسابية",
    "description": "شرح العمليات الحسابية في بايثون.",
    "duration": 282.3333333333333,
    "width": 1920,
    "height": 1080,
    "bytes": 15586003,
    "src": "https://ebromo2003-tech.github.io/TGN107/media/lessons/operations-cbe4109c9344.mp4",
    "poster": "brand/lessons/operations.webp",
    "revision": "cbe4109c9344",
    "target": "operators"
  },
  {
    "id": "flowcharts",
    "number": 3,
    "title": "الخرائط التدفقية",
    "description": "شرح الخرائط التدفقية وقراءة مساراتها.",
    "duration": 759.3666666666667,
    "width": 1920,
    "height": 1080,
    "bytes": 46941337,
    "src": "https://ebromo2003-tech.github.io/TGN107/media/lessons/flowcharts-db6fb6e14d13.mp4",
    "poster": "brand/lessons/flowcharts.webp",
    "revision": "db6fb6e14d13",
    "target": "flow"
  },
  {
    "id": "conditions",
    "number": 4,
    "title": "الشروط واتخاذ القرار",
    "description": "شرح الشروط واتخاذ القرار في بايثون.",
    "duration": 621.2,
    "width": 1920,
    "height": 1080,
    "bytes": 30969870,
    "src": "https://ebromo2003-tech.github.io/TGN107/media/lessons/conditions-c02855dac7d5.mp4",
    "poster": "brand/lessons/conditions.webp",
    "revision": "c02855dac7d5",
    "target": "simple-if"
  },
  {
    "id": "loops",
    "number": 5,
    "title": "التكرار",
    "description": "شرح التكرار وتتبع خطوات الحلقة.",
    "duration": 857.3,
    "width": 1920,
    "height": 1080,
    "bytes": 39344851,
    "src": "https://ebromo2003-tech.github.io/TGN107/media/lessons/loops-15a31428d594.mp4",
    "poster": "brand/lessons/loops.webp",
    "revision": "15a31428d594",
    "target": "for-loop"
  },
  {
    "id": "functions",
    "number": 6,
    "title": "الدوال المهمة",
    "description": "شرح الدوال المهمة واستخدامها في المسائل.",
    "duration": 714.3,
    "width": 1920,
    "height": 1080,
    "bytes": 54590063,
    "src": "https://ebromo2003-tech.github.io/TGN107/media/lessons/functions-0b241cde209a.mp4",
    "poster": "brand/lessons/functions.webp",
    "revision": "0b241cde209a",
    "target": "functions"
  }
]};
})();
