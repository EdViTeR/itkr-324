#!/usr/bin/env python3
"""
NOËL — сервер сайта и база данных.

Запуск:   python server.py            (сайт откроется на http://localhost:8000)
Админка:  http://localhost:8000/admin.html

Только стандартная библиотека Python 3.8+: ничего устанавливать не нужно.
База данных — SQLite, файл data/noel.db создаётся при первом запуске.
Чтобы вернуть каталог к начальным данным, остановите сервер и удалите data/noel.db.
"""
import argparse
import json
import os
import re
import sqlite3
import sys
import uuid
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlparse

BASE = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE, 'data', 'noel.db')
UPLOADS = os.path.join(BASE, 'uploads')
MODELS = os.path.join(BASE, 'models')

MAX_UPLOAD = 150 * 1024 * 1024
MAX_JSON = 1024 * 1024

TEXT_FIELDS = {
    'code': 40, 'name': 160, 'category': 80, 'collection': 80, 'material': 120,
    'composition': 200, 'color': 60, 'season': 40, 'designer': 120, 'description': 2000,
}
FIELDS = ['code', 'name', 'category', 'collection', 'material', 'composition', 'color',
          'season', 'year', 'designer', 'description', 'photos', 'model']

# Начальные данные: заносятся в БД один раз, при её создании.
SEED = [
    dict(slug='zhar-ptitsa', ru='бордовое', name='Жар-птица', category='Комплекты', collection='Боярский терем',
         material='Бархат', composition='Вискоза 70%, хлопок 30%', color='Бордовый', designer='Ателье NOËL',
         description='Бордовая бархатная юбка с золотыми павлинами, короткая накидка с галуном и белая блуза с кружевным воротником.'),
    dict(slug='snegurushka', ru='белое', name='Снегурушка', category='Пальто', collection='Снежная горница',
         material='Букле, мех', composition='Шерсть 60%, полиэстер 40%', color='Белый', designer='Студия Silhouette',
         description='Длинное белое пальто с капюшоном, меховыми манжетами и расклешёнными рукавами. Под ним — платье с бисерной вышивкой.'),
    dict(slug='zolotoy-terem', ru='золотое', name='Золотой терем', category='Платья', collection='Боярский терем',
         material='Парча', composition='Полиэстер 80%, вискоза 20%', color='Золотой', designer='Ателье NOËL',
         description='Платье из золотой парчи с цветочным узором, кружевными рукавами и жемчужным воротником-стойкой.'),
    dict(slug='boyarynya', ru='длинное', name='Боярыня', category='Накидки', collection='Боярский терем',
         material='Шерсть, бархат', composition='Шерсть 80%, шёлк 20%', color='Чёрный', designer='Студия Silhouette',
         description='Длинная чёрная накидка с бархатным воротником-стойкой и золотой тесьмой по борту. Под ней — платье, расшитое пайетками.'),
    dict(slug='alaya-zarya', ru='красное', name='Алая заря', category='Комплекты', collection='Алая заря',
         material='Шерсть, мех', composition='Шерсть 90%, полиэстер 10%', color='Красный', designer='Ателье NOËL',
         description='Короткий красный жакет с застёжками из шнура и кружевом на плечах, чёрная юбка с меховым подолом.'),
    dict(slug='malinovyy-zvon', ru='бордо', name='Малиновый звон', category='Комплекты', collection='Алая заря',
         material='Кружево, твид', composition='Полиэстер 70%, хлопок 30%', color='Бордовый', designer='Студия Silhouette',
         description='Блуза цвета бордо, топ из ярусного кружева с узорной тесьмой, твидовые шорты и широкий пояс с бахромой.'),
    dict(slug='sinyaya-ptitsa', ru='синежелтое', name='Синяя птица', category='Платья', collection='Боярский терем',
         material='Атлас', composition='Вискоза 75%, полиэстер 25%', color='Синий', designer='Ателье NOËL',
         description='Длинное платье с золотым орнаментом, стойкой с оборкой и широким кушаком из галуна.'),
    dict(slug='serebryanaya-vyuga', ru='серое', name='Серебряная вьюга', category='Комплекты', collection='Снежная горница',
         material='Парча, шерсть', composition='Полиэстер 85%, металлизированная нить 15%', color='Серебристый', designer='Студия Silhouette',
         description='Серебристый укороченный жакет с пышными рукавами и чёрной вышивкой, длинное платье из тёмной шерсти.'),
    dict(slug='yablonevyy-tsvet', ru='короткое', name='Яблоневый цвет', category='Комплекты', collection='Снежная горница',
         material='Шерсть, мех', composition='Шерсть 75%, полиэстер 25%', color='Чёрный', designer='Ателье NOËL',
         description='Чёрный жакет с вышитыми цветами, меховым воротником и рукавами, юбка с кружевным подолом.'),
    dict(slug='izumrudnyy-uzor', ru='черное', name='Изумрудный узор', category='Пальто', collection='Снежная горница',
         material='Шерсть', composition='Шерсть 85%, полиэстер 15%', color='Чёрный', designer='Студия Silhouette',
         description='Приталенное чёрное пальто с изумрудной вышивкой, золотой тесьмой и бирюзовой вставкой по центру.'),
]

