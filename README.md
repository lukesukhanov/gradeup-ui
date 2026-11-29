# gradeup-ui

SPA GradeUp на Angular 22: дерево тем, чтение и редактирование топиков, карточки.
Приложение работает на dev-сервере `34200`, наружу отдаётся через nginx по адресу
`https://dev.gradeup1.ru`.

## Стек

- Angular 22, standalone-компоненты, signals, zoneless
- `@ngrx/signals` для состояния
- SCSS, дизайн-токены в `src/styles`
- TypeScript 6, strict, `strictTemplates`
- Prettier

## Быстрый старт

```bash
npm ci
npm start
```

Открывать нужно `https://dev.gradeup1.ru`, а не `http://localhost:34200`:

- `SITE` вычисляется из `window.location.origin`;
- cookie сессии `Secure` и `SameSite=Strict`;
- CORS не настроен, UI и API должны быть на одном origin.

В `/etc/hosts` нужен `127.0.0.1 dev.gradeup1.ru`. Полный вход требует запущенного
`../gradeup-devops/dev` (nginx, auth, web-bff, Keycloak) и приложений на хосте.

## Команды

| Команда | Назначение |
|---|---|
| `npm start` | Dev-сервер на `:34200`. |
| `npm run build` | Production-сборка и полная проверка типов, включая шаблоны. |
| `npm run watch` | Development-сборка с watch. |
| `npx prettier --check src` | Проверка форматирования. |
| `npx prettier --write src` | Форматирование. |

Тестовых файлов (`*.spec.ts`) в проекте нет, `npm test` не используется. ESLint и CI тоже нет.

## Маршруты

| Путь | Компонент |
|---|---|
| `/login` | Вход через OIDC. |
| `/unavailable` | Сервис временно недоступен. |
| `/knowledge-base` | База знаний и дерево тем. |
| `/knowledge-base/topics/:topicId` | Чтение и редактирование топика. |
| `/repetition` | Выбор тем и повторение случайных карточек. |

Маршруты ленивые: страницы грузятся через `loadComponent`, вложенные ветки — через
`loadChildren`. Параметры маршрута привязываются к `input()` через `withComponentInputBinding()`.

## Архитектура

```text
src/shared/clients   -> HTTP-клиенты и контрактные DTO
src/shared/services  -> маппинг ответов в доменные модели
src/shared/stores    -> состояние на @ngrx/signals
src/components       -> страницы и компоненты
```

- Компоненты не инжектят `HttpClient` и клиенты напрямую.
- Импорты между слоями — только через `@shared/*`, `@pages/*`, `@app/*`.
- `@Service()` из `@angular/core` используется для клиентов, сервисов и менеджеров.
- `TOPIC_TREE_STORE` — root; `TOPIC_STORE`, `TOPIC_EDITOR_STORE`, `TOPIC_READER_STORE` —
  scoped в `TopicComponent`.

## Аутентификация

- `shared/managers/auth-manager.ts` — единственный владелец состояния сессии: `status`,
  login/logout, `BroadcastChannel('gradeup-session')` для выхода во всех вкладках.
- Токенов в браузере нет: сессия — HttpOnly-cookie на том же origin.
- `authGuard` при отсутствии сессии ведёт на `/login`, при сетевой ошибке — на `/unavailable`.
- `guestGuard` не пускает авторизованного пользователя на `/login`.
- `authInterceptor` при `401` на `/api/**` (кроме `/api/v1/oidc/**`) вызывает
  `/api/v1/oidc/session`, auth обновляет токены, запрос повторяется один раз.
- `returnUrl` всегда нормализуется через `getSitePathFromUrl()`, чтобы не увести пользователя
  на чужой origin.

## Топики и карточки

- `TopicClient` — HTTP, `TopicService` — маппинг, `TopicTreeBuilder` — дерево,
  `parseTopicContent()` — блоки и карточки.
- Однострочная карточка: `вопрос :: ответ`; многострочная: вопрос, строка `?`, ответ.
- Маркеры блоков `<!--b:xxxxxxxx-->` генерирует только UI:
  `removeTopicCardBlockIds()` очищает черновик, `ensureTopicCardBlockIds()` возвращает маркеры
  перед сохранением и сохраняет ID по diff блоков.
- В редакторе — обычный `textarea` с видимым Markdown без маркеров; в режиме чтения и в
  повторении Markdown рендерится через `TopicMarkdownPipe` (`marked`, GFM с переносами строк).
- В режиме чтения справа строится содержание по заголовкам `h1`–`h6` текстовых блоков; клик
  прокручивает содержимое к выбранному заголовку. Заголовки внутри карточек в содержание не
  попадают. На узких экранах правая колонка скрыта, а над текстом показывается сворачиваемый
  блок «Содержание».
- PATCH/DELETE топика требуют `version`; при `409` показывается предложение загрузить
  актуальную версию.

## Стили

- Точка входа — `src/styles/styles.scss`, barrel — `params.scss`.
- Цвета — `colors.scss`, типографика — `typography.scss`, радиусы/тени — `layout.scss`,
  отступы — `metrics.scss`, состояния — `states.scss`.
- Общие миксины — `src/styles/mixins`, стили чтения топика — `src/styles/components`
  (`topic-content.scss`, `topic-markdown.scss`).
- Бюджет стилей компонента: `4 kB` warning / `8 kB` error; превышение error ломает
  production-сборку.

## Связанные репозитории

- [`auth`](../auth/README.md)
- [`web-bff`](../web-bff/README.md)
- [`gradeup-learning`](../gradeup-learning/README.md)
- [`gradeup-devops`](../gradeup-devops/README.md)
