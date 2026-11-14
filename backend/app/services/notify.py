from sqlalchemy.orm import Session

from app.models import Notification, NotificationCategory


def notify(db: Session, user_id: int, category: NotificationCategory, title: str, body: str) -> None:
    """Pridá notifikáciu do účtu. Neskôr sem môže pribudnúť aj e-mail alebo push."""
    db.add(Notification(user_id=user_id, category=category, title=title, body=body))
