"""Расчёт EVM и Agile-метрик по site/data/metrics.json.

Запуск: python tools/metrics.py
"""
import json
import math
from datetime import date
from pathlib import Path
from statistics import mean, median

DATA = Path(__file__).resolve().parent.parent / "site" / "data" / "metrics.json"


def load():
    return json.loads(DATA.read_text(encoding="utf-8"))


def evm(packages):
    bac = sum(p["bac"] for p in packages)
    pv = sum(p["bac"] * p["planned"] for p in packages)
    ev = sum(p["bac"] * p["actual"] for p in packages)
    ac = sum(p["ac"] for p in packages)
    spi, cpi = ev / pv, ev / ac
    eac = bac / cpi
    return {
        "BAC": bac, "PV": pv, "EV": ev, "AC": ac,
        "SV": ev - pv, "CV": ev - ac, "SPI": spi, "CPI": cpi,
        "EAC": eac, "ETC": eac - ac, "VAC": bac - eac,
        "TCPI": (bac - ev) / (bac - ac),
        # Пессимистичный прогноз: сохраняются и перерасход, и отставание
        "EAC_SPI": ac + (bac - ev) / (cpi * spi),
    }


def percentile(values, q):
    """Линейная интерполяция, как PERCENTILE в Google Sheets."""
    s = sorted(values)
    k = (len(s) - 1) * q
    low, high = math.floor(k), math.ceil(k)
    return s[low] + (s[high] - s[low]) * (k - low)


def agile(data):
    def days(issue, start):
        return (date.fromisoformat(issue["done"]) - date.fromisoformat(issue[start])).days

    done = [i for i in data["issues"] if i.get("done")]
    lead = [days(i, "created") for i in done]
    cycle = [days(i, "start") for i in done]
    velocity = sum(i["sp"] for i in done)
    return {
        "velocity": velocity, "throughput": len(done),
        "lead_avg": mean(lead), "cycle_avg": mean(cycle),
        "cycle_median": median(cycle), "cycle_p85": percentile(cycle, 0.85),
        "reliability": velocity / data["velocity"][-1]["planned"],
        "velocity_avg": mean(s["done"] for s in data["velocity"]),
        "wip": data["status"]["In progress"] + data["status"]["In review"],
    }


if __name__ == "__main__":
    d = load()
    for title, values in (("EVM", evm(d["evm"]["packages"])), ("Agile", agile(d["agile"]))):
        print(title)
        for key, value in values.items():
            print(f"  {key:13} {round(value, 4)}")
