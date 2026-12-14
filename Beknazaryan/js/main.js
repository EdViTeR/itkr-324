// В max укажите ссылку из профиля мастерской, чтобы заменить поиск прямым чатом.
const contacts = {
    telegram: 'https://t.me/foto_atele',
    max: '',
    jobsPhone: 'tel:+79684105691',
    jobs: 'https://t.me/linkslld'
};

for (const link of document.querySelectorAll('a[data-contact]')) {
    const href = contacts[link.dataset.contact];
    if (href) {
        link.href = href;
        link.hidden = false;
    }
}

if (!contacts.max) {
    const lookup = document.getElementById('max-lookup');
    const help = document.getElementById('max-help');
    const copy = help.querySelector('button');
    const number = help.querySelector('strong');
    lookup.hidden = false;
    lookup.addEventListener('click', () => {
        help.hidden = !help.hidden;
        lookup.setAttribute('aria-expanded', String(!help.hidden));
        copy.textContent = 'Скопировать номер';
    });
    copy.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(number.textContent.replace(/[^+0-9]/g, ''));
            copy.textContent = 'Номер скопирован';
        } catch {
            const range = document.createRange();
            range.selectNodeContents(number);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            copy.textContent = 'Скопируйте выделенный номер';
        }
    });
}

   // Скрипт для независимого переключения вкладок (в Услугах и в Портфолио)
    function switchService(evt, serviceId) {
        const container = evt.currentTarget.closest('.services-section');
        container.querySelectorAll('.service-tab-pane').forEach(el => el.classList.remove('active'));
        container.querySelectorAll('.service-tab-btn').forEach(el => el.classList.remove('active'));
        
        document.getElementById(serviceId).classList.add('active');
        evt.currentTarget.classList.add('active');
    }

    function toggleAllServices(listId, btn) {
    const box = document.getElementById(listId);
    box.classList.toggle('open');
    
    if (box.classList.contains('open')) {
      btn.textContent = 'Скрыть полный список ↑';
    } else {
      btn.textContent = listId === 'all-photo-list' ? 'Смотреть все фотоуслуги ↓' : 'Смотреть все услуги ателье ↓';
    }
  }
const header = document.querySelector('header');

function updateHeader() {
    header.classList.toggle('scrolled', window.scrollY > 4);
}

updateHeader();
window.addEventListener('scroll', updateHeader, {passive: true});
window.addEventListener('pageshow', updateHeader);

    function closeServiceModal(evt) {
        if (evt.target.id === 'service-modal' || evt.target.closest('.modal-close-btn')) {
            document.getElementById('service-modal').classList.remove('open');
        }
    }

const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const priceLine = row => `<li><span>${escapeHTML(row.name)}</span><span class="price-place">${escapeHTML(row.price)}</span></li>`;
let prices;
let signature;

function groups(rows, field) {
    const result = new Map();
    for (const row of rows) {
        if (!result.has(row[field])) result.set(row[field], []);
        result.get(row[field]).push(row);
    }
    return result;
}

