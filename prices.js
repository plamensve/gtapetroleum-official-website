(() => {
  "use strict";
  // This is a publishable key, not the Business Central webhook secret.
  // RLS and database grants restrict it to reading the current public list.
  const endpoint = "https://mzcvkzdigxazpcexummw.supabase.co/rest/v1/wholesale_price_list?select=valid_from,currency,prices";
  const publishableKey = "sb_publishable_vG7V0IQVGef9JiVBWxnALA_If0zJd5Z";
  const rowsEl = document.getElementById("price-rows");
  const region = document.getElementById("price-table-region");
  const dateEl = document.getElementById("price-valid-from");
  const stateEl = document.getElementById("price-load-state");
  const statusEl = document.getElementById("price-status");
  const retryEl = document.getElementById("price-retry");
  const testLabelEl = document.getElementById("price-test-label");
  if (!rowsEl || !region || !dateEl || !stateEl || !statusEl || !retryEl || !testLabelEl) return;

  const copy = {
    bg: {vat:"ДДС",test:"ТЕСТОВИ ДАННИ — НЕ СА ОФИЦИАЛНИ ЦЕНИ",loading:"Зареждане на ценовата листа…",empty:"Все още няма налична ценова листа.",error:"Ценовата листа временно не е достъпна. Моля, опитайте отново.",retry:"Опитайте отново"},
    en: {vat:"VAT",test:"TEST DATA — NOT OFFICIAL PRICES",loading:"Loading the price list…",empty:"No price list is available yet.",error:"The price list is temporarily unavailable. Please try again.",retry:"Try again"},
    ru: {vat:"НДС",test:"ТЕСТОВЫЕ ДАННЫЕ — НЕ ОФИЦИАЛЬНЫЕ ЦЕНЫ",loading:"Загрузка прайс-листа…",empty:"Прайс-лист пока отсутствует.",error:"Прайс-лист временно недоступен. Повторите попытку.",retry:"Повторить"},
    ro: {vat:"TVA",test:"DATE DE TEST — NU SUNT PREȚURI OFICIALE",loading:"Se încarcă lista de prețuri…",empty:"Lista de prețuri nu este încă disponibilă.",error:"Lista de prețuri nu este disponibilă momentan. Încercați din nou.",retry:"Încercați din nou"},
    uk: {vat:"ПДВ",test:"ТЕСТОВІ ДАНІ — НЕ ОФІЦІЙНІ ЦІНИ",loading:"Завантаження прайс-листа…",empty:"Прайс-лист ще відсутній.",error:"Прайс-лист тимчасово недоступний. Спробуйте ще раз.",retry:"Спробуйте ще раз"}
  };
  const locales = {bg:"bg-BG",en:"en-GB",ru:"ru-RU",ro:"ro-RO",uk:"uk-UA"};
  const language = () => Object.hasOwn(copy,document.documentElement.lang) ? document.documentElement.lang : "bg";
  const t = value => window.GTAI18N ? window.GTAI18N.t(value) : value;
  let state = "loading", list = null, pending = false;
  function textCell(row, cssClass, label, value) {
    const cell = document.createElement("td");
    cell.setAttribute("role","cell");
    cell.className = cssClass;
    const caption = document.createElement("span");
    caption.className = "mobile-price-label";
    caption.setAttribute("aria-hidden","true");
    caption.textContent = label;
    const content = document.createElement("span");
    content.className = "price-value";
    content.textContent = value;
    cell.append(caption, content);
    row.append(cell);
  }
  function formatUnit(value, lang) {
    const unit = value.trim().replace(/\s+/g, " ").toLowerCase();
    const latin = lang === "en" || lang === "ro";
    if (unit === "кубичен метър") return latin ? "€/1000 l" : "€/1000 л.";
    if (unit === "тон") return latin ? "€/1000 kg" : "€/1000 кг.";
    return lang === "uk" ? t(value) : value;
  }
  function isValidList(value) {
    if (!value || value.currency !== "EUR" || !/^\d{4}-\d{2}-\d{2}$/.test(value.valid_from) ||
        !Array.isArray(value.prices) || !value.prices.length) return false;
    const date = new Date(value.valid_from + "T00:00:00Z");
    if (Number.isNaN(date.getTime())) return false;
    return value.prices.every(item => item && Number.isSafeInteger(item.sequenceNo) &&
      ["description","loadingBaseName","unitOfMeasure"].every(k => typeof item[k] === "string" && item[k].trim()) &&
      ["price","excise","taxBase","vat","total"].every(k => typeof item[k] === "number" && Number.isFinite(item[k])));
  }
  function render() {
    const lang = language(), labels = copy[lang], locale = locales[lang];
    testLabelEl.textContent = labels.test;
    document.getElementById("price-vat-heading").textContent = labels.vat;
    retryEl.textContent = labels.retry;
    rowsEl.replaceChildren();
    if (state !== "ready" || !list) {
      dateEl.textContent = "—";
      dateEl.removeAttribute("datetime");
      region.hidden = true;
      stateEl.hidden = false;
      statusEl.textContent = labels[state] || labels.error;
      retryEl.hidden = state !== "error" && state !== "empty";
      return;
    }
    const money = new Intl.NumberFormat(locale,{minimumFractionDigits:2,maximumFractionDigits:2});
    const format = value => money.format(value) + "\u00A0€";
    const date = new Date(list.valid_from + "T00:00:00Z");
    dateEl.dateTime = list.valid_from;
    dateEl.textContent = new Intl.DateTimeFormat(locale,{day:"2-digit",month:"2-digit",year:"numeric",timeZone:"UTC"}).format(date);
    const fragment = document.createDocumentFragment();
    for (const item of list.prices.slice().sort((a,b) => a.sequenceNo-b.sequenceNo)) {
      const row = document.createElement("tr");
      row.setAttribute("role","row");
      const product = document.createElement("th");
      product.scope = "row";
      product.setAttribute("role","rowheader");
      product.textContent = lang === "uk" ? t(item.description) : item.description;
      row.append(product);
      textCell(row,"price-unit",t("Мярка"),formatUnit(item.unitOfMeasure, lang));
      textCell(row,"price-number",t("Цена"),format(item.price));
      textCell(row,"price-number",t("Акциз"),format(item.excise));
      textCell(row,"price-number",t("Данъчна основа"),format(item.taxBase));
      textCell(row,"price-number",labels.vat,format(item.vat));
      textCell(row,"price-total",t("Крайна цена с ДДС"),format(item.total));
      fragment.append(row);
    }
    rowsEl.append(fragment);
    stateEl.hidden = true;
    retryEl.hidden = true;
    region.hidden = false;
  }
  async function loadPrices() {
    if (pending) return;
    pending = true;
    state = "loading";
    render();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(endpoint, {method:"GET",headers:{apikey:publishableKey,Accept:"application/json"},cache:"no-store",credentials:"omit",signal:controller.signal});
      if (!response.ok) throw new Error("Price API failed");
      const result = await response.json();
      if (!Array.isArray(result)) throw new Error("Invalid API response");
      if (result.length === 0) { list = null; state = "empty"; }
      else if (result.length === 1 && isValidList(result[0])) { list = result[0]; state = "ready"; }
      else throw new Error("Invalid price list");
    } catch (error) {
      list = null;
      state = "error";
    } finally {
      clearTimeout(timeout);
      pending = false;
      render();
    }
  }
  retryEl.addEventListener("click",loadPrices);
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  loadPrices();
})();
