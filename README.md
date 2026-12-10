<div align="center">

# Farfello Platform Architecture

### One codebase · isolated product profiles · safety-first AI · guarded releases

A sanitized, runnable architecture showcase inspired by a production multi-product AI platform.

[Portfolio](https://dim-2id.vercel.app) · [Telegram](https://t.me/dim_2id)

</div>

## Почему этот проект важен

Farfello Platform объединяет общие продуктовые и AI-компоненты, не превращая два production-продукта в один связанный релиз. Общий код используется повторно, а данные, credentials, очереди, runtime adapters и rollback остаются изолированными.

Этот репозиторий не является копией приватного монорепозитория. Это отдельная reference implementation без production-истории, коммерческой логики и инфраструктурных данных.

## Что демонстрирует showcase

- отдельные точки сборки для двух приложений Next.js;
- общий пакет почтовых контрактов и правил проверки;
- safety gate для двух AI-классификаторов;
- durable job state machine с lease, retry и terminal failure;
- immutable profile-scoped releases с candidate health и rollback;
- безопасное повторное использование verification evidence только при полном совпадении контекста;
- сохранение черновика при конфликте параллельных правок в рабочем реестре.

## Архитектура

```text
           Shared mail contracts and validation
                   │                    │
                   ▼                    ▼
          Operations app          Support app
          Next.js build           Next.js build
                   │                    │
          runtime and queues      runtime and queues
                   │                    │
          release and rollback    release and rollback
```

### Изоляция профилей

У каждого продукта своё приложение Next.js и свой статический профиль. Профиль задаёт функции и навигацию. Каждое приложение владеет своим доменным кодом, базой данных, очередями и адаптерами. Демо выводит план обеих сборок на условных путях.

### AI safety

При параллельной проверке классификаторов используется асимметричное правило:

- **attention union:** если любой классификатор просит участия оператора, сообщение эскалируется;
- **side-effect intersection:** автоматический ответ разрешается только при согласии обоих классификаторов;
- traces содержат digest и ограниченные enum-поля, но не исходный текст письма.

### Guarded delivery

Релиз привязан к профилю, source hash и ожидаемому production parent. Candidate проверяется до переключения, а post-activation failure автоматически возвращает предыдущий release. Второй продукт при этом не затрагивается.

### Параллельное редактирование реестра

Если две вкладки открыли одну строку, устаревшее сохранение не перезаписывает более свежую правку. Демо показывает текущую строку и сохраняет набранный черновик в результате конфликта. После ручного сравнения пользователь может отправить выбранный текст повторно. Новая правка между сравнением и сохранением снова остановит запись.

В примере одна синтетическая строка и хранилище в памяти: нет живого сервиса, базы, внешних запросов или реальных данных. В рабочем хранилище сравнение версии и запись должны выполняться атомарно.

## Браузерное демо

[Открыть симулятор релиза Farfello](https://lisadm.github.io/Farfello-Platform-Architecture/)

1. Выберите продукт Operations или Support.
2. Выберите результат проверок и запустите релиз.
3. Сравните активные версии обоих продуктов и журнал релиза.

Демо показывает активацию, остановку кандидата и откат после сбоя. Оно использует синтетические версии и тот же контроллер релизов, что и пример для Node.js. Состояние хранится в памяти страницы.

## Запуск

Требуется Node.js 22.18 или новее. Установите зависимости разработки и запустите строгую проверку типов, тесты и демо одной командой.

```bash
npm ci
npm run check
```

В конце демо видно: `registry=conflict revision=2 draft_retained=true`, затем `registry=saved revision=3` после ручного выбора текста.

## Проверяемые инварианты

Тесты фиксируют:

- отсутствие runtime profile switching;
- невозможность навигации к отключённой capability;
- conservative AI routing и запрет опасного auto-reply;
- lease ownership и повторное получение просроченной задачи;
- независимость релизов двух профилей;
- fail-closed поведение при stale parent и unhealthy candidate;
- rollback после неуспешного post-activation health check;
- отказ от verification cache при dirty tree или несовпадении source/output evidence;
- отказ от записи на устаревшей версии, сохранение черновика и повторную проверку после ручного разрешения конфликта.

## Документация решений

- [Separate application builds](docs/decisions/0001-build-time-profiles.md)
- [Safety-first classification](docs/decisions/0002-safety-first-classification.md)
- [Immutable releases](docs/decisions/0003-immutable-releases.md)

Machine-readable contracts находятся в [`architecture/`](architecture/).

## Границы публичной версии

Намеренно исключены:

- реальные названия внутренних продуктов и маршруты;
- customer mail, attachments, prompts и classifier datasets;
- Prisma schemas, credentials и database topology;
- production hostnames, ports, process names и deploy targets;
- приватные package names и исходники production adapters.

## Production case study

В приватной системе работают два приложения Next.js, классификаторы на TypeScript и Python, базы PostgreSQL с Prisma и отдельные проверки готовности к релизу.

Подробности: [портфолио AI-разработчика](https://dim-2id.vercel.app/#work).

## Контакты

- Telegram: [@dim_2id](https://t.me/dim_2id)
- Email: [agnilisadm@gmail.com](mailto:agnilisadm@gmail.com)

## License

[MIT](LICENSE)