function uniqueRates(rows) {
    const seen = new Set();
    return rows.filter(row => {
        const key = JSON.stringify([row.name, row.price].map(value =>
            String(value).trim().replace(/\s+/g, ' ').toLocaleLowerCase('ru')));
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

function cardTitle(tab, card) {
    return tab === 'sewing' && card.id === 'slider' &&
        /^заменить бегунок$/iu.test(card.title.trim()) ? 'Дополнительные услуги' : card.title;
}

function additionalRates(data, tab, cards) {
    const normalize = name => name.trim().replace(/\s+/gu, ' ').toLocaleLowerCase('ru');
    const visibleIds = new Set(cards.map(card => card.id));
    const covered = new Set(data[tab + '_modal']
        .filter(row => visibleIds.has(row.card_id))
        .map(row => normalize(row.name)));
    for (const card of cards) covered.add(normalize(card.title));

    return data[tab + '_full'].filter(row => {
        if (tab === 'photo') return !covered.has(normalize(row.name));
        // В окне ателье материал указан в скобках, а в полном прайсе — в подгруппе.
        const [operation, material] = row.group.split(/\s+·\s+/u);
        const item = material ? row.name + ' (' + material + ')' : row.name;
        const path = [row.category, operation === 'Услуги' ? '' : operation, item];
        return !covered.has(normalize(path.filter(Boolean).join(' · ')));
    });
}

function cardPrice(value) {
    return String(value).split(/(\d+(?:[ \u00a0\u202f]\d{3})*)/u).map((part, i) =>
        i % 2 ? '<span class="price-digits">' + part + '</span>' : escapeHTML(part)
    ).join('');
}

function modalRates(tab, id) {
    const rows = prices[tab + '_modal'].filter(row => row.card_id === id);
    if (tab === 'photo') return uniqueRates(rows).map(priceLine).join('');
    const sections = new Map();
    for (const row of rows) {
        const parts = row.name.split(/\s+·\s+/);
        const name = parts.pop();
        const section = parts.join(' · ');
        if (!sections.has(section)) sections.set(section, []);
        sections.get(section).push({...row, name});
    }
    let html = '';
    for (const [section, items] of sections) {
        const lines = uniqueRates(items).map(priceLine).join('');
        html += section ? '<li class="price-group-item"><strong>' + escapeHTML(section) +
            '</strong><ul class="sub-price-list">' + lines + '</ul></li>' : lines;
    }
    return html;
}

function fullList(rows, tab) {
    let html = '';
    for (const [section, sections] of groups(rows, 'section')) {
        html += '<h3>' + escapeHTML(section) + '</h3>';
        for (const [category, categories] of groups(sections, 'category')) {
            html += tab === 'photo' ? '<h4>' + escapeHTML(category) + '</h4>' :
                '<details><summary>' + escapeHTML(category) + '</summary>';
            html += '<ul class="price-list">';
            for (const [group, items] of groups(categories, 'group')) {
                for (const [rate, variants] of groups(items, 'group_price')) {
                    const lines = uniqueRates(variants).map(priceLine).join('');
                    html += (group && group !== 'Услуги') || rate
                        ? '<li class="price-group-item"><div class="price-main-line"><strong>' +
                            escapeHTML(group) + '</strong><span>' + escapeHTML(rate) +
                            '</span></div><ul class="sub-price-list">' + lines + '</ul></li>'
                        : lines;
                }
            }
            html += '</ul>' + (tab === 'photo' ? '' : '</details>');
        }
    }
    if (tab === 'sewing') html += '<p class="price-note">Материалы и фурнитура оплачиваются отдельно. Итоговая цена — после осмотра. Надбавка за срочность — 50%. Принимаем чистые изделия. Работы вне прайса оцениваются по договорённости.</p>';
    return html;
}

function renderPrices(data) {
    const next = JSON.stringify(data);
    if (next === signature) return;
    const expanded = expandedPrices();
    prices = data;
    for (const tab of ['photo', 'sewing']) {
        const grid = document.querySelector('#' + tab + '-services .services-grid');
        const cards = tab === 'sewing' ? data.sewing_cards.filter(card => card.id !== 'slider') : data.photo_cards;
        grid.innerHTML = cards.map(card => `
            <article class="service-card ${card.id==='doc'?'highlight-card':''}">
                ${card.image ? `<img class="service-img" loading="lazy" src="${escapeHTML(card.image)}" alt="${escapeHTML(card.alt)}">` : ''}
                <h4>${escapeHTML(cardTitle(tab, card))}</h4><p>${escapeHTML(card.description)}</p>
                <div class="card-price-row"><span class="card-price">${cardPrice(card.min_price)}</span>
                <button class="price-btn" data-id="${escapeHTML(card.id)}">Подробнее</button></div>
            </article>`).join('');
        grid.onclick = event => {
            const button = event.target.closest('button[data-id]');
            if (button) openServiceModal(tab, button.dataset.id);
        };
        const extras = additionalRates(data, tab, cards);
        document.getElementById('all-'+tab+'-list').innerHTML = extras.length
            ? fullList(extras, tab) : '<p>Все услуги представлены в карточках выше.</p>';
    }
    applyExpanded(expanded);
    signature = next;
    try { sessionStorage.setItem('lilia:catalog:v2', next); }
    catch { /* The API also works without tab storage. */ }
}

// Черновые ответы для согласования с мастерами. Ключи совпадают с id карточек прайса.
const serviceQuestions = {
    photo: {
        doc: [
            ['Когда будут готовы фотографии?', 'Обычно фотографии готовы через 5–10 минут после съёмки. Если вы спешите, уточните время у фотографа перед съёмкой.'],
            ['Что взять с собой?', 'Если фото нужно для визы или пропуска, возьмите требования к размеру снимка и цвету фона.']
        ],
        print: [['Как передать фотографии для печати?', 'Принесите фотографии на телефоне или флешке. При выборе и кадрировании снимков обязательно расскажите фотографу обо всех своих пожеланиях. Уточните желаемый размер, расположение изображения, наличие полей и другие важные детали. Это поможет нам подготовить фотографии именно так, как вы хотите.']],
        retouch: [['Как объяснить, какую ретушь я хочу?', 'Принесите оригинал в полном разрешении и покажите, что хотите поправить. Например, убрать блик на очках или смягчить тени на лице.']],
        scan: [['Как подготовить фотографии к сканированию?', 'Принесите снимки в нужном порядке. Если они вклеены в альбом, возьмите его целиком: старую бумагу легко повредить при отделении.']],
        restore: [['Что понадобится для реставрации', 'Лучше всего принести оригинал фотографии, даже если он сильно повреждён, порван или выцвел. Если оригинал не сохранился, подойдёт и фотография снимка, сделанная на телефон. По возможности выберите наиболее чёткую версию.']],
        enhance: [['Можно ли улучшить качество фотографии прямо с телефона?', 'Да! Просто принесите телефон с фотографией. Наш фотограф поможет вам передать файл в нужном размере и максимально доступном качестве, а также подскажет, как можно улучшить снимок.']],
        media: [['Как сохранить макет перед печатью?', 'Для документа с готовой вёрсткой подойдёт PDF. Проверьте размер страницы, поля и количество копий.']],
        lamin: [['Можно ли заламинировать оригинал документа?', 'Сначала уточните у организации, которая выдала документ, допустима ли плёнка. Если важны печать или отметки на бумаге, для ламинирования лучше взять копию.']]
    },
    sewing: {
        trousers: [
            ['Нужна ли примерка?', 'Да, на примерке мастер отметит длину обеих брючин с учётом посадки.'],
            ['Какую обувь взять?', 'Возьмите пару, с которой будете носить брюки. Высота подошвы влияет на то, где ляжет край.']
        ],
        sleeves: [['В чём прийти на примерку?', 'Наденьте под пиджак или куртку привычный слой одежды. Так мастер сможет отметить длину рукава, когда вы стоите и сгибаете руку.']],
        zip: [['Нужно ли заранее покупать молнию?', 'Сначала принесите вещь со старой застёжкой. Мастер проверит бегунок и подберёт подходящую длину и тип молнии.']],
        hem: [['Как определить длину подола?', 'Принесите обувь, с которой будете носить вещь. На примерке удобно посмотреть длину спереди, сбоку и в движении.']],
        fit: [['Можно ли заранее понять, получится ли расширить вещь?', 'Это зависит от запаса ткани внутри швов. Принесите вещь на примерку, чтобы мастер оценил, сколько можно выпустить.']],
        damage: [['Что принести вместе с повреждённой вещью?', 'Если сохранились лоскут такой же ткани или оторванная деталь, возьмите их с собой. Они пригодятся при подборе способа ремонта.']],
        outerwear: [['Нужно ли приносить съёмные детали?', 'Возьмите пояс, капюшон и подстёжку, если они относятся к месту ремонта или влияют на посадку.']],
        textile: [['Что измерить перед ремонтом штор?', 'Измерьте расстояние от крепления на карнизе до желаемого нижнего края. Для пары штор запишите мерку с обеих сторон окна.']]
    }
};

function openServiceModal(tab, id) {
    const card = prices[tab+'_cards'].find(row => row.id === id);
    document.getElementById('modal-title').textContent = cardTitle(tab, card);
    document.getElementById('modal-price-list').innerHTML = modalRates(tab, id);
    const note = document.getElementById('modal-note');
    note.textContent = card.note;
    note.hidden = !card.note;
    document.getElementById('media-help').hidden = tab !== 'photo' || id !== 'media';
    const questions = serviceQuestions[tab]?.[id] ?? [];
    document.getElementById('service-questions').innerHTML = questions.map(([question, answer]) =>
        '<dt>' + escapeHTML(question) + '</dt><dd>' + escapeHTML(answer) + '</dd>'
    ).join('');
    const destination = document.getElementById('modal-studios');
    destination.href = tab === 'photo' ? '#moscow' : '#studios';
    destination.textContent = tab === 'photo' ? 'Фотосалон на ВДНХ, 41/9' : 'Выбрать филиал ателье';
    document.querySelector('#service-modal .modal-window').scrollTop = 0;
    document.getElementById('service-modal').classList.add('open');
}

document.getElementById('modal-studios').addEventListener('click', () => {
    document.getElementById('service-modal').classList.remove('open');
});

async function loadPrices() {
    let delay = 300000;
    try {
        const response = await fetch('./api/prices', {cache:'no-store'});
        if (!response.ok) throw Error(response.status);
        const result = await response.json();
        renderPrices(result.data);
        if (result.refreshing) delay = 1500;
    } catch {
        if (!prices) {
            const response = await fetch('./data/prices.json', {cache:'no-store'});
            renderPrices(await response.json());
        }
    } finally {
        setTimeout(loadPrices, delay);
    }
}
// Состояние принадлежит конкретной записи истории этой вкладки.
function expandedPrices() {
    return Array.from(document.querySelectorAll('.more-services-box details'), detail => detail.open);
}

function applyExpanded(states) {
    document.querySelectorAll('.more-services-box details').forEach((detail, i) => {
        if (i < states.length) detail.open = states[i];
    });
}

let restoring = Boolean(reloadPlace);
function savePlace() {
    if (restoring) return;
    const place = {
        url: location.href,
        y: window.scrollY,
        panes: Array.from(document.querySelectorAll('.service-tab-pane.active'), pane => pane.id),
        lists: Array.from(document.querySelectorAll('.more-services-box.open'), list => list.id),
        expanded: expandedPrices()
    };
    try {
        sessionStorage.setItem(positionKey, JSON.stringify(place));
    } catch {
        history.replaceState({...history.state, readingPlace: place}, '');
    }
}

window.addEventListener('pagehide', savePlace);
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') savePlace();
});

function restorePlace(saved) {
    for (const id of [...saved.panes, ...saved.lists]) {
        const target = document.getElementById(id);
        if (!target || target.matches('.active,.open')) continue;
        const button = [...document.querySelectorAll('button[onclick]')]
            .find(el => el.getAttribute('onclick').includes("'" + id + "'"));
        button?.click();
    }
    applyExpanded(saved.expanded);
    // Restore the page coordinate, independent of the closest section or URL fragment.
    const align = () => {
        if (Math.abs(window.scrollY - saved.y) > 0.5) {
            window.scrollTo({top: saved.y, behavior: 'instant'});
        }
    };
    const observer = new ResizeObserver(align);
    observer.observe(document.body);
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'pagehide'];
    function release() {
        observer.disconnect();
        for (const event of events) window.removeEventListener(event, release, true);
        window.removeEventListener('pageshow', align);
        history.scrollRestoration = 'auto';
    }
    for (const event of events) window.addEventListener(event, release, {capture:true, passive:true});
    window.addEventListener('pageshow', align, {once:true});
    align();
    document.documentElement.classList.remove('restoring');
    restoring = false;
}

