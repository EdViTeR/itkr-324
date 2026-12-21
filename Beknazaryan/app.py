"""Local atelier website and its published Google Sheets price feed."""
import csv
import io
import json
import logging
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import Lock, Thread
from urllib.parse import parse_qs, urlparse
from urllib.request import urlopen

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

ROOT = Path(__file__).resolve().parent
SEED = json.loads((ROOT / "data/prices.json").read_text("utf-8"))
CACHE = ROOT / "data/last-good.json"
CONFIG = ROOT / "sheets.json"
TTL = 300
lock = Lock()
busy = False
deadline = 0
status = "local"
message = ""


def validate(data):
    for name, sample in SEED.items():
        required = {"cards": ["id", "title", "min_price"], "modal": ["card_id", "name", "price"],
                    "full": ["section", "category", "name", "price"]}[name.split("_")[1]]
        if not data[name] or any(set(row) != set(sample[0]) or any(not row[k] for k in required)
                                 for row in data[name]):
            raise ValueError(f"Проверьте столбцы и строки листа {name}")
    for tab in ("photo", "sewing"):
        ids = [row["id"] for row in data[tab+"_cards"]]
        if len(set(ids)) != len(ids) or set(ids) != {r["card_id"] for r in data[tab+"_modal"]}:
            raise ValueError(f"Проверьте id карточек и card_id в {tab}")
    # Пока опубликованный CSV содержит старые заглушки, берём цены из локального прайса.
    # Любая явно заданная сумма из таблицы имеет приоритет.
    defaults = {row["name"]: row["price"] for row in SEED["photo_full"]
                if row["name"] in ("Создание коллажа", "Визитки")}
    for row in data["photo_full"]:
        if row["name"] in defaults and row["price"].strip().casefold() == "по запросу":
            row["price"] = defaults[row["name"]]
    return data


try:
    current = validate(json.loads(CACHE.read_text("utf-8")))
    status = "disk"
except (OSError, ValueError, KeyError, TypeError):
    current = SEED


def fetch_sheet(pair):
    name, url = pair
    parsed = urlparse(url)
    if parsed.scheme != "https" or parsed.hostname != "docs.google.com" or parse_qs(parsed.query).get("output") != ["csv"]:
        raise ValueError(f"Нужна опубликованная CSV-ссылка для {name}")
    with urlopen(url, timeout=12) as response:
        reader = csv.DictReader(io.StringIO(response.read().decode("utf-8-sig")))
        if reader.fieldnames != list(SEED[name][0]):
            raise ValueError(f"Заголовки {name} отличаются от шаблона")
        return name, [{k: (v or "").strip() for k, v in row.items()} for row in reader if any(row.values())]


def refresh():
    global current, status, message, deadline, busy
    try:
        urls = json.loads(CONFIG.read_text("utf-8-sig"))
        with ThreadPoolExecutor(max_workers=6) as pool:
            result = validate(dict(pool.map(fetch_sheet, [(k, urls[k]) for k in SEED])))
        temp = CACHE.with_suffix(".tmp")
        temp.write_text(json.dumps(result, ensure_ascii=False), "utf-8")
        temp.replace(CACHE)
        with lock:
            current, status, message = result, "google", ""
    except Exception as exc:
        logging.warning("Sheets refresh: %s", exc)
        with lock:
            message = str(exc)
    finally:
        with lock:
            busy, deadline = False, time.monotonic() + TTL


app = FastAPI()


def snapshot(force=False):
    global busy
    with lock:
        if CONFIG.exists() and not busy and (force or time.monotonic() >= deadline):
            busy = True
            Thread(target=refresh, daemon=True).start()
        return dict(data=current, source=status, refreshing=busy, error=message)


@app.get("/api/prices")
def prices():
    return snapshot()


@app.post("/api/prices/refresh")
def refresh_prices():
    return snapshot(True)


@app.get("/")
@app.get("/index.html")
def index():
    return FileResponse(ROOT / "index.html", headers={"Cache-Control": "no-cache"})


@app.get("/data/prices.json")
def fallback():
    return FileResponse(ROOT / "data/prices.json")


for folder in ("css", "js", "images"):
    app.mount("/"+folder, StaticFiles(directory=ROOT / folder))
