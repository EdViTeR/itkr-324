'use strict';

const $ = id => document.getElementById(id);

const escapeHTML = value =>
  String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

// Адрес файла: кириллица и пробелы в именах кодируются, пути остаются относительными.
const fileURL = path => path.split('/').map(encodeURIComponent).join('/');

const plural = (n, forms) => {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return forms[0];
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return forms[1];
  return forms[2];
};

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const scrollBehavior = reduceMotion ? 'auto' : 'smooth';

// Фильтры: id селекта → поле карточки. Только те параметры, что есть в карточке изделия.
const filterMap = {
  categoryFilter: 'category', collectionFilter: 'collection', materialFilter: 'material',
  colorFilter: 'color', seasonFilter: 'season', yearFilter: 'year', designerFilter: 'designer'
};

let items = [];
let activeDetail = null;

const firstPhoto = item => item.photos[0] || '';

// ───────── Загрузка данных ─────────
async function loadItems() {
  const response = await fetch('/api/products', { cache: 'no-store' });
  if (!response.ok) throw new Error('bad status ' + response.status);
  items = await response.json();
}

function showLoadError() {
  $('resultCount').textContent = '';
  $('catalogGrid').innerHTML =
    '<div class="empty-state"><h3>Каталог не загрузился</h3>' +
    '<p>Сайт должен работать через сервер. Запустите <code>python server.py</code> и откройте <code>http://localhost:8000</code>.</p></div>';
}

// ───────── Фильтры ─────────
function buildFilters() {
  for (const [id, field] of Object.entries(filterMap)) {
    const select = $(id);
    const first = select.options[0];
    select.replaceChildren(first);
    const values = [...new Set(items.map(item => item[field]).filter(v => v !== '' && v != null).map(String))]
      .sort((a, b) => a.localeCompare(b, 'ru', { numeric: true }));
    for (const value of values) select.append(new Option(value, value));
    select.addEventListener('change', renderCatalog);
  }
}