MAGIC = {
    'jpg': lambda b: b[:3] == b'\xff\xd8\xff',
    'jpeg': lambda b: b[:3] == b'\xff\xd8\xff',
    'png': lambda b: b[:8] == b'\x89PNG\r\n\x1a\n',
    'webp': lambda b: b[:4] == b'RIFF' and b[8:12] == b'WEBP',
    'gif': lambda b: b[:4] == b'GIF8',
    'glb': lambda b: b[:4] == b'glTF',
}


# ───────────── База данных ─────────────
def connect():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys = ON')
    return conn


def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    os.makedirs(UPLOADS, exist_ok=True)
    with connect() as db:
        db.execute('''CREATE TABLE IF NOT EXISTS products (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            code        TEXT NOT NULL DEFAULT '',
            name        TEXT NOT NULL,
            category    TEXT NOT NULL DEFAULT '',
            collection  TEXT NOT NULL DEFAULT '',
            material    TEXT NOT NULL DEFAULT '',
            composition TEXT NOT NULL DEFAULT '',
            color       TEXT NOT NULL DEFAULT '',
            season      TEXT NOT NULL DEFAULT '',
            year        INTEGER,
            designer    TEXT NOT NULL DEFAULT '',
            description TEXT NOT NULL DEFAULT '',
            photos      TEXT NOT NULL DEFAULT '[]',
            model       TEXT NOT NULL DEFAULT '',
            created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )''')
        if db.execute('PRAGMA user_version').fetchone()[0] == 0:
            for item in SEED:
                photos = ['images/%s-%d.jpg' % (item['slug'], n) for n in range(1, 5)]
                model_file = os.path.join(MODELS, item['ru'] + '.glb')
                model = 'models/%s.glb' % item['ru'] if os.path.isfile(model_file) else ''
                cur = db.execute(
                    '''INSERT INTO products (name, category, collection, material, composition, color,
                       season, year, designer, description, photos, model)
                       VALUES (?,?,?,?,?,?,?,?,?,?,?,?)''',
                    (item['name'], item['category'], item['collection'], item['material'],
                     item['composition'], item['color'], 'Зима', 2026, item['designer'],
                     item['description'], json.dumps(photos), model))
                db.execute('UPDATE products SET code = ? WHERE id = ?',
                           ('NY-%03d' % cur.lastrowid, cur.lastrowid))
            db.execute('PRAGMA user_version = 1')
        # файлы, загруженные в админке, но не сохранённые ни в одной карточке, удаляем
        remove_unused_uploads(db, {'uploads/' + f for f in os.listdir(UPLOADS)})


def row_to_dict(row):
    d = {k: row[k] for k in row.keys() if k not in ('created_at', 'updated_at')}
    try:
        d['photos'] = json.loads(d['photos'])
    except (TypeError, ValueError):
        d['photos'] = []
    return d


def safe_path(value, prefixes):
    """Разрешаем только пути внутри images/, uploads/ (и models/ для 3D)."""
    if not isinstance(value, str):
        return None
    value = value.strip()
    if '..' in value or '\\' in value or value.startswith('/'):
        return None
    return value if any(value.startswith(p) for p in prefixes) else None


