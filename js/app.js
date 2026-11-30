/* global SOSNY */
(function () {
  const S = SOSNY;
  const app = document.getElementById("app");
  const topbar = document.getElementById("topbar");

  const state = {
    view: "home",
    house: null,
    extras: [],
    checkIn: null,
    checkOut: null,
    cal: null,
    quiz: { step: 1, who: null, vibe: null, budget: null, rec: null },
  };

  function todayISO() {
    const t = new Date();
    const y = t.getFullYear(), m = String(t.getMonth() + 1).padStart(2, "0"), d = String(t.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }
  function addDays(iso, n) {
    const dt = new Date(iso + "T00:00:00");
    dt.setDate(dt.getDate() + n);
    const y = dt.getFullYear(), m = String(dt.getMonth() + 1).padStart(2, "0"), d = String(dt.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }
  function html(s) {
    return String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  function renderTop(showBack) {
    topbar.innerHTML =
      (showBack ? '<button class="icon-btn" data-go="back" aria-label="Назад">←</button>' : "") +
      '<img src="img/logo.png" alt="Сосны">' +
      '<div class="brand"><b>СОСНЫ</b><span>база отдыха · демо</span></div>';
    topbar.classList.toggle("solid", state.view !== "home");
  }

  function go(view, extra) {
    if (view === "back") {
      if (state.view === "summary") view = "extras";
      else if (state.view === "extras") view = "calendar";
      else if (state.view === "calendar") view = state.quiz.rec ? "result" : "home";
      else if (state.view === "result") view = "quiz";
      else view = "home";
    }
    state.view = view;
    if (extra) Object.assign(state, extra);
    draw();
    window.scrollTo(0, 0);
  }

  function openBot(ev) {
    if (ev) ev.preventDefault();
    let url;
    try {
      url = S.bookingUrl(state.house, state.checkIn, state.checkOut, state.extras);
    } catch (e) {
      alert(e.message);
      return;
    }
    const wa = window.WebApp;
    if (wa && typeof wa.openMaxLink === "function") {
      wa.openMaxLink(url);
      return;
    }
    window.location.href = url;
  }

  /* ---------- views ---------- */
  function viewHome() {
    const houses = Object.values(S.HOUSES).map((h) => `
      <article class="card">
        <img src="${h.photo}" alt="${html(h.title)}">
        <div class="body">
          <h3>${html(h.title)}</h3>
          <div class="meta">до ${h.guests_max} гостей · ${html(h.about)}</div>
          <div class="price">${S.rub(h.price)} / ночь</div>
          <button class="btn btn-green" data-house="${h.id}">Выбрать этот дом</button>
        </div>
      </article>`).join("");
    const extras = Object.values(S.EXTRAS).map((e) => `
      <div class="extra">
        <div class="ico">${e.ico}</div>
        <div>
          <b>${html(e.title)}</b>
          <span>${S.rub(e.price)}${e.per === "night" ? " / ночь" : " за проживание"}</span>
        </div>
      </div>`).join("");
    return `
      <section class="hero">
        <img src="img/hero.jpg" alt="Сосны среди леса на закате">
        <div class="veil"></div>
        <div class="copy">
          <span class="badge">демо</span>
          <h1>Тишина сосен и свет окон</h1>
          <p>Три дома у леса и озера. Выберите даты — оформим бронь в MAX.</p>
        </div>
      </section>
      <button class="btn btn-gold" data-go="quiz">✨ Подобрать дом</button>
      <p class="hint">${html(S.PLACE_NOTE)}</p>
      <h2 class="section-title">Дома</h2>
      <div class="cards">${houses}</div>
      <h2 class="section-title">Услуги</h2>
      <div class="extras">${extras}</div>`;
  }

  function viewQuiz() {
    const q = state.quiz;
    let title, items, key;
    if (q.step === 1) {
      title = "С кем вы едете?";
      key = "who";
      items = Object.entries(S.COMPANIONS).map(([id, c]) => ({ id, label: c.label }));
    } else if (q.step === 2) {
      title = "Чего хочется больше всего?";
      key = "vibe";
      items = Object.entries(S.VIBES).map(([id, c]) => ({ id, label: c.label }));
    } else {
      title = "Какой бюджет за ночь вам комфортен?";
      key = "budget";
      items = Object.entries(S.budgetBands()).map(([id, c]) => ({ id, label: c.title }));
    }
    const choices = items.map((it) =>
      `<button class="choice${q[key] === it.id ? " on" : ""}" data-quiz="${key}:${it.id}">${html(it.label)}</button>`
    ).join("");
    return `
      <div class="quiz-step">
        <div class="dots"><i class="${q.step >= 1 ? "on" : ""}"></i><i class="${q.step >= 2 ? "on" : ""}"></i><i class="${q.step >= 3 ? "on" : ""}"></i></div>
        <h2>✨ Подберём дом</h2>
        <p>${html(title)}</p>
        <div class="choices">${choices}</div>
      </div>`;
  }

  function viewResult() {
    const rec = state.quiz.rec;
    const h = S.HOUSES[rec.house_id];
    const ex = rec.extras.length
      ? rec.extras.map((k) => S.EXTRAS[k].title).join(", ")
      : "дополнительные услуги можно добавить позже";
    return `
      <h2>Вам подойдёт ${html(h.title)}</h2>
      <img class="result-photo" src="${h.photo}" alt="">
      <p class="meta">До ${h.guests_max} гостей · ${S.rub(h.price)} / ночь. ${html(h.about)}</p>
      <p class="reason">${html(rec.reason)}</p>
      <p class="hint">Предлагаем услуги: ${html(ex)}.</p>
      <button class="btn btn-gold" data-go="calendar" data-from-quiz="1">📅 Выбрать даты</button>
      <button class="btn btn-ghost" data-go="home">🏘️ Показать все дома</button>`;
  }

  function viewCalendar() {
    const base = state.cal || (state.checkIn || todayISO()).slice(0, 7) + "-01";
    const [yy, mm] = [Number(base.slice(0, 4)), Number(base.slice(5, 7))];
    const first = new Date(yy, mm - 1, 1);
    const lastDay = new Date(yy, mm, 0).getDate();
    const startDow = (first.getDay() + 6) % 7; // Monday=0
    const months = ["Январь","Февраль","Март","Апрель","Май","Июнь","Июль","Август","Сентябрь","Октябрь","Ноябрь","Декабрь"];
    const today = todayISO();
    const horizon = addDays(today, S.BOOKING_HORIZON_DAYS);
    let cells = "";
    for (let i = 0; i < startDow; i++) cells += "<div></div>";
    for (let d = 1; d <= lastDay; d++) {
      const iso = yy + "-" + String(mm).padStart(2, "0") + "-" + String(d).padStart(2, "0");
      let cls = "day", disabled = "";
      if (iso < today || iso > horizon) { disabled = " disabled"; }
      if (state.checkIn === iso) cls += " in";
      else if (state.checkOut === iso) cls += " out";
      else if (state.checkIn && state.checkOut && iso > state.checkIn && iso < state.checkOut) cls += " range";
      if (state.checkIn && !state.checkOut) {
        const n = S.nightsBetween(state.checkIn, iso);
        if (iso <= state.checkIn || n > S.MAX_NIGHTS) {
          /* still clickable if earlier to reset start, not if too far after */
          if (iso > state.checkIn && n > S.MAX_NIGHTS) disabled = " disabled";
        }
      }
      cells += `<button class="${cls}" data-day="${iso}"${disabled}>${d}</button>`;
    }
    const prev = new Date(yy, mm - 2, 1);
    const next = new Date(yy, mm, 1);
    const prevIso = prev.getFullYear() + "-" + String(prev.getMonth() + 1).padStart(2, "0") + "-01";
    const nextIso = next.getFullYear() + "-" + String(next.getMonth() + 1).padStart(2, "0") + "-01";
    const range = state.checkIn && state.checkOut
      ? `Заезд ${S.fmtDate(state.checkIn)} · выезд ${S.fmtDate(state.checkOut)} (${S.nightsBetween(state.checkIn, state.checkOut)} ноч.)`
      : state.checkIn
        ? `Заезд ${S.fmtDate(state.checkIn)}. Теперь выберите дату выезда (до ${S.MAX_NIGHTS} ночей).`
        : "Выберите дату заезда, затем дату выезда.";
    const h = S.HOUSES[state.house] || {};
    return `
      <h2>${html(h.title || "Даты")}</h2>
      <p class="hint">Актуальное наличие проверит бот при оформлении. В календаре показаны свободные дни горизонта бронирования, без занятости других гостей.</p>
      <p class="meta">${html(range)}</p>
      <div class="cal-head">
        <button data-cal="${prevIso}" aria-label="Предыдущий месяц">‹</button>
        <b class="serif">${months[mm - 1]} ${yy}</b>
        <button data-cal="${nextIso}" aria-label="Следующий месяц">›</button>
      </div>
      <div class="cal-grid">
        <div class="dow">Пн</div><div class="dow">Вт</div><div class="dow">Ср</div>
        <div class="dow">Чт</div><div class="dow">Пт</div><div class="dow">Сб</div><div class="dow">Вс</div>
        ${cells}
      </div>
      ${state.checkIn && state.checkOut ? '<button class="btn btn-gold" style="margin-top:16px" data-go="extras">Дальше — услуги</button>' : ""}`;
  }

  function viewExtras() {
    const selected = new Set(state.extras);
    const items = Object.values(S.EXTRAS).map((e) => `
      <button class="extra${selected.has(e.id) ? " on" : ""}" data-extra="${e.id}" type="button">
        <div class="ico">${e.ico}</div>
        <div>
          <b>${html(e.title)}</b>
          <span>${S.rub(e.price)}${e.per === "night" ? " / ночь" : " за проживание"}</span>
        </div>
      </button>`).join("");
    return `
      <h2>Добавить услуги?</h2>
      <p class="meta">Нажмите, чтобы включить или выключить.</p>
      <div class="extras">${items}</div>
      <button class="btn btn-gold" data-go="summary">К итогу</button>
      <button class="btn btn-ghost" data-go="calendar">📅 Изменить даты</button>`;
  }

  function viewSummary() {
    const h = S.HOUSES[state.house];
    const nights = S.nightsBetween(state.checkIn, state.checkOut);
    const total = S.bookingTotal(state.house, state.checkIn, state.checkOut, state.extras);
    const prepay = S.prepayment(total);
    const ex = state.extras.map((k) => S.EXTRAS[k].title).join(", ") || "нет";
    let payload = "";
    try { payload = S.encodeBooking(state.house, state.checkIn, state.checkOut, state.extras); }
    catch (e) { payload = ""; }
    return `
      <h2>Проверьте бронь</h2>
      <img class="result-photo" src="${h.photo}" alt="">
      <ul class="summary-box">
        <li><span>Дом</span><span>${html(h.title)}</span></li>
        <li><span>Даты</span><span>${S.fmtDate(state.checkIn)} — ${S.fmtDate(state.checkOut)} (${nights} ноч.)</span></li>
        <li><span>Услуги</span><span>${html(ex)}</span></li>
        <li><span>Итого</span><span>${S.rub(total)}</span></li>
        <li class="total"><span>Предоплата ${S.PREPAY_PERCENT}%</span><b>${S.rub(prepay)}</b></li>
        <li><span>Остаток при заезде</span><span>${S.rub(total - prepay)}</span></li>
      </ul>
      <p class="hint">Наличие дат подтвердит бот. Оформление и оплата — в чате «База отдыха Сосны».</p>
      <button class="btn btn-gold" id="open-bot">Оформить в боте</button>
      <button class="btn btn-ghost" data-go="calendar">📅 Изменить даты</button>`;
  }

  function draw() {
    renderTop(state.view !== "home");
    const views = { home: viewHome, quiz: viewQuiz, result: viewResult, calendar: viewCalendar, extras: viewExtras, summary: viewSummary };
    app.innerHTML = (views[state.view] || viewHome)();
    wire();
  }

  function wire() {
    topbar.querySelector("[data-go]") && topbar.querySelector("[data-go]").addEventListener("click", () => go("back"));
    app.querySelectorAll("[data-go]").forEach((el) => el.addEventListener("click", () => {
      if (el.getAttribute("data-from-quiz") && state.quiz.rec) {
        state.house = state.quiz.rec.house_id;
        state.extras = state.quiz.rec.extras.slice();
        state.checkIn = state.checkOut = null;
      }
      go(el.getAttribute("data-go"));
    }));
    app.querySelectorAll("[data-house]").forEach((el) => el.addEventListener("click", () => {
      state.house = el.getAttribute("data-house");
      state.extras = [];
      state.checkIn = state.checkOut = null;
      state.quiz.rec = null;
      go("calendar");
    }));
    app.querySelectorAll("[data-quiz]").forEach((el) => el.addEventListener("click", () => {
      const [key, id] = el.getAttribute("data-quiz").split(":");
      state.quiz[key] = id;
      if (key === "who") { state.quiz.step = 2; go("quiz"); }
      else if (key === "vibe") { state.quiz.step = 3; go("quiz"); }
      else {
        state.quiz.rec = S.recommend(state.quiz.who, state.quiz.vibe, state.quiz.budget);
        go("result");
      }
    }));
    app.querySelectorAll("[data-cal]").forEach((el) => el.addEventListener("click", () => {
      state.cal = el.getAttribute("data-cal");
      go("calendar");
    }));
    app.querySelectorAll("[data-day]").forEach((el) => el.addEventListener("click", () => {
      const iso = el.getAttribute("data-day");
      if (!state.checkIn || (state.checkIn && state.checkOut) || iso <= state.checkIn) {
        state.checkIn = iso;
        state.checkOut = null;
      } else {
        state.checkOut = iso;
      }
      go("calendar");
    }));
    app.querySelectorAll("[data-extra]").forEach((el) => el.addEventListener("click", () => {
      const id = el.getAttribute("data-extra");
      const i = state.extras.indexOf(id);
      if (i >= 0) state.extras.splice(i, 1);
      else state.extras.push(id);
      state.extras = S.normalizeExtras(state.extras);
      go("extras");
    }));
    const ob = document.getElementById("open-bot");
    if (ob) ob.addEventListener("click", openBot);
  }

  function applyPreview() {
    const q = new URLSearchParams(location.search).get("preview");
    if (!q) return;
    const today = todayISO();
    const ci = addDays(today, 8);
    const co = addDays(today, 11);
    if (q === "quiz") { state.view = "quiz"; state.quiz.step = 1; }
    else if (q === "quiz2") { state.view = "quiz"; state.quiz.step = 2; state.quiz.who = "couple"; }
    else if (q === "quiz3") { state.view = "quiz"; state.quiz.step = 3; state.quiz.who = "couple"; state.quiz.vibe = "quiet"; }
    else if (q === "result") {
      state.quiz = { step: 3, who: "couple", vibe: "quiet", budget: "low", rec: S.recommend("couple", "quiet", "low") };
      state.view = "result";
    } else if (q === "calendar") {
      state.house = "les"; state.view = "calendar"; state.checkIn = ci;
    } else if (q === "summary") {
      state.house = "les"; state.extras = ["banya"]; state.checkIn = ci; state.checkOut = co; state.view = "summary";
    } else {
      state.view = "home";
    }
  }

  applyPreview();
  draw();
})();
