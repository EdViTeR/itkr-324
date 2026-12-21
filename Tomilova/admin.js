'use strict';
const $ = id => document.getElementById(id);

// Исправленный escapeHTML (в вашем исходнике был битый синтаксис стрелочных функций)
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

const fileURL = path => path.split('/').map(encodeURIComponent).join('/');
const plural = (n, f) => {
    const a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? f[0] : a >= 2 && a <= 4 && (b < 10 || b >= 20) ? f[1] : f[2];
};

let items = [];
let editingId = null;      
let photos = [];           
let model = '';            
let busy = 0;              
let deleteTarget = null;

// ───────── Запросы к серверу ─────────
async function api(method, url, body) {
    let response;
    try {
        response = await fetch(url, {
            method,
            headers: body ? { 'Content-Type': 'application/json' } : undefined,
            body: body ? JSON.stringify(body) : undefined
        });
    } catch (e) {
        throw new Error('Нет связи с сервером. Проверьте, что server.py запущен.');
    }
    let data = null;
    try { data = await response.json(); } catch (e) { /* пустой ответ */ }
    if (!response.ok) throw new Error((data && data.error) || 'Ошибка сервера (' + response.status + ').');
    return data;
}

async function uploadFile(file) {
    let response;
    try {
        response = await fetch('/api/upload', {
            method: 'POST',
            headers: { 'X-Filename': encodeURIComponent(file.name), 'Content-Type': 'application/octet-stream' },
            body: file
        });
    } catch (e) {
        throw new Error('Нет связи с сервером. Проверьте, что server.py запущен.');
    }
    let data = null;
    try { data = await response.json(); } catch (e) { /* пустой ответ */ }
    if (!response.ok) throw new Error(`${file.name}: ${(data && data.error) || 'не удалось загрузить'}`);
    return data.url;
}

// ───────── Сообщения ─────────
let toastTimer;
function toast(text, isError = false) {
    const el = $('toast');
    el.textContent = text;
    el.classList.toggle('error', isError);
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 4000);
}

function formError(text) {
    $('formError').textContent = text || '';
    $('formError').hidden = !text;
}

// ───────── Список ─────────
async function load() {
    try {
        items = await api('GET', '/api/products');
    } catch (error) {
        $('countInfo').textContent = '';
        toast(error.message, true);
        return;
    }
    render();
}

function render() {
    $('countInfo').textContent = items.length + ' ' + plural(items.length, ['карточка', 'карточки', 'карточек']);
    $('emptyState').hidden = items.length > 0;
    
    // Добавляем data-label для красивой адаптивной верстки карточками на телефоне
    $('rows').innerHTML = items.map(item => `
        <tr>
            <td data-label="Фото"><div class="thumb">${item.photos[0] ? `<img src="${escapeHTML(fileURL(item.photos[0]))}" alt="" loading="lazy">` : ''}</div></td>
            <td class="code" data-label="Артикул">${escapeHTML(item.code)}</td>
            <td class="name" data-label="Название">${escapeHTML(item.name)}</td>
            <td data-label="Категория">${escapeHTML(item.category)}</td>
            <td data-label="Коллекция">${escapeHTML(item.collection)}</td>
            <td data-label="Действия">
                <div class="row-actions">
                    <button class="link-button" type="button" data-edit="${item.id}" aria-label="Изменить: ${escapeHTML(item.name)}">Изменить</button>
                    <button class="link-button danger-link" type="button" data-delete="${item.id}" aria-label="Удалить: ${escapeHTML(item.name)}">Удалить</button>
                </div>
            </td>
        </tr>
    `).join('');
    fillDatalists();
}

