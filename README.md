# AI Requirements Copilot

**AI-assisted business analysis | Requirements engineering | Human-in-the-loop QA**

Небольшой учебный MVP помощника бизнес-аналитика: преобразование запроса заказчика в структурированные требования и тест-кейсы с помощью Claude / другого LLM, затем автоматическая и ручная проверка результата.

## Бизнес-кейс: рабочее место закупщика

Вымышленный клиент хочет согласовывать заявки на закупку. Для суммы **свыше 100 000 ₸** необходимо дополнительное согласование руководителя. Уже согласованные заявки нельзя согласовывать повторно.

**Цель:** ускорить подготовку требований и не пропустить ошибку AI перед передачей задачи в разработку.

## Как запустить

1. Скачайте репозиторий (Code → Download ZIP) и распакуйте.
2. Откройте `index.html` в браузере. Установка и ключи API не нужны.
3. Введите запрос, сформируйте промпт и при желании отправьте его в Claude / ChatGPT. Вставьте полученный JSON обратно.
4. Для демонстрации без LLM нажмите «Пример с ошибками», затем «Исправленный пример».
5. Проверьте результат по ручному чек-листу; после исправления структурных ошибок и отметки всех пунктов можно выгрузить Markdown-отчёт.

## Workflow

```mermaid
flowchart LR
    A[Запрос клиента] --> B[Промпт с JSON-схемой]
    B --> C[Claude / LLM вручную]
    C --> D[Структурная проверка]
    D --> E[Ручная проверка аналитиком]
    E -->|Не согласовано| B
    E -->|Согласовано| F[Отчёт для разработки]
```

## Что проверяется

Автоматически: корректность JSON и обязательных полей, уникальность ID, связи тестов с требованиями, покрытие тестами. Предположения помечаются предупреждениями.

Ручная проверка: смысл требований, отсутствие придуманных функций, граничные значения и согласование неопределённостей.

В демонстрационном ошибочном ответе заложены ловушки:

| Ошибка | Как обнаружить |
|---|---|
| AI изменил «свыше 100 000» на «от 100 000» | Сопоставить с запросом и тестом на границе 100 000 |
| AI придумал автоматическое списание денег | Проверить происхождение требования R4 |
| Нет теста повторного согласования R3 | Автоматическая проверка покрытия |
| Тест T5 ссылается на несуществующее R99 | Автоматическая проверка ссылок |
| Нет теста для выдуманного R4 | Автоматическая проверка покрытия |

## Технологии и файлы

- `index.html` — интерфейс и экспорт отчёта (HTML/CSS/JavaScript).
- `logic.js` — промпт, демонстрационные данные, валидатор.
- `test.js` — девять автоматических тестов без внешних библиотек.

Запуск тестов (Node.js 18+):

```bash
node test.js
```

## Ограничения и развитие

Это портфолио-проект, созданный с использованием AI-assisted development. Примеры ответа модели подготовлены для демонстрации, а не получены через API. Проект не интегрирован с реальной базой 1С и не меняет клиентские данные. Автоматический валидатор проверяет структуру, но не способен гарантировать правильность бизнес-логики. Следующий этап — интеграция с тестовым контуром 1С, авторизация и подключение LLM API через защищённый сервер.

All sample data is fictional. No confidential client data or API keys are stored.

## Reviewer guide / Разбор исходного кода

**English summary.** A self-contained requirements-engineering MVP that prepares a traceable JSON prompt, checks the returned structure, tests and links, and gates Markdown export on four manual analyst checks. The actual LLM call is manual.

| File | Review order and responsibility |
|---|---|
| `logic.js` | Start here: JSON contract, client request and good/bad fixtures, prompt builder, parser and validation rules. Every significant block is commented. |
| `index.html` | UI state, status rendering, input invalidation, clipboard operations, manual review and local export. |
| `test.js` | Nine regression scenarios with expected outcomes; run `node test.js`. |

**JSON data contract**

| Entity | Fields | Purpose |
|---|---|---|
| requirement | id, text, source | Unique ID; source is client or assumption. |
| test | id, requirement_id, scenario, expected | Unique test ID and traceable reference to a requirement. |
| questions | Array of strings | Open business questions needing clarification. |

Comments explain why each validation exists and where the analyst must use judgement. A structurally valid answer can still contain an invented requirement or wrong threshold: human review is essential. The sample model responses are manually authored fixtures; there are no API calls, confidential data or measured business savings.
