/** Данные и логика, совпадающие с content.py / quiz.py / deeplink.py бота. */
(function (global) {
  const PLACE_NAME = "База отдыха «Сосны»";
  const PLACE_NOTE = "Демо-мини-приложение. Объект вымышленный, оплата оформляется в боте и только тестовая.";
  const PREPAY_PERCENT = 30;
  const MAX_NIGHTS = 14;
  const BOOKING_HORIZON_DAYS = 180;
  const BOT_USERNAME = "se15223268_bot";
  const START_MAX_LEN = 128;

  const HOUSES = {
    les: {
      id: "les", title: "Дом «Лесной»", guests_max: 4, price: 6500,
      about: "Дом с камином и террасой у леса, 2 спальни.",
      photo: "img/house-les.jpg",
    },
    ozero: {
      id: "ozero", title: "Дом «У озера»", guests_max: 6, price: 9000,
      about: "Большой дом с видом на озеро, кухня-гостиная, 3 спальни.",
      photo: "img/house-ozero.jpg",
    },
    para: {
      id: "para", title: "Домик «Для двоих»", guests_max: 2, price: 4500,
      about: "Небольшой домик с большой кроватью и панорамным окном.",
      photo: "img/house-para.jpg",
    },
  };

  const EXTRAS = {
    banya: { id: "banya", title: "Баня (3 часа)", price: 3000, per: "stay", ico: "🧖" },
    breakfast: { id: "breakfast", title: "Завтрак на всех", price: 900, per: "night", ico: "🍳" },
    sup: { id: "sup", title: "Прокат сапборда", price: 1500, per: "stay", ico: "🏄" },
  };

  const COMPANIONS = {
    couple: { title: "вдвоём", guests: 2, label: "👫 Вдвоём" },
    family: { title: "семья с детьми", guests: 4, label: "👨‍👩‍👧‍👦 Семья с детьми" },
    friends: { title: "компания друзей", guests: 6, label: "🎉 Компания друзей" },
  };
  const VIBES = {
    quiet: { title: "тишина и природа", label: "🌲 Тишина и природа" },
    banya: { title: "баня и отдых", label: "🔥 Баня и отдых" },
    party: { title: "весёлая компания", label: "🎶 Весёлая компания" },
  };
  const VIBE_POINTS = {
    quiet: { les: 4, para: 3, ozero: 1 },
    banya: { les: 3, para: 2, ozero: 2 },
    party: { les: 1, para: 0, ozero: 4 },
  };

  function rub(amount) {
    return String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₽";
  }

  function nightsBetween(a, b) {
    const ms = Date.parse(b + "T00:00:00") - Date.parse(a + "T00:00:00");
    return Math.round(ms / 86400000);
  }

  function extrasCost(extras, nights) {
    let t = 0;
    for (const key of extras) {
      const e = EXTRAS[key];
      if (!e) continue;
      t += e.price * (e.per === "night" ? nights : 1);
    }
    return t;
  }

  function bookingTotal(houseId, checkIn, checkOut, extras) {
    const nights = nightsBetween(checkIn, checkOut);
    if (nights < 1) throw new Error("Дата выезда должна быть позже даты заезда");
    if (nights > MAX_NIGHTS) throw new Error("В демо можно забронировать не больше " + MAX_NIGHTS + " ночей");
    return HOUSES[houseId].price * nights + extrasCost(extras || [], nights);
  }

  function prepayment(total, percent) {
    percent = percent == null ? PREPAY_PERCENT : percent;
    return Math.ceil((total * percent) / 100);
  }

  function budgetBands() {
    const prices = Object.values(HOUSES).map((h) => h.price).sort((a, b) => a - b);
    const lo = Math.floor((prices[0] + prices[1]) / 2);
    const hi = Math.floor((prices[prices.length - 2] + prices[prices.length - 1]) / 2);
    return {
      low: { id: "low", title: "до " + rub(lo) + " / ночь", min: 0, max: lo },
      mid: { id: "mid", title: rub(lo) + " – " + rub(hi) + " / ночь", min: lo, max: hi },
      high: { id: "high", title: "от " + rub(hi) + " / ночь", min: hi, max: 1e9 },
    };
  }

  function inBudget(price, band) {
    if (band.id === "low") return price <= band.max;
    if (band.id === "high") return price >= band.min;
    return band.min < price && price <= band.max;
  }

  function recommend(who, vibe, budget) {
    const bands = budgetBands();
    const band = bands[budget];
    const need = COMPANIONS[who].guests;
    const scores = {};
    for (const hid of Object.keys(HOUSES)) {
      const h = HOUSES[hid];
      let score = 0;
      if (h.guests_max >= need) {
        score += 4;
        const extra = h.guests_max - need;
        if (extra === 0) score += 2;
        else if (extra <= 2) score += 1;
      } else score -= 3;
      if (inBudget(h.price, band)) score += 4;
      else if (h.price < band.min) score += 1;
      else score -= 2;
      score += (VIBE_POINTS[vibe] || {})[hid] || 0;
      scores[hid] = score;
    }
    let best = Object.keys(HOUSES)[0];
    for (const hid of Object.keys(HOUSES)) {
      const better = scores[hid] > scores[best]
        || (scores[hid] === scores[best] && (HOUSES[hid].guests_max >= need) - (HOUSES[best].guests_max >= need) > 0);
      if (better) best = hid;
    }
    const extras = [];
    if (vibe === "banya") extras.push("banya");
    if (who === "family") extras.push("breakfast");
    if (vibe === "party" || (who === "friends" && best === "ozero")) extras.push("sup");
    const unique = [];
    for (const x of extras) if (!unique.includes(x) && EXTRAS[x]) unique.push(x);
    const h = HOUSES[best];
    const whoT = COMPANIONS[who].title;
    const vibeT = VIBES[vibe].title;
    const fits = inBudget(h.price, band);
    const money = fits
      ? "цена " + rub(h.price) + " за ночь входит в выбранный диапазон (" + band.title + ")"
      : "по цене " + rub(h.price) + " за ночь это ближайший вариант к диапазону «" + band.title + "»";
    const place = best === "para"
      ? "Это самый камерный домик: большая кровать и панорамное окно."
      : best === "les"
        ? "Дом стоит у леса, с камином и террасой — спокойно и по-домашнему."
        : "Большой дом с видом на озеро и просторной кухней-гостиной.";
    const reason = "Для компании «" + whoT + "» и запроса «" + vibeT + "» лучше всего подходит " + h.title
      + ": вместимость до " + h.guests_max + " человек, " + money + ". " + place;
    return { house_id: best, reason, extras: unique, scores };
  }

  function ymd(iso) { return iso.replace(/-/g, ""); }

  function normalizeExtras(extras) {
    const set = new Set(extras || []);
    return Object.keys(EXTRAS).filter((k) => set.has(k));
  }

  function encodeBooking(houseId, checkIn, checkOut, extras) {
    if (!HOUSES[houseId]) throw new Error("Неизвестный дом");
    bookingTotal(houseId, checkIn, checkOut, extras || []);
    const extraPart = normalizeExtras(extras).join("-");
    let payload = "b_" + houseId + "_" + ymd(checkIn) + "_" + ymd(checkOut);
    if (extraPart) payload += "_" + extraPart;
    if (payload.length > START_MAX_LEN || !/^[A-Za-z0-9_-]+$/.test(payload)) {
      throw new Error("Не удалось упаковать бронь в лимит диплинка MAX");
    }
    return payload;
  }

  function bookingUrl(houseId, checkIn, checkOut, extras) {
    return "https://max.ru/" + BOT_USERNAME + "?start=" + encodeBooking(houseId, checkIn, checkOut, extras);
  }

  function fmtDate(iso) {
    const [y, m, d] = iso.split("-");
    return d + "." + m + "." + y;
  }

  global.SOSNY = {
    PLACE_NAME, PLACE_NOTE, PREPAY_PERCENT, MAX_NIGHTS, BOOKING_HORIZON_DAYS,
    BOT_USERNAME, START_MAX_LEN, HOUSES, EXTRAS, COMPANIONS, VIBES,
    rub, nightsBetween, bookingTotal, prepayment, budgetBands, recommend,
    encodeBooking, bookingUrl, fmtDate, normalizeExtras,
  };
})(window);
