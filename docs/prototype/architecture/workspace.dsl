workspace "FamilyQuest" "Архитектура прототипа FamilyQuest: домашние дела семьи, баллы, награды и общая цель" {
    !impliedRelationships false

    model {
        adult = person "Взрослый член семьи" "Создаёт дела, награды и общую цель, отмечает свои дела, подтверждает дела детей и выдаёт награды."
        child = person "Ребёнок" "Ребёнок 6–13 лет. В детском режиме на телефоне взрослого отмечает свои дела, копит звёздочки и покупает награды."

        familyquest = softwareSystem "FamilyQuest" "Веб-сервис семьи: дела с ценой в баллах, подтверждение взрослым, личные награды и общая цель." {
            web = container "Веб-приложение" "Работает в браузере телефона или ноутбука. Интерфейс взрослого и детский режим с крупными картинками дел. В детском режиме хранит только детский токен." "React, TypeScript" "Браузер"
            nginx = container "Веб-сервер" "Отдаёт собранное веб-приложение и передаёт запросы /api в API. Принимает только HTTPS." "Nginx" "Сервер"
            api = container "API" "Проверяет права в каждом запросе, ведёт дела и их статусы, журнал баллов, награды, цели и детские сессии. Баллы меняет только модуль журнала, одной транзакцией с блокировкой счёта." "Python 3.12, FastAPI, Uvicorn, 2 процесса" "Сервер"
            worker = container "Фоновый обработчик" "Захватывает задания из очереди в базе с арендой и выполняет их вне запроса пользователя. Сейчас собирает архив всех данных семьи." "Python 3.12, python -m app.worker run" "Сервер"
            db = container "База данных" "Семьи и участники, дела, журнал баллов и кэш балансов, награды и покупки, цели, детские сессии, ключи идемпотентности, очередь заданий и готовые архивы выгрузки." "PostgreSQL 16" "Хранилище"
        }

        adult -> familyquest "Ведёт дела семьи, подтверждает дела детей, выдаёт награды"
        child -> familyquest "Отмечает свои дела, смотрит звёздочки, покупает награды"

        adult -> web "Создаёт дела, подтверждает, выдаёт награды, включает детский режим" "HTTPS"
        child -> web "Отмечает дела и покупает награды в детском режиме" "HTTPS"
        web -> nginx "Загружает приложение и отправляет запросы к /api" "HTTPS, JSON, токен JWT"
        nginx -> api "Передаёт запросы /api" "HTTP внутри сети Docker"
        api -> db "Читает и записывает данные, операции с баллами в одной транзакции с блокировкой счёта" "Протокол PostgreSQL, SQLAlchemy asyncpg"
        worker -> db "Захватывает задания очереди, записывает результат вместе с завершением задания" "Протокол PostgreSQL, SQLAlchemy asyncpg"
    }

    views {
        systemContext familyquest "1-context" {
            title "C4 Context: FamilyQuest, сборка прототипа"
            description "Кто пользуется FamilyQuest. Внешних систем у сборки прототипа нет: почта для восстановления пароля появится в MVP."
            include *
            autoLayout lr 235 165
        }

        container familyquest "2-container" {
            title "C4 Container: FamilyQuest, сборка прототипа"
            description "Контейнеры из docker-compose.prod.yml: веб-сервер с веб-приложением, API, фоновый обработчик и база данных."
            include *
            autoLayout lr 235 165
        }

        terminology {
            person "Человек"
            softwareSystem "Программная система"
            container "Контейнер"
        }

        styles {
            element "Element" {
                width 400
                height 260
                fontSize 28
            }

            element "Person" {
                shape Person
                height 300
                background #4b2bb3
                color #FFFFFF
            }

            element "Software System" {
                shape RoundedBox
                background #6e4be3
                color #FFFFFF
            }

            element "Container" {
                background #6e4be3
                color #FFFFFF
            }

            element "Браузер" {
                shape WebBrowser
            }

            element "Хранилище" {
                shape Cylinder
            }

            relationship "Relationship" {
                fontSize 26
                color #444444
                style dashed
            }
        }
    }
}
