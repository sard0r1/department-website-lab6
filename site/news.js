"use strict";
// Без JavaScript фильтр скрыт, а все новости остаются видны
const filter = document.querySelector(".filter");
const buttons = [...filter.querySelectorAll("button")];
const articles = [...document.querySelectorAll("#news article")];
const count = document.querySelector("#news .count");

function select(category) {
  for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.filter === category));
  for (const a of articles) a.hidden = category !== "all" && a.dataset.category !== category;
  count.textContent = `Показано новостей: ${articles.filter(a => !a.hidden).length} из ${articles.length}`;
}

filter.hidden = false;
filter.addEventListener("click", e => {
  const button = e.target.closest("button");
  if (button) select(button.dataset.filter);
});
select("all");