function renderCatalog() {
  const query = $('searchInput').value.trim().toLocaleLowerCase('ru');
  const list = items.filter(item => {
    const text = [item.code, item.name, item.description, item.designer, item.category, item.collection, item.material, item.color]
      .join(' ').toLocaleLowerCase('ru');
    return (!query || text.includes(query)) &&
      Object.entries(filterMap).every(([id, field]) => !$(id).value || String(item[field]) === $(id).value);
  });

  if ($('sortSelect').value === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  if ($('sortSelect').value === 'year') list.sort((a, b) => (b.year || 0) - (a.year || 0));

  $('resultCount').textContent = `Показано: ${list.length} из ${items.length}`;
  $('activeSummary').textContent = Object.keys(filterMap).map(id => $(id).value).filter(Boolean).join(', ');

  $('catalogGrid').innerHTML = list.length ? list.map(item => `
    <article class="product-card">
      <button class="product-visual" type="button" data-open="${item.id}" aria-label="Открыть изделие ${escapeHTML(item.name)}">
        ${firstPhoto(item)
          ? `<img src="${escapeHTML(fileURL(firstPhoto(item)))}" alt="${escapeHTML(item.name)}" width="720" height="900" loading="lazy">`
          : '<span class="no-photo">Фото не добавлено</span>'}
      </button>
      <div class="product-meta">
        <span class="product-category">${escapeHTML(item.category)}</span>
        <h3>${escapeHTML(item.name)}</h3>
        <div class="product-bottom">
          <span>${escapeHTML(item.material)}</span>
          <button class="link-button" type="button" data-open="${item.id}">Подробнее</button>
        </div>
      </div>
    </article>`).join('')
    : '<div class="empty-state"><h3>Ничего не найдено</h3><p>Измените запрос или <button class="link-button" type="button" data-reset>сбросите фильтры</button>.</p></div>';
}

function resetFilters() {
  for (const id of Object.keys(filterMap)) $(id).value = '';
  $('searchInput').value = '';
  $('sortSelect').value = 'default';
  renderCatalog();
}

// ───────── Коллекции ─────────
function renderCollections() {
  const groups = new Map();
  for (const item of items) {
    if (!item.collection) continue;
    if (!groups.has(item.collection)) groups.set(item.collection, []);
    groups.get(item.collection).push(item);
  }
  $('collections').hidden = groups.size === 0;
  $('navLinks').querySelector('[data-nav="collections"]').hidden = groups.size === 0;

  $('collectionStrip').innerHTML = [...groups].map(([name, list]) => {
    const cover = list.find(i => firstPhoto(i));
    return `
      <button class="collection-tile on-dark" type="button" data-collection="${escapeHTML(name)}">
        <span class="mini-arch">${cover ? `<img src="${escapeHTML(fileURL(firstPhoto(cover)))}" alt="" width="720" height="900" loading="lazy">` : ''}</span>
        <span class="collection-text">
          <strong>${escapeHTML(name)}</strong>
          <span>${list.length} ${plural(list.length, ['изделие', 'изделия', 'изделий'])}</span>
        </span>
      </button>`;
  }).join('');
}

// ───────── Первый экран ─────────
function renderHero() {
  const featured = items.find(i => firstPhoto(i));
  $('heroFeature').hidden = !featured;
  if (!featured) return;
  $('heroPhoto').src = fileURL(firstPhoto(featured));
  $('heroPhoto').alt = featured.name;
  $('heroName').textContent = featured.name;
  $('heroOpen').dataset.open = featured.id;
}

// ───────── Карточка изделия ─────────
function carouselHTML(item) {
  const photos = item.photos;
  if (!photos.length) return '<div class="car-empty">Фото не добавлено</div>';
  const many = photos.length > 1;
  return `
    <div class="carousel" role="group" aria-roledescription="карусель" aria-label="Фотографии изделия">
      <div class="car-track" id="carTrack" tabindex="0" aria-live="polite">
        ${photos.map((src, i) => `
          <div class="car-slide" role="group" aria-roledescription="слайд" aria-label="${i + 1} из ${photos.length}">
            <img src="${escapeHTML(fileURL(src))}" alt="${escapeHTML(item.name)}, фото ${i + 1}" width="720" height="900" ${i ? 'loading="lazy"' : ''}>
          </div>`).join('')}
      </div>
      ${many ? `
        <button class="car-btn prev" type="button" data-car="-1" aria-label="Предыдущее фото">‹</button>
        <button class="car-btn next" type="button" data-car="1" aria-label="Следующее фото">›</button>
        <div class="car-count" id="carCount">1 / ${photos.length}</div>
        <div class="car-thumbs">
          ${photos.map((src, i) => `
            <button type="button" data-thumb="${i}" aria-label="Показать фото ${i + 1}" ${i === 0 ? 'aria-current="true"' : ''}>
              <img src="${escapeHTML(fileURL(src))}" alt="" width="72" height="90" loading="lazy">
            </button>`).join('')}
        </div>` : ''}
    </div>`;
}

const track = () => $('carTrack');

function carIndex() {
  const t = track();
  return t ? Math.round(t.scrollLeft / t.clientWidth) : 0;
}

function carGo(index) {
  const t = track();
  if (!t) return;
  const count = t.children.length;
  const next = (index + count) % count;
  t.scrollTo({ left: next * t.clientWidth, behavior: scrollBehavior });
}

function syncCarousel() {
  const t = track();
  if (!t) return;
  const index = carIndex();
  const count = $('carCount');
  if (count) count.textContent = `${index + 1} / ${t.children.length}`;
  document.querySelectorAll('.car-thumbs button').forEach((b, i) => {
    if (i === index) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });
}

function openCard(id) {
  const item = items.find(x => x.id === Number(id));
  if (!item) return;
  activeDetail = item;

  $('detailMedia').innerHTML = carouselHTML(item);
  $('detailCode').textContent = [item.code, item.collection].filter(Boolean).join(' — ');
  $('detailName').textContent = item.name;
  $('detailDescription').textContent = item.description;
  $('detailDescription').hidden = !item.description;

  const fields = [
    ['Категория', item.category], ['Коллекция', item.collection], ['Материал', item.material],
    ['Состав', item.composition], ['Цвет', item.color],
    ['Сезон и год', [item.season, item.year].filter(Boolean).join(', ')], ['Дизайнер', item.designer]
  ].filter(([, value]) => value);
  $('detailList').innerHTML = fields.map(([k, v]) => `<dt>${escapeHTML(k)}</dt><dd>${escapeHTML(v)}</dd>`).join('');
  $('detail3D').hidden = !item.model;

  if (!$('itemDialog').open) $('itemDialog').showModal();
  document.body.classList.add('modal-open');
  $('itemDialog').scrollTop = 0;
  syncCarousel();
}

$('detailMedia').addEventListener('click', event => {
  const prev = event.target.closest('[data-car]');
  if (prev) carGo(carIndex() + Number(prev.dataset.car));
  const thumb = event.target.closest('[data-thumb]');
  if (thumb) carGo(Number(thumb.dataset.thumb));
});
$('detailMedia').addEventListener('scroll', () => requestAnimationFrame(syncCarousel), true);

$('itemDialog').addEventListener('keydown', event => {
  if (!track() || event.target.closest('select, input, textarea')) return;
  if (event.key === 'ArrowLeft') { event.preventDefault(); carGo(carIndex() - 1); }
  if (event.key === 'ArrowRight') { event.preventDefault(); carGo(carIndex() + 1); }
});
$('itemDialog').addEventListener('close', () => document.body.classList.remove('modal-open'));
$('closeDialog').addEventListener('click', () => $('itemDialog').close());
$('itemDialog').addEventListener('click', event => { if (event.target === $('itemDialog')) $('itemDialog').close(); });

// ───────── 3D-просмотр ─────────
let viewVersion = 0;
let viewerReady = null;

function whenViewerDefined() {
  if (!viewerReady) {
    viewerReady = Promise.race([
      customElements.whenDefined('model-viewer'),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 20000))
    ]).catch(error => { viewerReady = null; throw error; });
  }
  return viewerReady;
}

