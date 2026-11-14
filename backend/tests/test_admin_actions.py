"""Akcie administrátora: ukončenie prenájmu a vrátenie platby."""

from app.models import Bike, Payment, PaymentStatus, Rental, RentalStatus
from app.services.payments import mark_refunded
from app.services.rental_admin import end_rental

from .conftest import new_rental


def test_end_rental_frees_and_locks_bike(client, user, db_session):
    rental = new_rental(client).json()
    client.post(f"/api/rentals/{rental['id']}/pay", json={"method": "card"})
    client.post("/api/rentals/current/unlock", json={"bike_number": rental["bike_number"]})

    with db_session() as db:
        r = db.get(Rental, rental["id"])
        assert end_rental(db, r) is True
        db.commit()
        bike = db.get(Bike, r.bike_id)
        assert r.status == RentalStatus.ENDED
        assert bike.status == "available" and bike.is_locked is True

        assert end_rental(db, r) is False  # druhýkrát sa nič nestane

    titles = [n["title"] for n in client.get("/api/me/notifications").json()]
    assert "Prenájom je ukončený" in titles
    # bajk je znova voľný pre ďalších
    assert client.get(f"/api/bikes/{rental['bike_number']}").json()["status"] == "available"


def test_unpaid_rental_cannot_be_ended(client, user, db_session):
    rental = new_rental(client).json()
    with db_session() as db:
        assert end_rental(db, db.get(Rental, rental["id"])) is False


def test_refund_only_paid_payment(client, user, db_session):
    rental = new_rental(client).json()
    paid = client.post(f"/api/rentals/{rental['id']}/pay", json={"method": "card"}).json()["payment"]
    with db_session() as db:
        payment = db.get(Payment, paid["id"])
        assert mark_refunded(db, payment) is True
        db.commit()
        assert payment.status == PaymentStatus.REFUNDED
        assert mark_refunded(db, payment) is False
    assert client.get("/api/me/payments").json()[0]["status"] == "refunded"
