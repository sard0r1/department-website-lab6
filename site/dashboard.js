"use strict";
const $ = id => document.getElementById(id);
const fmt = (n, d = 2, min = 0) => n.toLocaleString("ru-RU", { maximumFractionDigits: d, minimumFractionDigits: min }).replace("-", "−");
const sum = (list, f) => list.reduce((a, x) => a + f(x), 0);
const avg = list => sum(list, x => x) / list.length;
const quantile = (list, q) => { const s = [...list].sort((a, b) => a - b), k = (s.length - 1) * q, i = Math.floor(k); return s[i] + ((s[i + 1] ?? s[i]) - s[i]) * (k - i); };

/* ---------- Расчёт: те же формулы, что в tools/metrics.py ---------- */
function evm(p) {
  const BAC = sum(p, x => x.bac), PV = sum(p, x => x.bac * x.planned), EV = sum(p, x => x.bac * x.actual), AC = sum(p, x => x.ac);
  const SPI = EV / PV, CPI = EV / AC, EAC = BAC / CPI;
  return { BAC, PV, EV, AC, SV: EV - PV, CV: EV - AC, SPI, CPI, EAC, ETC: EAC - AC, VAC: BAC - EAC, TCPI: (BAC - EV) / (BAC - AC), EAC2: AC + (BAC - EV) / (CPI * SPI) };
}
function agile(a) {
  const days = (i, from) => (Date.parse(i.done) - Date.parse(i[from])) / 864e5;
  const done = a.issues.filter(i => i.done), cycle = done.map(i => days(i, "start")), velocity = sum(done, i => i.sp);
  return { velocity, throughput: done.length, lead: avg(done.map(i => days(i, "created"))), cycle: avg(cycle), median: quantile(cycle, .5), p85: quantile(cycle, .85), reliability: velocity / a.velocity.at(-1).planned, mean: avg(a.velocity.map(v => v.done)) };
}

