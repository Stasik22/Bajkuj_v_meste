"""Odosielanie e-mailov (obnovenie hesla, upozornenia na zmeny v účte).

Bez nastaveného SMTP_HOST sa e-mail neodošle, len sa celý vypíše do logu servera –
pri vývoji tak odkaz na obnovenie hesla nájdete v termináli, kde beží uvicorn.
Na produkcii nastavte SMTP_* v .env (pozri .env.example).
"""

import logging
import smtplib
from email.message import EmailMessage

from app.config import settings

log = logging.getLogger(__name__)


def send_email(to: str, subject: str, text: str) -> None:
    """Pošle obyčajný textový e-mail.

    Chybu pri odosielaní len zaloguje: e-mail sa posiela na pozadí (BackgroundTasks)
    až po odpovedi používateľovi, takže by ju aj tak nemal kto zobraziť.
    """
    message = EmailMessage()
    message["From"] = settings.mail_from
    message["To"] = to
    message["Subject"] = subject
    message.set_content(text)

    if not settings.smtp_host:
        log.info("E-mail sa neposiela (chýba SMTP_HOST). Komu: %s, predmet: %s\n%s", to, subject, text)
        return
    try:
        with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=15) as smtp:
            smtp.starttls()  # šifrované spojenie, heslo k SMTP neide po sieti otvorene
            if settings.smtp_user and settings.smtp_password:
                smtp.login(settings.smtp_user, settings.smtp_password)
            smtp.send_message(message)
    except (smtplib.SMTPException, OSError):
        log.exception("Nepodarilo sa odoslať e-mail na %s (%s)", to, subject)
