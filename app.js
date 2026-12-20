"use strict";

const form = document.querySelector("#comparison");
const products = document.querySelector("#products");
const template = document.querySelector("#product-template");
const addButton = document.querySelector("#add");
const summary = document.querySelector("#summary");
const ranking = document.querySelector("#ranking");
const initialMessage = summary.textContent;
const names = ["A", "B", "C", "D"];
const formatter = new Intl.NumberFormat("ja-JP", { maximumSignificantDigits: 6 });

function addProduct() {
  const name = names[products.children.length];
  const card = template.content.firstElementChild.cloneNode(true);
  const nameInput = card.querySelector('[data-field="name"]');
  nameInput.defaultValue = name;
  nameInput.placeholder = name;
  card.setAttribute("aria-label", `商品${name}`);
  products.append(card);
  addButton.disabled = products.children.length === names.length;
  return card;
}

function isTied(a, b) {
  return Math.abs(a - b) <= Number.EPSILON * Math.max(a, b) * 4;
}

function updateRanking() {
  const entries = [];
  for (const [index, card] of Array.from(products.children).entries()) {
    const price = card.querySelector('[data-field="price"]');
    const quantity = card.querySelector('[data-field="quantity"]');
    if (price.validity.valid && quantity.validity.valid) {
      const nameInput = card.querySelector('[data-field="name"]');
      entries.push({
        name: nameInput.value.trim() || names[index],
        rate: price.valueAsNumber / quantity.valueAsNumber,
      });
    }
  }
  ranking.hidden = entries.length < 2;
  if (ranking.hidden) {
    summary.textContent = initialMessage;
    ranking.replaceChildren();
    return;
  }

  const lowestRate = Math.min(...entries.map(({ rate }) => rate));
  const winners = entries.filter(({ rate }) => isTied(rate, lowestRate));
  const winnerNames = winners.map(({ name }) => name).join("、");
  summary.textContent = winners.length === 1 ? `${winnerNames}が最安` : `${winnerNames}が同率で最安`;
  ranking.replaceChildren(...entries.map(({ name, rate }) => {
    const row = document.createElement("li");
    const price = document.createElement("span");
    price.textContent = `${formatter.format(rate)}円`;
    const label = document.createElement("span");
    label.className = "result-name";
    label.textContent = name;
    if (isTied(rate, lowestRate)) {
      row.classList.add("lowest");
      const crown = document.createElement("span");
      crown.className = "crown";
      crown.setAttribute("role", "img");
      crown.setAttribute("aria-label", "最安");
      crown.textContent = "👑";
      label.prepend(crown);
    }
    row.append(label, price);
    return row;
  }));
}

addButton.addEventListener("click", () => {
  const card = addProduct();
  card.querySelector('[data-field="price"]').focus();
});
form.addEventListener("input", updateRanking);
form.addEventListener("submit", (event) => event.preventDefault());
form.addEventListener("reset", () => {
  while (products.children.length > 2) products.lastElementChild.remove();
  addButton.disabled = false;
  queueMicrotask(updateRanking);
});

addProduct();
addProduct();

if ("serviceWorker" in navigator) {
  const offlineStatus = document.querySelector("#offline-status");
  const showOfflineStatus = () => {
    offlineStatus.hidden = !navigator.serviceWorker.controller;
  };
  navigator.serviceWorker.addEventListener("controllerchange", showOfflineStatus);
  navigator.serviceWorker.register("./sw.js").then(showOfflineStatus).catch((error) => {
    console.warn("オフライン機能を利用できません", error);
  });
}
