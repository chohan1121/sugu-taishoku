"use strict";

const STORAGE_KEY = "sugu-taishoku-v1";

const $ = (id) => document.getElementById(id);

const fields = {
  docType: $("doc-type"),
  era: $("era"),
  submitDate: $("submit-date"),
  retireDate: $("retire-date"),
  reasonType: $("reason-type"),
  reasonCustom: $("reason-custom"),
  dept: $("dept"),
  name: $("name"),
  sealMark: $("seal-mark"),
  company: $("company"),
  repTitle: $("rep-title"),
  repName: $("rep-name"),
  honorific: $("honorific"),
};

/* ---------- 漢数字 ----------
 * 縦書きの正式文書は漢数字で書くため、日付をすべて漢数字に変換する。
 * 年月日は「十」を使う伝統的な表記（三十一日）、西暦の年は桁読み（二〇二六年）。
 */

const KANJI_DIGITS = ["〇", "一", "二", "三", "四", "五", "六", "七", "八", "九"];

function kanjiNumber(n) {
  if (n < 10) return KANJI_DIGITS[n];
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    return (tens > 1 ? KANJI_DIGITS[tens] : "") + "十" + (ones ? KANJI_DIGITS[ones] : "");
  }
  return String(n);
}

const kanjiEachDigit = (n) => String(n).split("").map((d) => KANJI_DIGITS[+d]).join("");

/* ---------- 和暦 ----------
 * 提出日・退職日は日単位なので、改元日（令和: 2019-05-01、平成: 1989-01-08）まで見て判定する。
 */

function toWareki(y, m, d) {
  if (y > 2019 || (y === 2019 && m >= 5)) return { era: "令和", n: y - 2018 };
  if (y > 1989 || (y === 1989 && (m > 1 || d >= 8))) return { era: "平成", n: y - 1988 };
  if (y > 1926 || (y === 1926 && m === 12 && d >= 25)) return { era: "昭和", n: y - 1925 };
  return null;
}

function formatDate(value) {
  if (!value) return null;
  const [y, m, d] = value.split("-").map(Number);
  const md = `${kanjiNumber(m)}月${kanjiNumber(d)}日`;
  if (fields.era.value === "seireki") return `${kanjiEachDigit(y)}年${md}`;
  const w = toWareki(y, m, d);
  if (!w) return `${kanjiEachDigit(y)}年${md}`;
  return `${w.era}${w.n === 1 ? "元" : kanjiNumber(w.n)}年${md}`;
}

const datePlaceholder = () =>
  fields.era.value === "seireki" ? "二〇○○年○月○日" : "令和○年○月○日";

/* ---------- プレビュー更新 ---------- */

function update() {
  const isNegai = fields.docType.value === "negai";
  const title = isNegai ? "退職願" : "退職届";

  const reason =
    fields.reasonType.value === "custom"
      ? fields.reasonCustom.value.trim() || "○○○○"
      : "一身上の都合";
  const retire = formatDate(fields.retireDate.value) || datePlaceholder();
  const tail = isNegai
    ? "退職いたしたく、ここにお願い申し上げます。"
    : "退職いたします。";

  $("p-title").textContent = title;
  $("p-body").textContent = `このたび、${reason}により、勝手ながら、${retire}をもって${tail}`;
  $("p-date").textContent = formatDate(fields.submitDate.value) || datePlaceholder();

  const dept = fields.dept.value.trim() || "○○部";
  const name = fields.name.value.trim() || "○○ ○○";
  $("p-dept").textContent = dept;
  $("p-name").textContent = name;
  $("p-seal").style.visibility = fields.sealMark.checked ? "visible" : "hidden";

  $("p-company").textContent = fields.company.value.trim() || "株式会社○○○○";
  const repTitle = fields.repTitle.value.trim() || "代表取締役社長";
  const repName = fields.repName.value.trim() || "○○ ○○";
  $("p-rep").textContent = `${repTitle}　${repName}　${fields.honorific.value}`;

  $("env-title").textContent = title;
  $("env-dept").textContent = dept;
  $("env-name").textContent = name;

  $("reason-custom-wrap").hidden = fields.reasonType.value !== "custom";
}

/* ---------- 保存・復元（localStorage のみ・サーバー送信なし） ---------- */

function save() {
  const data = {};
  for (const [key, el] of Object.entries(fields)) {
    data[key] = el.type === "checkbox" ? el.checked : el.value;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* プライベートブラウズ等で保存できなくても入力自体は動く */
  }
}

function load() {
  let data;
  try {
    data = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    return false;
  }
  if (!data) return false;
  for (const [key, el] of Object.entries(fields)) {
    if (!(key in data)) continue;
    if (el.type === "checkbox") el.checked = !!data[key];
    else el.value = data[key];
  }
  return true;
}

function clearAll() {
  if (!confirm("入力内容をすべて消去して新規作成しますか？")) return;
  localStorage.removeItem(STORAGE_KEY);
  for (const el of Object.values(fields)) {
    if (el.type === "checkbox") el.checked = false;
    else if (el.tagName === "SELECT") el.selectedIndex = 0;
    else el.value = "";
  }
  fields.submitDate.value = todayValue();
  update();
}

/* ---------- 初期化 ---------- */

function todayValue() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

if (!load()) {
  fields.submitDate.value = todayValue();
}

for (const el of Object.values(fields)) {
  el.addEventListener("input", () => {
    save();
    update();
  });
}

$("btn-print").addEventListener("click", () => window.print());
$("btn-clear").addEventListener("click", clearAll);

update();
