// TGN 108 — same-site PDF.js viewer. Only the reading position and edition identifier persist.
import * as pdfjs from "./vendor/pdfjs/pdf.min.mjs";
pdfjs.GlobalWorkerOptions.workerSrc = new URL("./vendor/pdfjs/pdf.worker.min.mjs", import.meta.url).href;
let activeReader = null;
const paths = { close: "m6 6 12 12M6 18 18 6", next: "M20 12H4m6-6-6 6 6 6", previous: "M4 12h16m-6-6 6 6-6 6", plus: "M5 12h14M12 5v14", minus: "M5 12h14", fit: "M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4", download: "M12 3v12m-5-5 5 5 5-5M5 17v4h14v-4", retry: "M4 4v6h6M4 10a8 8 0 1 1 1 8" };
const icon = (kind) => '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + paths[kind] + '"/></svg>';
const tool = (kind, label, extra = "") => '<button type="button" class="br-tool" data-reader="' + kind + '" aria-label="' + label + '" title="' + label + '" ' + extra + ">" + icon(kind) + "</button>";
// A small, blank PDF lets students correct a typo without downloading the full edition.
// The full document still requires its own successful password check.
export async function checkCode(data,password,signal) {
  signal.throwIfAborted();
  const task = pdfjs.getDocument({data,password,isEvalSupported:false});
  try {
    await task.promise;
  } finally {
    await task.destroy().catch(()=>{});
  }
}
export async function prepareBooklet({ data, password, sha256, edition, signal }) {
  const bytes = new Uint8Array(data), digest = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
  if (digest !== sha256) throw Error("Booklet source does not match uploaded file");
  signal.throwIfAborted();
  const task = pdfjs.getDocument({ data: bytes.slice(), password, isEvalSupported: false, useSystemFonts: true, wasmUrl: new URL("./vendor/pdfjs/wasm/", import.meta.url).href });
  password = "";
  const abort = () => task.destroy().catch(() => {
  });
  signal.addEventListener("abort", abort, { once: true });
  try {
    const pdf = await task.promise;
    const dimensions = [], numbers = new Map();
    const destinations = await pdf.getDestinations();
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n), v = page.getViewport({ scale: 1 });
      numbers.set(page.ref.num,n);
      dimensions.push({ width: v.width, height: v.height, links: await page.getAnnotations({intent:"display"}) });
    }
    // Only local page destinations and the course's practice link are interactive.
    for (const info of dimensions) {
      info.links = info.links.filter(link => {
        if (link.subtype !== "Link") return false;
        if ([link.url,link.unsafeUrl].includes("https://ebromo2003-tech.github.io/TGN108/#practice")) return true;
        const destination = typeof link.dest === "string" ? destinations.get(link.dest) : link.dest;
        if (!destination) return false;
        link.pageNumber = numbers.get(destination[0]?.num);
        return Boolean(link.pageNumber);
      });
    }
    let url = null;
    return { pdf, dimensions, sha256, edition, downloadURL() {
      return url ||= URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    }, async destroy() {
      if (url) URL.revokeObjectURL(url);
      url = null;
      await task.destroy();
    } };
  } catch (error) {
    await task.destroy().catch(() => {
    });
    throw error;
  } finally {
    signal.removeEventListener("abort", abort);
  }
}
export function openBookletReader(session) {
  activeReader?.close();
  const stateKey = "tgn108." + session.edition + ".reading.v1";
  const returnFocus = document.activeElement, siteY = scrollY, siteX = scrollX, root = document.createElement("dialog");
  root.id = "booklet-reader";
  root.className = "br-reader";
  root.setAttribute("aria-labelledby", "br-title");
  root.setAttribute("aria-describedby", "br-description");
  let page = 1, zoom = 1, epoch = 0, closed = false, rendering = false, renderTask = null, queue = [], raf = 0, resizeTimer = null, saveTimer = null, downloadAnchor = null, lastLayoutWidth = 0;
  try {
    const stored = JSON.parse(localStorage.getItem(stateKey) || "null");
    // Both 32-page editions retain their pagination across layout-only revisions.
    if (Number.isInteger(stored?.page) && (stored.sha256 === session.sha256 || session.pdf.numPages === 32))
      page = Math.max(1, Math.min(session.pdf.numPages, stored.page));
  } catch {
  }
  root.innerHTML = '<header class="br-header"><div class="br-heading"><span class="br-course">تقن 108</span><h2 id="br-title">المذكرة الأصلية</h2><p id="br-description">تصفّح الصفحات داخل الموقع.</p></div><div class="br-header-actions">' + tool("download", "تنزيل الملف المحمي برمز الوصول") + tool("close", "إغلاق المذكرة والعودة للمراجعة") + '</div></header><div class="br-toolbar" role="toolbar" aria-label="أدوات تصفّح المذكرة"><div class="br-page-controls">' + tool("previous", "الصفحة السابقة") + '<label class="br-page-label">الصفحة<select id="br-page-select" aria-label="الانتقال إلى صفحة">' + Array.from({ length: session.pdf.numPages }, (_, i) => '<option value="' + (i + 1) + '">' + (i + 1) + "</option>").join("") + '</select></label><span class="br-page-total">من <bdi>' + session.pdf.numPages + "</bdi></span>" + tool("next", "الصفحة التالية") + '</div><div class="br-zoom-controls">' + tool("minus", "تصغير الصفحة") + '<output class="br-zoom-label" aria-label="مستوى التكبير">100%</output>' + tool("plus", "تكبير الصفحة") + '<button type="button" class="br-fit" data-reader="fit" aria-label="ملاءمة الصفحة للعرض" title="ملاءمة العرض">' + icon("fit") + '<span>ملاءمة العرض</span></button></div></div><div class="br-viewport" tabindex="0" role="region" aria-label="صفحات المذكرة؛ مرّر للقراءة"><div class="br-pages">' + session.dimensions.map((_, i) => '<section class="br-page" data-page="' + (i + 1) + '" aria-label="الصفحة ' + (i + 1) + " من " + session.pdf.numPages + '"><span class="br-page-placeholder" aria-hidden="true"><span class="br-page-loading"></span></span></section>').join("") + '</div></div><footer class="br-footer"><span class="br-reading-status" role="status" aria-live="polite"></span><span class="br-local-hint">يُحفظ موضع القراءة على هذا الجهاز.</span></footer>';
  if (session.edition === "practice") root.querySelector("#br-title").textContent = "مذكرة التدريب";
  document.body.append(root);
  const viewport = root.querySelector(".br-viewport"), pages = root.querySelector(".br-pages"), items = [...root.querySelectorAll(".br-page")], select = root.querySelector("#br-page-select"), status = root.querySelector(".br-reading-status");
  root.showModal();
  const writer = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        localStorage.setItem(stateKey, JSON.stringify({ sha256: session.sha256, page }));
      } catch {
      }
    }, 180);
  };
  function controls() {
    select.value = String(page);
    root.querySelector("[data-reader=previous]").disabled = page === 1;
    root.querySelector("[data-reader=next]").disabled = page === session.pdf.numPages;
    root.querySelector("[data-reader=minus]").disabled = zoom <= 0.75;
    root.querySelector("[data-reader=plus]").disabled = zoom >= 2.5;
    root.querySelector(".br-zoom-label").textContent = Math.round(zoom * 100) + "%";
    status.textContent = "الصفحة " + page + " من " + session.pdf.numPages;
  }
  function near() {
    const top = viewport.scrollTop, bottom = top + viewport.clientHeight;
    return items.filter((item) => item.offsetTop + item.offsetHeight >= top - viewport.clientHeight * 0.65 && item.offsetTop <= bottom + viewport.clientHeight * 0.65).map((item) => Number(item.dataset.page));
  }
  function discard(item) {
    item.querySelectorAll(".br-link").forEach(link=>link.remove());
    const canvas = item.querySelector("canvas");
    if (canvas) {
      canvas.width = 0;
      canvas.height = 0;
      canvas.remove();
    }
    item.dataset.ready = "false";
  }
  function attachLinks(item,n,view) {
    for (const link of session.dimensions[n-1].links) {
      const [x1,y1] = view.convertToViewportPoint(link.rect[0],link.rect[1]);
      const [x2,y2] = view.convertToViewportPoint(link.rect[2],link.rect[3]);
      const control = document.createElement(link.pageNumber ? "button" : "a");
      control.className = "br-link";
      Object.assign(control.style,{
        left:Math.min(x1,x2)+"px",top:Math.min(y1,y2)+"px",
        width:Math.abs(x1-x2)+"px",height:Math.abs(y1-y2)+"px"
      });
      if (link.pageNumber) {
        control.type = "button";
        control.dataset.to = link.pageNumber;
        control.title = link.pageNumber === 2 ? "العودة إلى الفهرس" : "الانتقال إلى الصفحة " + link.pageNumber;
        control.addEventListener("click",()=>{
          viewport.focus({preventScroll:true});
          jump(link.pageNumber);
        });
      } else {
        control.href = "#practice";
        control.title = "اختبر نفسك في تقن 108";
      }
      control.setAttribute("aria-label",control.title);
      item.append(control);
    }
  }
  function schedule() {
    if (closed) return;
    const candidates = near(), keep = /* @__PURE__ */ new Set([...candidates, page - 1, page, page + 1]);
    for (const item of items) if (!keep.has(Number(item.dataset.page))) discard(item);
    queue = [page, ...candidates].filter((n, i, a) => n >= 1 && n <= items.length && a.indexOf(n) === i && items[n - 1].dataset.ready !== "true");
    drain();
  }
  async function drain() {
    if (rendering || closed) return;
    rendering = true;
    while (queue.length && !closed) {
      const n = queue.shift(), item = items[n - 1], generation = epoch;
      if (item.dataset.ready === "true") continue;
      try {
        const pdfPage = await session.pdf.getPage(n);
        if (closed || generation !== epoch) continue;
        const scale = item.clientWidth / session.dimensions[n - 1].width, v = pdfPage.getViewport({ scale }), ratio = Math.min(devicePixelRatio || 1, 2, 2400 / v.width), canvas = document.createElement("canvas");
        canvas.width = Math.floor(v.width * ratio);
        canvas.height = Math.floor(v.height * ratio);
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", "الصفحة " + n + " من المذكرة");
        canvas.style.width = v.width + "px";
        canvas.style.height = v.height + "px";
        renderTask = pdfPage.render({ canvasContext: canvas.getContext("2d"), viewport: v, transform: ratio === 1 ? null : [ratio, 0, 0, ratio, 0, 0] });
        await renderTask.promise;
        renderTask = null;
        if (closed || generation !== epoch) {
          canvas.width = 0;
          continue;
        }
        item.querySelector(".br-page-error")?.remove();
        item.querySelector("canvas")?.remove();
        item.append(canvas);
        attachLinks(item,n,v);
        item.dataset.ready = "true";
      } catch (error) {
        renderTask = null;
        if (closed || generation !== epoch || error.name === "RenderingCancelledException") continue;
        item.dataset.ready = "error";
        if (!item.querySelector(".br-page-error")) {
          const box = document.createElement("div");
          box.className = "br-page-error";
          box.innerHTML = '<p>تعذّر عرض هذه الصفحة.</p><button type="button" data-reader="retry" data-page="' + n + '">إعادة المحاولة</button>';
          item.append(box);
        }
      }
    }
    rendering = false;
  }
  function layout() {
    if (closed) return;
    lastLayoutWidth = viewport.clientWidth;
    const old = items[page - 1], fraction = old.offsetHeight ? (viewport.scrollTop - old.offsetTop) / old.offsetHeight : 0;
    epoch++;
    renderTask?.cancel();
    const width = Math.round(Math.min(960, Math.max(200, viewport.clientWidth - 40)) * zoom);
    pages.style.width = Math.max(viewport.clientWidth, width + 40) + "px";
    for (let i = 0; i < items.length; i++) {
      discard(items[i]);
      items[i].style.width = width + "px";
      items[i].style.height = width * session.dimensions[i].height / session.dimensions[i].width + "px";
    }
    viewport.scrollTop = Math.max(0, items[page - 1].offsetTop + fraction * items[page - 1].offsetHeight);
    viewport.scrollLeft = Math.max(0, (pages.clientWidth - viewport.clientWidth) / 2);
    controls();
    schedule();
  }
  function jump(n) {
    page = Math.max(1, Math.min(session.pdf.numPages, n));
    controls();
    viewport.scrollTo({ top: Math.max(0, items[page - 1].offsetTop - 16), behavior: "instant" });
    writer();
    schedule();
  }
  function scroll() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const top = viewport.scrollTop, bottom = top + viewport.clientHeight;
      let best = page, area = -1;
      for (let i = 0; i < items.length; i++) {
        const visible = Math.max(0, Math.min(bottom, items[i].offsetTop + items[i].offsetHeight) - Math.max(top, items[i].offsetTop));
        if (visible > area || visible === area && i + 1 === page) {
          area = visible;
          best = i + 1;
        }
      }
      if (viewport.scrollHeight - bottom <= 1) best = items.length;
      if (top <= 1) best = 1;
      if (best !== page) {
        page = best;
        controls();
        writer();
      }
      schedule();
    });
  }
  const observer = new ResizeObserver(() => {
    if (viewport.clientWidth === lastLayoutWidth) {
      schedule();
      return;
    }
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layout, 100);
  });
  observer.observe(viewport);
  viewport.addEventListener("scroll", scroll, { passive: true });
  select.addEventListener("change", () => jump(Number(select.value)));
  root.addEventListener("click", (event) => {
    const control = event.target.closest("[data-reader]");
    if (!control || control.disabled) return;
    switch (control.dataset.reader) {
      case "close":
        root.close();
        break;
      case "previous":
        jump(page - 1);
        break;
      case "next":
        jump(page + 1);
        break;
      case "plus":
        zoom = Math.min(2.5, Math.round((zoom + 0.25) * 100) / 100);
        layout();
        break;
      case "minus":
        zoom = Math.max(0.75, Math.round((zoom - 0.25) * 100) / 100);
        layout();
        break;
      case "fit":
        zoom = 1;
        layout();
        break;
      case "retry":
        items[Number(control.dataset.page) - 1].querySelector(".br-page-error")?.remove();
        schedule();
        break;
      case "download":
        downloadAnchor = document.createElement("a");
        downloadAnchor.href = session.downloadURL();
        downloadAnchor.download = session.edition === "practice" ? "TGN 108 - Practice.pdf" : "TGN 108.pdf";
        downloadAnchor.click();
        downloadAnchor = null;
        break;
    }
  });
  root.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest("input,select,button")) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      jump(page + 1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      jump(page - 1);
    }
  });
  const closeOnRoute = () => {
    if (root.open) root.close();
  };
  addEventListener("hashchange", closeOnRoute);
  addEventListener("pagehide", closeOnRoute);
  function close() {
    if (closed) return;
    closed = true;
    removeEventListener("hashchange", closeOnRoute);
    removeEventListener("pagehide", closeOnRoute);
    observer.disconnect();
    clearTimeout(resizeTimer);
    clearTimeout(saveTimer);
    cancelAnimationFrame(raf);
    renderTask?.cancel();
    try {
      localStorage.setItem(stateKey, JSON.stringify({ sha256: session.sha256, page }));
    } catch {
    }
    session.destroy().catch(() => {
    });
    root.remove();
    if (activeReader?.root === root) activeReader = null;
    if (returnFocus?.isConnected) window.scrollTo({ left: siteX, top: siteY, behavior: "instant" });
    if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
  }
  root.addEventListener("close", close, { once: true });
  activeReader = { root, close: () => {
    if (root.open) root.close();
    else close();
  } };
  root.dataset.sourceSha256 = session.sha256;
  layout();
  jump(page);
  requestAnimationFrame(() => root.querySelector("[data-reader=close]")?.focus({ preventScroll: true }));
  return activeReader;
}
