// Данные
const items = ['Ракеты', 'C4', 'Сачели', 'Разрывные патроны'];

const targets = [
  ['Деревянная стена', 2, 1, 3, 48],
  ['Каменная стена', 4, 2, 10, 182],
  ['Металлическая стена', 8, 4, 23, 399],
  ['Бронированная стена', 15, 8, 46, 798],
  ['Деревянная дверь', 1, 1, 2, 18],
  ['Металлическая дверь', 2, 1, 4, 63],
  ['Гаражная дверь', 3, 2, 9, 150],
  ['Бронированная дверь', 5, 3, 15, 250],
  ['Каменная внешняя стена', 4, 2, 10, 182],
  ['Люк', 2, 1, 4, 63],
  ['Шкаф', 1, 1, 1, 9]
];

// Утилиты
const fmt = n => n.toLocaleString('ru-RU');

const num = x => Math.min(
  1_000_000,
  Math.max(0, Math.floor(Number(x) || 0))
);

const $ = id => document.getElementById(id);

// Логика крафта
function craft(q) {
  const [r, c, s, a] = q;
  const batches = Math.ceil(a / 2);
  const e = r * 10 + c * 20;
  const g = r * 150 + e * 50 + s * 240 + batches * 20;

  return {
    'Сера': g * 2 + e * 10 + batches * 10,
    'Уголь': g * 3,
    'Фрагменты металла': e * 10 + s * 80 + batches * 10,
    'Топливо низкого качества': e * 3,
    'Трубы': r * 2,
    'Ткань': c * 5 + s * 10,
    'Микросхемы': c * 2,
    'Верёвки': s,
    'Порох': g,
    'Взрывчатое вещество': e,
    'Бобовые гранаты': s * 4,
    'Маленькие тайники': s,
    'Патроны сверх нужды': batches * 2 - a
  };
}

// HTML-разметка для ресурсов
function resources(q) {
  const entries = Object.entries(craft(q));

  const line = ([k, v]) => `<div class="line"><span>${k}</span><b>${fmt(v)}</b></div>`;

  const part1 = entries.slice(0, 8).map(line).join('');
  const part2 = entries.slice(8, 12).map(line).join('');
  const extra = entries[12] && entries[12][1] ? line(entries[12]) : '';

  return (
    part1 +
    '<h3 class="craft-heading">Необходимо скрафтить</h3>' +
    '<small>Ресурсы для этих предметов уже учтены выше.</small>' +
    part2 +
    extra
  );
}

// Генерация полей ввода
function inputs(names) {
  return names.map((x, i) => `
    <label class="line">
      ${x}
      <input
        type="number"
        min="0"
        max="1000000"
        step="1"
        value="0"
        data-i="${i}"
        aria-label="${x}"
      >
    </label>
  `).join('');
}

// Получение значений из полей
function values() {
  return [...document.querySelectorAll('[data-i]')]
    .map(e => num(e.value));
}

// --- Создание массива с одним ненулевым значением (1премет)
function single(i, n) {
  return items.map((_, j) => (i === j ? n : 0));
}

// Обновление интерфейса
function update() {
  // Вкладка Крафт
  if ($('craft')) {
    $('result').innerHTML = resources(values());
  }

  // Вкладка Рейд
  if ($('raid')) {
    const q = values();
    const totals = items.map((_, i) =>
      q.reduce((a, n, j) => a + n * targets[j][i + 1], 0)
    );

    const costs = totals.map((n, i) => craft(single(i, n)).Сера);
    const selected = Number($('method').value);
    const best = costs.indexOf(Math.min(...costs));

    $('compare').innerHTML = items.map((x, i) => `
      <div class="line">
        <span>
          ${x}: <b>${fmt(totals[i])}</b>
          ${i === best && totals[i] > 0 ? ' <span class="tag">экономнее</span>' : ''}
        </span>
        <b>${fmt(costs[i])} серы</b>
      </div>
    `).join('');

    $('result').innerHTML = resources(single(selected, totals[selected]));
  }

  // Вкладка «Сера» (по бюджету)
  if ($('sulfur')) {
    const n = num($('budget').value);

    $('result').innerHTML = items.map((x, i) => {
      const count = i === 3
        ? Math.floor(n / 50) * 2
        : Math.floor(n / [1400, 2200, 480][i]);

      const used = craft(single(i, count)).Сера;
      const remainder = n - used;

      return `
        <div class="line">
          <span>${x}</span>
          <b>${fmt(count)} шт. · остаток ${fmt(remainder)}</b>
        </div>
      `;
    }).join('');
  }
}

// Инициализация интерфейса
if ($('craft')) {
  $('craft').innerHTML = inputs(items);
}

if ($('raid')) {
  $('raid').innerHTML = inputs(targets.map(t => t[0]));

  $('method').innerHTML = items.map((x, i) => `
    <option value="${i}">${x}</option>
  `).join('');
}

if ($('chart')) {
  $('chart').innerHTML = targets.map(t => `
    <tr>${t.map(x => `<td>${x}</td>`).join('')}</tr>
  `).join('');
}

// Обработчики событий
document.addEventListener('input', update);
document.addEventListener('change', update);

document.querySelectorAll('[data-reset]').forEach(b => {
  b.onclick = () => {
    document.querySelectorAll('[data-i]').forEach(i => {
      i.value = 0;
    });
    update();
  };
});

update();
