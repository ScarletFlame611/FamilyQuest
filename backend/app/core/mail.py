from email.message import EmailMessage
from pathlib import Path

from app.core.clock import now_utc
from app.core.config import get_settings
from app.core.ids import new_id


def deliver(to: str, subject: str, body: str) -> Path:
    # Письмо сохраняется файлом .eml, его открывает любой почтовый клиент. Настоящая
    # отправка заменит только эту функцию, очередь и содержимое писем останутся прежними
    message = EmailMessage()
    message["From"] = "FamilyQuest <no-reply@familyquest.local>"
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)
    folder = Path(get_settings().mail_dir)
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / f"{now_utc():%Y%m%d-%H%M%S}-{new_id()}.eml"
    path.write_bytes(message.as_bytes())
    return path