function fillDatalists() {
    const fields = { category: 'dl-category', collection: 'dl-collection', material: 'dl-material', color: 'dl-color', season: 'dl-season', designer: 'dl-designer' };
    for (const [field, id] of Object.entries(fields)) {
        const values = [...new Set(items.map(i => i[field]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru'));
        $(id).replaceChildren(...values.map(v => { const o = document.createElement('option'); o.value = v; return o; }));
    }
}

// ───────── Форма ─────────
const textFields = { 
    fName: 'name', fCode: 'code', fCategory: 'category', fCollection: 'collection', fMaterial: 'material',
    fColor: 'color', fSeason: 'season', fYear: 'year', fDesigner: 'designer', fComposition: 'composition', fDescription: 'description' 
};

function openForm(id) {
    const item = id == null ? null : items.find(i => i.id === Number(id));
    editingId = item ? item.id : null;
    photos = item ? [...item.photos] : [];
    model = item ? item.model : '';
    for (const [elId, field] of Object.entries(textFields)) $(elId).value = item ? (item[field] ?? '') : '';
    if (!item) { $('fYear').value = new Date().getFullYear(); $('fSeason').value = 'Зима'; }
    $('formTitle').textContent = item ? 'Изменить карточку' : 'Новая карточка';
    formError('');
    renderPhotos();
    renderModel();
    $('saveButton').disabled = false;
    $('saveButton').textContent = 'Сохранить';
    $('formDialog').showModal();
    $('formDialog').querySelector('.form-body').scrollTop = 0;
    $('fName').focus();
}

function renderPhotos() {
    $('photoList').innerHTML = photos.map((src, i) => `
        <li class="photo-item">
            <div class="pic">
                <img src="${escapeHTML(fileURL(src))}" alt="Фото ${i + 1}">
                ${i === 0 ? '<span class="badge">Главное</span>' : ''}
            </div>
            <div class="photo-actions">
                <button type="button" data-move="${i}:-1" aria-label="Сдвинуть фото ${i + 1} влево" ${i === 0 ? 'disabled' : ''}>←</button>
                <button type="button" data-move="${i}:1" aria-label="Сдвинуть фото ${i + 1} вправо" ${i === photos.length - 1 ? 'disabled' : ''}>→</button>
                <button type="button" class="remove" data-remove="${i}" aria-label="Убрать фото ${i + 1}">Убрать</button>
            </div>
        </li>
    `).join('');
}

function renderModel() {
    $('modelName').textContent = model ? model.split('/').pop() : 'Модель не добавлена';
    $('modelRemove').hidden = !model;
}

$('photoList').addEventListener('click', event => {
    const move = event.target.closest('[data-move]');
    const remove = event.target.closest('[data-remove]');
    if (move) {
        const [i, dir] = move.dataset.move.split(':').map(Number);
        const j = i + dir;
        if (j < 0 || j >= photos.length) return;
        [photos[i], photos[j]] = [photos[j], photos[i]];
        renderPhotos();
        const same = $('photoList').querySelector(`[data-move="${j}:${dir}"]`);
        const other = $('photoList').querySelector(`[data-move="${j}:${-dir}"]`);
        (same && !same.disabled ? same : other)?.focus();
    }
    if (remove) {
        photos.splice(Number(remove.dataset.remove), 1);
        renderPhotos();
    }
});

async function handleUploads(files, kind) {
    const label = kind === 'photo' ? $('photoLabel') : $('modelLabel');
    label.classList.add('is-busy');
    busy++;
    $('saveButton').disabled = true;
    formError('');
    try {
        const list = [...files];
        for (let n = 0; n < list.length; n++) {
            label.textContent = list.length > 1 ? `Загружаем ${n + 1} из ${list.length}…` : 'Загружаем…';
            const url = await uploadFile(list[n]);
            if (kind === 'photo') { photos.push(url); renderPhotos(); } else { model = url; renderModel(); }
        }
    } catch (error) {
        formError(error.message);
    } finally {
        busy--;
        label.classList.remove('is-busy');
        label.textContent = kind === 'photo' ? 'Добавить фото' : 'Выбрать GLB-файл';
        if (!busy) $('saveButton').disabled = false;
    }
}

$('photoInput').addEventListener('change', event => {
    const files = event.target.files;
    if (files.length) handleUploads(files, 'photo').finally(() => { event.target.value = ''; });
});

$('modelInput').addEventListener('change', event => {
    const files = event.target.files;
    if (files.length) handleUploads(files, 'model').finally(() => { event.target.value = ''; });
});

$('modelRemove').addEventListener('click', () => { model = ''; renderModel(); });

for (const id of ['photoLabel', 'modelLabel']) {
    $(id).addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); $(id === 'photoLabel' ? 'photoInput' : 'modelInput').click(); }
    });
}

$('productForm').addEventListener('submit', async event => {
    event.preventDefault();
    if (!$('fName').value.trim()) {
        formError('Укажите название изделия.');
        $('fName').focus();
        return;
    }
    const payload = { photos, model };
    for (const [elId, field] of Object.entries(textFields)) payload[field] = $(elId).value;
    $('saveButton').disabled = true;
    $('saveButton').textContent = 'Сохраняем…';
    formError('');
    try {
        if (editingId == null) await api('POST', '/api/products', payload);
        else await api('PUT', '/api/products/' + editingId, payload);
        $('formDialog').close();
        await load();
        toast('Карточка сохранена.');
    } catch (error) {
        formError(error.message);
        $('saveButton').disabled = false;
        $('saveButton').textContent = 'Сохранить';
    }
});

$('createButton').addEventListener('click', () => openForm(null));
$('closeForm').addEventListener('click', () => $('formDialog').close());
$('cancelForm').addEventListener('click', () => $('formDialog').close());

// ───────── Удаление ─────────
$('rows').addEventListener('click', event => {
    const edit = event.target.closest('[data-edit]');
    const del = event.target.closest('[data-delete]');
    if (edit) openForm(edit.dataset.edit);
    if (del) {
        deleteTarget = items.find(i => i.id === Number(del.dataset.delete));
        if (!deleteTarget) return;
        $('confirmText').textContent = `«${deleteTarget.name}» исчезнет из каталога вместе с загруженными фотографиями. Отменить это нельзя.`;
        $('confirmDialog').showModal();
    }
});

$('confirmCancel').addEventListener('click', () => $('confirmDialog').close());
$('confirmOk').addEventListener('click', async () => {
    if (!deleteTarget) return;
    $('confirmOk').disabled = true;
    try {
        await api('DELETE', '/api/products/' + deleteTarget.id);
        $('confirmDialog').close();
        await load();
        toast('Карточка удалена.');
    } catch (error) {
        $('confirmDialog').close();
        toast(error.message, true);
    } finally {
        $('confirmOk').disabled = false;
        deleteTarget = null;
    }
});

load();