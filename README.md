# Сайт кафедры: лабораторная работа 6

Учебный проект по дисциплине «Управление проектами». Одно изменение проходит весь путь: Issue → ветка → commits → Pull Request → Review → CI/CD → развёртывание → метрики → управленческое решение.

| Что | Ссылка |
| --- | --- |
| Сайт | https://sard0r1.github.io/department-website-lab6/ |
| Dashboard | https://sard0r1.github.io/department-website-lab6/dashboard.html |
| Запуски CI/CD | https://github.com/sard0r1/department-website-lab6/actions |

**Вариант 1:** раздел новостей с фильтрацией по категории.

## Структура

| Путь | Назначение |
| --- | --- |
| `site/` | сайт и dashboard |
| `site/data/metrics.json` | исходные данные EVM и Agile |
| `tools/metrics.py` | расчёт показателей |
| `tests/` | проверки сайта и расчётов |
| `.github/workflows/ci-cd.yml` | CI/CD |

## Локальная проверка (Windows PowerShell)

    python -m venv .venv
    .venv\Scripts\Activate.ps1
    python -m pip install -r requirements-dev.txt
    pytest -q
    python tools/metrics.py
    python -m http.server 8200 --directory site

## Правила работы

- Прямых изменений в `main` нет: `feature/<issue>-<name>`, `fix/<issue>-<name>`, `docs/<issue>-<name>`.
- Коммиты: `feat(news): ...`, `fix(news): ...`, `test(ci): ...`.
- Для слияния нужны успешная проверка `test`, одобрение другого участника и закрытые обсуждения.

**DoR:** описана ценность, есть критерии приёмки, ответственный и оценка в SP.
**DoD:** критерии выполнены, CI пройден, Review завершён, изменение в `main`, сайт обновлён, Issue закрыт.

## Данные

Показатели на dashboard условные, взяты из примера в методических указаниях (раздел 9).