def clean_product(data):
    """Проверка и очистка данных карточки. Возвращает (dict, ошибка)."""
    if not isinstance(data, dict):
        return None, 'Неверный формат данных.'
    out = {}
    for key, limit in TEXT_FIELDS.items():
        val = data.get(key, '')
        out[key] = (val if isinstance(val, str) else str(val or '')).strip()[:limit]
    if not out['name']:
        return None, 'Укажите название изделия.'
    year = data.get('year')
    if year in (None, ''):
        out['year'] = None
    else:
        try:
            out['year'] = int(year)
        except (TypeError, ValueError):
            return None, 'Год должен быть числом.'
        if not 1000 <= out['year'] <= 2200:
            return None, 'Укажите год в формате 2026.'
    photos = data.get('photos', [])
    if not isinstance(photos, list):
        return None, 'Неверный список фотографий.'
    out['photos'] = [p for p in (safe_path(x, ('images/', 'uploads/')) for x in photos[:30]) if p]
    out['model'] = safe_path(data.get('model', ''), ('models/', 'uploads/')) or ''
    return out, None


def remove_unused_uploads(db, candidates):
    """Удаляем загруженные файлы, на которые больше не ссылается ни одна карточка."""
    candidates = {c for c in candidates if c and c.startswith('uploads/')}
    if not candidates:
        return
    used = set()
    for row in db.execute('SELECT photos, model FROM products'):
        try:
            used.update(json.loads(row['photos']))
        except ValueError:
            pass
        used.add(row['model'])
    for path in candidates - used:
        full = os.path.normpath(os.path.join(BASE, path))
        if full.startswith(UPLOADS + os.sep) and os.path.isfile(full):
            try:
                os.remove(full)
            except OSError:
                pass