async function startPage() {
    if (restoring) {
        try {
            const cached = sessionStorage.getItem('lilia:catalog:v2');
            if (cached) renderPrices(JSON.parse(cached));
        } catch { /* Load the catalog if no usable copy was saved. */ }
        if (!prices) {
            try { await loadPrices(); }
            finally { restorePlace(reloadPlace); }
            return;
        }
        restorePlace(reloadPlace);
    }
    loadPrices();
}
startPage();

const viewer = document.getElementById('viewer');
document.getElementById('portfolio').addEventListener('click', event => {
    const work = event.target.closest('[data-preview]');
    if (!work) return;
    const thumbnail = work.querySelector('img');
    const overview = viewer.querySelector('.viewer-overview');
    overview.src = thumbnail.currentSrc || thumbnail.src;
    overview.alt = thumbnail.alt;
    viewer.querySelector('h2').textContent = work.querySelector('span').textContent;
    const details = viewer.querySelector('#viewer-details');
    const template = work.nextElementSibling;
    details.replaceChildren();
    if (template?.matches('template[data-work-details]')) {
        details.append(template.content.cloneNode(true));
        for (const crop of details.querySelectorAll('.detail-crop')) {
            const image = new Image();
            image.src = overview.src;
            image.alt = '';
            crop.append(image);
        }
    }
    viewer.showModal();
    viewer.querySelector('.viewer-content').scrollTop = 0;
});
viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target.closest('button')) viewer.close();
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') document.getElementById('service-modal').classList.remove('open');
});