/* ---------- Графики ---------- */
const H = 270, M = { l: 38, r: 34, t: 14, b: 38 };
const line = (pts, c, extra = "") => `<polyline points="${pts.map(p => p.join()).join(" ")}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" ${extra}/>`;
const dot = ([x, y], c) => `<circle cx="${x}" cy="${y}" r="4.500" fill="${c}" stroke="#fff" stroke-width="2"/>`;
const hit = (x, y, w, h, tip) => `<rect class="hit" x="${x}" y="${y}" width="${w}" height="${h}" tabindex="0" role="img" aria-label="${tip.replace(/\n/g, ", ")}" data-tip="${tip}"/>`;
const grid = (W, y, ticks) => ticks.map(v => `<line x1="${M.l}" x2="${W - M.r}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? "var(--grid)" : "var(--axis)"}"/><text x="${M.l - 8}" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join("");
const svg = (W, h, name, body) => `<svg viewBox="0 0 ${W} ${h}" height="${h}" role="group" aria-label="${name}">${body}</svg>`;
const key = items => `<div class="key">${items.map(([n, c, k = ""]) => `<span><i class="${k}" style="${k === "dash" ? "" : `background:${c}`}"></i>${n}</span>`).join("")}</div>`;

const charts = {
  evm(W, d) {
    const e = d.evm, x = v => M.l + v / e.totalDays * (W - M.l - M.r), y = v => H - M.b - v / 100 * (H - M.t - M.b);
    const S = [["PV", "pv", "var(--pv)"], ["EV", "ev", "var(--ev)"], ["AC", "ac", "var(--ac)"]], step = x(10) - x(0);
    return key([["PV, план", S[0][2]], ["EV, освоено", S[1][2]], ["AC, затраты", S[2][2]]]) + svg(W, H, "PV, EV и AC по дням проекта",
      grid(W, y, [0, 25, 50, 75, 100]) + e.history.map(h => `<text x="${x(h.day)}" y="${H - 18}" text-anchor="middle">${h.day}</text>`).join("") +
      `<text x="${x(20)}" y="${H - 1}" text-anchor="middle">День проекта</text>` +
      `<line x1="${x(e.statusDay)}" x2="${x(e.statusDay)}" y1="${M.t}" y2="${H - M.b}" stroke="var(--txt)" stroke-width="1.500" stroke-dasharray="6 4"/><text x="${x(e.statusDay) - 8}" y="${M.t + 10}" text-anchor="end">Контроль, день ${e.statusDay}</text>` +
      S.map(([, k, c]) => { const p = e.history.filter(h => h[k] != null).map(h => [x(h.day), y(h[k])]); return line(p, c) + p.slice(1).map(q => dot(q, c)).join(""); }).join("") +
      e.history.map(h => hit(x(h.day) - step / 2, M.t, step, H - M.t - M.b, `День ${h.day}\n` + S.filter(s => h[s[1]] != null).map(s => `${s[0]}: ${h[s[1]]} млн сум`).join("\n"))).join(""));
  },
  burndown(W, d) {
    const b = d.agile.burndown, n = b.length - 1, x = i => M.l + i / n * (W - M.l - M.r), y = v => H - M.b - v / 40 * (H - M.t - M.b), ideal = i => b[0] * (1 - i / n), w = x(1) - x(0);
    return key([["Фактический остаток", "var(--pv)"], ["Идеальная линия", "", "dash"]]) + svg(W, H, "Остаток Story Points по дням",
      grid(W, y, [0, 10, 20, 30, 40]) + b.map((_, i) => i % 2 ? "" : `<text x="${x(i)}" y="${H - 18}" text-anchor="middle">${i}</text>`).join("") + `<text x="${x(n / 2)}" y="${H - 1}" text-anchor="middle">Рабочий день</text>` +
      line([[x(0), y(b[0])], [x(n), y(0)]], "var(--txt)", 'stroke-dasharray="6 4"') + line(b.map((v, i) => [x(i), y(v)]), "var(--pv)") + b.map((v, i) => dot([x(i), y(v)], "var(--pv)")).join("") +
      `<text class="v" x="${x(n) + 9}" y="${y(b[n]) + 1}">${b[n]} SP</text>` + b.map((v, i) => hit(x(i) - w / 2, M.t, w, H - M.t - M.b, `День ${i}\nОсталось: ${v} SP\nИдеально: ${fmt(ideal(i), 1)} SP`)).join(""));
  },
  velocity(W, d) {
    const v = d.agile.velocity, y = q => H - M.b - q / 40 * (H - M.t - M.b), slot = (W - M.l - M.r) / v.length, m = avg(v.map(s => s.done)), bw = 24;
    const bar = (x, q, c) => `<path fill="${c}" d="M${x} ${y(0)}V${y(q) + 4}q0-4 4-4h${bw - 8}q4 0 4 4V${y(0)}z"/>`;
    return key([["Запланировано", "var(--plan)", "sq"], ["Завершено", "var(--pv)", "sq"], [`Средняя velocity, ${fmt(m)} SP`, "", "dash"]]) + svg(W, H, "Velocity по спринтам",
      grid(W, y, [0, 10, 20, 30, 40]) + v.map((s, i) => { const c = M.l + slot * (i + .5); return bar(c - bw - 1, s.planned, "var(--plan)") + bar(c + 1, s.done, "var(--pv)") + `<text x="${c}" y="${H - 18}" text-anchor="middle">${s.sprint}</text>`; }).join("") +
      `<line x1="${M.l}" x2="${W - M.r}" y1="${y(m)}" y2="${y(m)}" stroke="var(--txt)" stroke-width="1.500" stroke-dasharray="6 4"/>` +
      v.map((s, i) => `<text class="v" x="${M.l + slot * (i + .5) + bw + 6}" y="${y(s.done) + (Math.abs(s.done - m) < 3 ? 22 : 12)}">${s.done}</text>` + hit(M.l + slot * i, M.t, slot, H - M.t - M.b, `${s.sprint}\nЗапланировано: ${s.planned} SP\nЗавершено: ${s.done} SP\nВыполнение: ${fmt(s.done / s.planned * 100, 1)} %`)).join(""));
  },
  status(W, d) {
    const s = Object.entries(d.agile.status), all = sum(s, q => q[1]), max = Math.max(...s.map(q => q[1])), l = 92, row = 52;
    return svg(W, s.length * row + 10, "Число задач по статусам", `<line x1="${l}" x2="${l}" y1="0" y2="${s.length * row}" stroke="var(--axis)"/>` + s.map(([n, q], i) => { const w = q / max * (W - l - 40), y = i * row + 14; return `<text x="${l - 10}" y="${y + 17}" text-anchor="end">${n}</text><path fill="var(--pv)" d="M${l} ${y}h${w - 4}q4 0 4 4v16q0 4-4 4H${l}z"/><text class="v" x="${l + w + 8}" y="${y + 17}">${q}</text>` + hit(0, i * row, W, row, `${n}\n${q} из ${all} задач (${fmt(q / all * 100, 0)} %)`); }).join(""));
  }
};

/* ---------- Карточки и таблицы ---------- */
const LEVELS = { good: ["#0aac23", "Норма", "m4.500 8 2.500 2.500 4.500-5"], warn: ["#fbb315", "Внимание", "M8 4v5M8 11.500v.1"], bad: ["#dc3c3d", "Критично", "m5 5 6 6M11 5l-6 6"] };
const level = v => v >= 1 ? "good" : v >= .9 ? "warn" : "bad"; // шкала из шага 16
const badge = (v, text) => { const [c, name, path] = LEVELS[level(v)]; return `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="8" fill="${c}"/><path d="${path}" fill="none" stroke="${level(v) === "warn" ? "#0b0b0b" : "#fff"}" stroke-width="2" stroke-linecap="round"/></svg><span>${name}: ${text}</span>`; };
const table = (cap, head, rows, last) => `<div class="scroll"><table><caption>${cap}</caption><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r, i) => `<tr${last && i === rows.length - 1 ? ' class="sum"' : ""}>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const ruDate = s => s.split("-").reverse().join(".");

function render(d) {
  const e = evm(d.evm.packages), a = agile(d.agile);
  $("period").textContent = `${d.agile.sprint}, контрольная дата: ${d.evm.statusDay}-й день из ${d.evm.totalDays}. Обновлено ${ruDate(d.updated)}.`;
  $("kpis").innerHTML = [
    ["SPI, сроки", fmt(e.SPI, 2, 2), badge(e.SPI, "отставание от плана")], ["CPI, стоимость", fmt(e.CPI, 2, 2), badge(e.CPI, "перерасход")],
    ["EAC, млн сум", fmt(e.EAC), `Бюджет ${fmt(e.BAC)}`], ["Velocity", `${a.velocity} SP`, `${fmt(a.reliability * 100, 1)} % от плана спринта`],
    ["Cycle time", `${fmt(a.cycle)} дня`, `Медиана ${fmt(a.median)} дня`], ["Throughput", `${a.throughput} задач`, "Завершено за спринт"]
  ].map(([n, v, s]) => `<div><dt>${n}</dt><dd>${v}<small>${s}</small></dd></div>`).join("");
  $("tables").innerHTML =
    table("Пакеты работ, млн сум", ["Пакет", "BAC", "PV", "EV", "AC"], [...d.evm.packages.map(p => [p.name, p.bac, fmt(p.bac * p.planned), fmt(p.bac * p.actual), p.ac]), ["Итого", e.BAC, fmt(e.PV), fmt(e.EV), e.AC]], true) +
    table("Показатели EVM", ["Показатель", "Формула", "Значение"], [["SV", "EV − PV", fmt(e.SV)], ["CV", "EV − AC", fmt(e.CV)], ["SPI", "EV / PV", fmt(e.SPI, 2, 2)], ["CPI", "EV / AC", fmt(e.CPI, 4)], ["EAC", "BAC / CPI", fmt(e.EAC)], ["EAC с учётом SPI", "AC + (BAC − EV) / (CPI × SPI)", fmt(e.EAC2)], ["ETC", "EAC − AC", fmt(e.ETC)], ["VAC", "BAC − EAC", fmt(e.VAC)], ["TCPI", "(BAC − EV) / (BAC − AC)", fmt(e.TCPI, 3)]]) +
    table("Задачи спринта 4", ["Issue", "Created", "Start", "Done", "SP"], d.agile.issues.map(i => [`#${i.id}`, ...["created", "start", "done"].map(k => ruDate(i[k]).slice(0, 5)), i.sp])) +
    table("Показатели Agile", ["Показатель", "Значение"], [["Средний lead time", `${fmt(a.lead, 3)} дня`], ["Средний cycle time", `${fmt(a.cycle)} дня`], ["Медиана cycle time", `${fmt(a.median)} дня`], ["85-й процентиль cycle time", `${fmt(a.p85)} дня`], ["Commitment reliability", `${fmt(a.reliability * 100, 1)} %`], ["Средняя velocity", `${fmt(a.mean)} SP`]]);
  const draw = () => { for (const k in charts) $(k).innerHTML = charts[k]($(k).clientWidth, d); };
  draw();
  let w = innerWidth;
  addEventListener("resize", () => { if (innerWidth !== w) { w = innerWidth; draw(); } });
}

/* ---------- Подсказки: мышь, касание и клавиатура ---------- */
const tip = $("tip");
function show(el, x, y) {
  tip.textContent = el.dataset.tip; tip.hidden = false;
  const b = tip.getBoundingClientRect();
  tip.style.left = `${Math.max(8, Math.min(x + 14, innerWidth - b.width - 8))}px`;
  tip.style.top = `${Math.max(8, y - b.height - 12)}px`;
}
document.addEventListener("pointermove", e => e.target.dataset?.tip ? show(e.target, e.clientX, e.clientY) : (tip.hidden = true));
document.addEventListener("focusin", e => { if (e.target.dataset.tip) { const b = e.target.getBoundingClientRect(); show(e.target, b.left + b.width / 2, b.top + 40); } });
document.addEventListener("focusout", () => { tip.hidden = true; });

fetch("data/metrics.json").then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(render)
  .catch(() => { $("period").textContent = "Не удалось загрузить данные. Откройте страницу через веб-сервер, а не как файл."; });
