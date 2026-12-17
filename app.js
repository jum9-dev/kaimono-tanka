"use strict";

const units = {
  weight: { basis: 100, label: "100 g", options: [["g", 1], ["kg", 1000]] },
  volume: { basis: 100, label: "100 mL", options: [["mL", 1], ["L", 1000]] },
  count: { basis: 1, label: "1 個", options: [["個", 1]] },
};
const form = document.querySelector("#comparison");
const basis = document.querySelector("#basis");
const output = document.querySelector("#output");
const initialMessage = output.textContent;
const template = document.querySelector("#product-template");
const numberFormat = new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 2 });

const products = ["A", "B"].map((name) => {
  const card = template.content.firstElementChild.cloneNode(true);
  card.querySelector("legend").textContent = `商品 ${name}`;
  document.querySelector("#products").append(card);
  return {
    name,
    price: card.querySelector('[data-field="price"]'),
    quantity: card.querySelector('[data-field="quantity"]'),
    unit: card.querySelector('[data-field="unit"]'),
  };
});

function updateUnits() {
  const group = units[basis.value];
  for (const { quantity, unit } of products) {
    unit.replaceChildren(...group.options.map(([label, multiplier]) => new Option(label, multiplier)));
    quantity.min = basis.value === "count" ? "1" : "0.001";
    quantity.step = basis.value === "count" ? "1" : "any";
    quantity.placeholder = basis.value === "count" ? "例：6" : "例：500";
  }
}

function formatPrice(value) {
  return value < 0.01 ? "0.01円未満" : `${numberFormat.format(value)}円`;
}

form.addEventListener("input", () => {
  output.textContent = initialMessage;
});
basis.addEventListener("change", updateUnits);
form.addEventListener("reset", () => {
  queueMicrotask(() => {
    updateUnits();
    output.textContent = initialMessage;
  });
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const group = units[basis.value];
  const [a, b] = products.map(({ price, quantity, unit }) =>
    price.valueAsNumber * group.basis / (quantity.valueAsNumber * Number(unit.value)),
  );
  const difference = Math.abs(a - b);
  const tied = difference <= Number.EPSILON * Math.max(a, b) * 4;
  const summary = document.createElement("strong");
  summary.textContent = tied
    ? "同じ単価です"
    : `商品 ${a < b ? "A" : "B"} がお得 · 差は ${formatPrice(difference)}`;
  const details = document.createElement("p");
  details.textContent = `${group.label} あたり · A ${formatPrice(a)} ／ B ${formatPrice(b)}`;
  output.replaceChildren(summary, details);
});

updateUnits();