for (const track of document.querySelectorAll('#portfolio .gallery')) {
    const slides = Array.from(track.querySelectorAll('[data-preview]'));
    if (slides.length < 2) continue;
    const controls = document.createElement('div');
    controls.className = 'portfolio-controls';
    const dots = document.createElement('div');
    dots.className = 'portfolio-dots';
    const current = () => Math.min(slides.length - 1, Math.max(0,
        Math.round(track.scrollLeft / (slides[0].getBoundingClientRect().width || 1))));
    function go(index) {
        const target = (index + slides.length) % slides.length;
        track.scrollTo({left: target * slides[0].getBoundingClientRect().width, behavior: 'instant'});
        sync();
    }
    function button(label, text, action) {
        const node = document.createElement('button');
        node.type = 'button';
        node.setAttribute('aria-label', label);
        node.textContent = text;
        node.addEventListener('click', action);
        return node;
    }
    const previous = button('Предыдущая работа', '←', () => go(current() - 1));
    const next = button('Следующая работа', '→', () => go(current() + 1));
    previous.className = next.className = 'slide-arrow';
    slides.forEach((slide, i) => {
        dots.append(button('Показать работу: ' + slide.querySelector('span').textContent, '', () => go(i)));
    });
    controls.append(previous, dots, next);
    track.after(controls);
    function sync() {
        const index = current();
        Array.from(dots.children).forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
    }
    track.addEventListener('scroll', sync, {passive: true});
    new ResizeObserver(sync).observe(track);
    sync();
}
