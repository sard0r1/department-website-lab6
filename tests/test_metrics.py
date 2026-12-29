"""Результаты сверяются с примером из раздела 9 методических указаний."""
import pytest

import metrics

DATA = metrics.load()


@pytest.mark.parametrize("name, expected", [
    ("BAC", 100), ("PV", 50), ("EV", 45), ("AC", 48), ("SV", -5), ("CV", -3),
    ("SPI", 0.90), ("CPI", 0.9375), ("EAC", 106.67), ("ETC", 58.67),
    ("VAC", -6.67), ("TCPI", 1.058), ("EAC_SPI", 113.19),
])
def test_evm(name, expected):
    assert metrics.evm(DATA["evm"]["packages"])[name] == pytest.approx(expected, abs=0.005)


@pytest.mark.parametrize("name, expected", [
    ("velocity", 37), ("throughput", 8), ("lead_avg", 4.625), ("cycle_avg", 2.75),
    ("cycle_median", 2.5), ("cycle_p85", 3.95), ("reliability", 0.925),
    ("velocity_avg", 31), ("wip", 6),
])
def test_agile(name, expected):
    assert metrics.agile(DATA["agile"])[name] == pytest.approx(expected)


def test_history_matches_packages():
    totals = metrics.evm(DATA["evm"]["packages"])
    point = next(h for h in DATA["evm"]["history"] if h["day"] == DATA["evm"]["statusDay"])
    assert (point["pv"], point["ev"], point["ac"]) == (totals["PV"], totals["EV"], totals["AC"])


def test_burndown_matches_velocity():
    last = DATA["agile"]["velocity"][-1]
    burndown = DATA["agile"]["burndown"]
    assert burndown[0] == last["planned"]
    assert burndown[0] - burndown[-1] == last["done"]