function status(text, error = false) {
  $('viewerStatus').textContent = text;
  $('viewerStatus').classList.toggle('error', error);
}

async function selectModel(id) {
  const item = items.find(x => x.id === Number(id));
  if (!item || !item.model) return;
  const version = ++viewVersion;
  const viewer = $('modelViewer');
  viewer.hidden = true;
  viewer.removeAttribute('src');

  $('viewerPlaceholder').hidden = false;
  $('viewerPoster').src = firstPhoto(item) ? fileURL(firstPhoto(item)) : '';
  $('viewerPoster').alt = item.name;
  status('Загружаем модель…');
  try {
    await whenViewerDefined();
    if (version !== viewVersion) return;
    viewer.alt = '3D-модель: ' + item.name;
    viewer.setAttribute('src', fileURL(item.model));
    viewer.hidden = false;
  } catch (error) {
    if (version === viewVersion) status('Не удалось загрузить 3D-компонент. Проверьте подключение к Интернету.', true);
  }
}

$('modelViewer').addEventListener('load', () => {
  if (!$('modelViewer').getAttribute('src')) return;
  $('viewerPlaceholder').hidden = true;
  status('');
});
$('modelViewer').addEventListener('error', () => {
  if (!$('modelViewer').getAttribute('src')) return;
  $('modelViewer').hidden = true;
  $('viewerPlaceholder').hidden = false;
  status('Файл модели не открылся.', true);
});

function setupViewer() {
  const withModel = items.filter(i => i.model);
  $('viewer').hidden = withModel.length === 0;
  $('navLinks').querySelector('[data-nav="viewer"]').hidden = withModel.length === 0;
  if (!withModel.length) return;
  $('viewerSelect').replaceChildren(...withModel.map(i => new Option(`${i.code} — ${i.name}`, i.id)));
  selectModel(withModel[0].id);
}

$('viewerSelect').addEventListener('change', event => selectModel(event.target.value));
$('autoRotate').addEventListener('change', event => $('modelViewer').toggleAttribute('auto-rotate', event.target.checked));
$('detail3D').addEventListener('click', () => {
  $('itemDialog').close();
  $('viewerSelect').value = String(activeDetail.id);
  selectModel(activeDetail.id);
  $('viewer').scrollIntoView({ behavior: scrollBehavior });
});

// ───────── Общие обработчики ─────────
$('searchInput').addEventListener('input', renderCatalog);
$('sortSelect').addEventListener('change', renderCatalog);
$('resetFilters').addEventListener('click', resetFilters);

document.addEventListener('click', event => {
  const open = event.target.closest('[data-open]');
  if (open) openCard(open.dataset.open);
  if (event.target.closest('[data-reset]')) resetFilters();
  const tile = event.target.closest('[data-collection]');
  if (tile) {
    resetFilters();
    $('collectionFilter').value = tile.dataset.collection;
    $('collectionFilter').closest('details').open = true;
    renderCatalog();
    $('catalog').scrollIntoView({ behavior: scrollBehavior });
  }
});

$('menuButton').addEventListener('click', () => {
  const open = $('navLinks').classList.toggle('is-open');
  $('menuButton').setAttribute('aria-expanded', String(open));
});
$('navLinks').addEventListener('click', event => {
  if (event.target.closest('a')) {
    $('navLinks').classList.remove('is-open');
    $('menuButton').setAttribute('aria-expanded', 'false');
  }
});

// ───────── Запуск ─────────
(async function start() {
  try {
    await loadItems();
  } catch (error) {
    showLoadError();
    return;
  }
  buildFilters();
  renderHero();
  renderCollections();
  renderCatalog();
  setupViewer();
})();
