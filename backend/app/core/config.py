from functools import lru_cache

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    test_database_url: str | None = None
    # Без короткого таймаута проверка здоровья при упавшей базе висит до минуты
    db_connect_timeout_seconds: float = 3.0
    # Пул соединений одного процесса API: постоянные плюс временные сверх них
    db_pool_size: int = 5
    db_max_overflow: int = 10
    # Загрузка пула нужна нагрузочному тесту; на стенде для людей она не открывается
    pool_metrics_enabled: bool = False

    jwt_secret: SecretStr
    access_token_ttl_minutes: int = 15
    refresh_token_ttl_days: int = 30
    password_reset_ttl_minutes: int = 60

    # Адрес веб-приложения для ссылок в письмах
    app_url: str = "http://localhost:5173"
    # Письма пока не уходят наружу, а сохраняются файлами .eml в этот каталог
    mail_dir: str = "mail"

    cors_origins: list[str] = []

    demo_mama_password: SecretStr | None = None
    demo_papa_password: SecretStr | None = None
    load_password: SecretStr | None = None
    # Куда сид сохраняет журналы детских сессий перед пересозданием демо-семьи
    exports_dir: str = "exports"

    # Сколько воркер владеет заданием: если он упал, через это время задание заберёт другой
    job_lease_seconds: int = 60
    # Как часто свободный воркер заглядывает в очередь
    worker_poll_seconds: float = 1.0


@lru_cache
def get_settings() -> Settings:
    return Settings()