# ───────────── HTTP ─────────────
class Handler(SimpleHTTPRequestHandler):
    server_version = 'NoelServer/1.0'
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.glb': 'model/gltf-binary', '.webp': 'image/webp'}
    BLOCKED = ('/server.py', '/data', '/__pycache__')

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=BASE, **kwargs)

    def log_message(self, fmt, *args):
        sys.stderr.write('%s  %s\n' % (self.address_string(), fmt % args))

    # --- вспомогательные ---
    def send_json(self, payload, status=200):
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def fail(self, status, message):
        self.send_json({'error': message}, status)

    def read_body(self, limit):
        try:
            length = int(self.headers.get('Content-Length', '0'))
        except ValueError:
            length = -1
        if length < 0 or length > limit:
            return None
        return self.rfile.read(length)

    def product_id(self, path):
        m = re.fullmatch(r'/api/products/(\d+)', path)
        return int(m.group(1)) if m else None

    # --- GET ---
    def do_GET(self):
        path = unquote(urlparse(self.path).path)
        if path == '/api/products':
            with connect() as db:
                rows = db.execute('SELECT * FROM products ORDER BY id').fetchall()
            return self.send_json([row_to_dict(r) for r in rows])
        pid = self.product_id(path)
        if pid is not None:
            with connect() as db:
                row = db.execute('SELECT * FROM products WHERE id = ?', (pid,)).fetchone()
            return self.send_json(row_to_dict(row)) if row else self.fail(404, 'Карточка не найдена.')
        if path.startswith('/api/'):
            return self.fail(404, 'Не найдено.')
        if any(path == b or path.startswith(b + '/') for b in self.BLOCKED):
            return self.send_error(HTTPStatus.NOT_FOUND)
        return super().do_GET()

    def list_directory(self, path):
        self.send_error(HTTPStatus.NOT_FOUND)
        return None

    def end_headers(self):
        if not self.path.startswith('/uploads/') and not self.path.startswith('/images/'):
            self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    # --- POST / PUT / DELETE ---
    def do_POST(self):
        path = urlparse(self.path).path
        if path == '/api/upload':
            return self.handle_upload()
        if path == '/api/products':
            data = self.read_json()
            if data is None:
                return
            clean, err = clean_product(data)
            if err:
                return self.fail(400, err)
            with connect() as db:
                cur = db.execute(
                    '''INSERT INTO products (code, name, category, collection, material, composition,
                       color, season, year, designer, description, photos, model)
                       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)''',
                    (clean['code'], clean['name'], clean['category'], clean['collection'],
                     clean['material'], clean['composition'], clean['color'], clean['season'],
                     clean['year'], clean['designer'], clean['description'],
                     json.dumps(clean['photos']), clean['model']))
                pid = cur.lastrowid
                if not clean['code']:
                    db.execute('UPDATE products SET code = ? WHERE id = ?', ('NY-%03d' % pid, pid))
                row = db.execute('SELECT * FROM products WHERE id = ?', (pid,)).fetchone()
            return self.send_json(row_to_dict(row), 201)
        return self.fail(404, 'Не найдено.')

    def do_PUT(self):
        pid = self.product_id(urlparse(self.path).path)
        if pid is None:
            return self.fail(404, 'Не найдено.')
        data = self.read_json()
        if data is None:
            return
        clean, err = clean_product(data)
        if err:
            return self.fail(400, err)
        with connect() as db:
            old = db.execute('SELECT * FROM products WHERE id = ?', (pid,)).fetchone()
            if not old:
                return self.fail(404, 'Карточка не найдена.')
            code = clean['code'] or 'NY-%03d' % pid
            db.execute(
                '''UPDATE products SET code=?, name=?, category=?, collection=?, material=?, composition=?,
                   color=?, season=?, year=?, designer=?, description=?, photos=?, model=?,
                   updated_at=CURRENT_TIMESTAMP WHERE id=?''',
                (code, clean['name'], clean['category'], clean['collection'], clean['material'],
                 clean['composition'], clean['color'], clean['season'], clean['year'],
                 clean['designer'], clean['description'], json.dumps(clean['photos']),
                 clean['model'], pid))
            removed = set(json.loads(old['photos'] or '[]')) | {old['model']}
            remove_unused_uploads(db, removed)
            row = db.execute('SELECT * FROM products WHERE id = ?', (pid,)).fetchone()
        return self.send_json(row_to_dict(row))

    def do_DELETE(self):
        pid = self.product_id(urlparse(self.path).path)
        if pid is None:
            return self.fail(404, 'Не найдено.')
        with connect() as db:
            old = db.execute('SELECT * FROM products WHERE id = ?', (pid,)).fetchone()
            if not old:
                return self.fail(404, 'Карточка не найдена.')
            db.execute('DELETE FROM products WHERE id = ?', (pid,))
            remove_unused_uploads(db, set(json.loads(old['photos'] or '[]')) | {old['model']})
        return self.send_json({'deleted': pid})

    def read_json(self):
        body = self.read_body(MAX_JSON)
        if body is None:
            self.fail(413, 'Слишком большой запрос.')
            return None
        try:
            return json.loads(body.decode('utf-8'))
        except (ValueError, UnicodeDecodeError):
            self.fail(400, 'Неверный формат данных.')
            return None

    def handle_upload(self):
        name = unquote(self.headers.get('X-Filename', ''))
        ext = os.path.splitext(name)[1].lower().lstrip('.')
        if ext not in MAGIC:
            return self.fail(400, 'Допустимы форматы JPG, PNG, WEBP, GIF и GLB.')
        body = self.read_body(MAX_UPLOAD)
        if body is None:
            return self.fail(413, 'Файл больше 60 МБ.')
        if not MAGIC[ext](body):
            return self.fail(400, 'Содержимое файла не соответствует его формату.')
        filename = '%s.%s' % (uuid.uuid4().hex, 'jpg' if ext == 'jpeg' else ext)
        with open(os.path.join(UPLOADS, filename), 'wb') as f:
            f.write(body)
        return self.send_json({'url': 'uploads/' + filename}, 201)


def main():
    parser = argparse.ArgumentParser(description='Сервер сайта NOËL')
    parser.add_argument('--host', default='127.0.0.1', help='адрес (по умолчанию только этот компьютер)')
    parser.add_argument('--port', type=int, default=8000)
    args = parser.parse_args()
    init_db()
    httpd = ThreadingHTTPServer((args.host, args.port), Handler)
    print('Сайт:    http://localhost:%d' % args.port)
    print('Админка: http://localhost:%d/admin.html' % args.port)
    print('Остановить: Ctrl+C')
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print('\nСервер остановлен.')


if __name__ == '__main__':
    main()
