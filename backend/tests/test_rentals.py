"""Prenájmy: rezervácia, platba, zámok, ukončenie."""

from datetime import timedelta

from app import clock
from app.models import Payment, Rental, RentalStatus

from .conftest import USER, new_rental


def test_full_rental_flow_with_card(client, user):
    r = new_rental(client)
    assert r.status_code == 201, r.text
    rental = r.json()
    assert rental["status"] == "pending_payment"
    assert rental["bike_number"] == "0330"
    assert rental["price_eur"] == 30.0
    assert rental["code"].startswith("P-")
    assert client.get(f"/api/rentals/{rental['id']}").json()["id"] == rental["id"]

    # bajk je rezervovaný a druhý otvorený prenájom nejde
    assert client.get("/api/bikes/0330").json()["status"] == "rented"
    assert new_rental(client, "mestsky").status_code == 409

    paid = client.post(f"/api/rentals/{rental['id']}/pay", json={"method": "card"}).json()
    assert paid["payment"]["status"] == "paid"
    assert paid["rental"]["status"] == "active"
    assert paid["rental"]["days_left"] == 365
    assert client.post(f"/api/rentals/{rental['id']}/pay").status_code == 409  # dvakrát nie

    assert client.post("/api/rentals/current/unlock", json={"bike_number": "0009"}).status_code == 400
    unlocked = client.post("/api/rentals/current/unlock", json={"bike_number": "0330"})
    assert unlocked.json()["bike_locked"] is False

    incomplete = {"on_stand": True, "not_blocking_sidewalk": True, "shackle_closed": False}
    assert client.post("/api/rentals/current/lock", json=incomplete).status_code == 422
    locked = client.post("/api/rentals/current/lock", json={**incomplete, "shackle_closed": True})
    assert locked.json()["bike_locked"] is True

    titles = [n["title"] for n in client.get("/api/me/notifications").json()]
    assert titles[:3] == ["Bajk je zamknutý", "Bajk je odomknutý", "Platba prijatá"]

    end = client.post("/api/rentals/current/end-request", json={"reason": "Sťahujem sa"})
    assert end.json()["status"] == "end_requested"
    assert client.post("/api/rentals/current/end-request", json={"reason": "x"}).status_code == 409


def test_bank_transfer_waits_for_admin(client, user, db_session):
    rental = new_rental(client).json()
    r = client.post(f"/api/rentals/{rental['id']}/pay", json={"method": "transfer"}).json()
    assert r["payment"]["status"] == "pending"
    assert r["bank"]["variable_symbol"] == rental["variable_symbol"]
    assert r["rental"]["status"] == "pending_payment"
    # opakované kliknutie nevytvorí druhú platbu
    again = client.post(f"/api/rentals/{rental['id']}/pay", json={"method": "transfer"}).json()
    assert again["payment"]["id"] == r["payment"]["id"]

    from app.services.payments import mark_paid
    with db_session() as db:
        mark_paid(db, db.get(Payment, r["payment"]["id"]))
        db.commit()
    assert client.get("/api/rentals/current").json()["status"] == "active"


def test_unpaid_rental_expires_and_frees_bike(client, user, db_session):
    rental = new_rental(client).json()
    with db_session() as db:
        db.get(Rental, rental["id"]).created_at = clock.now() - timedelta(days=8)
        db.commit()
    assert client.get(f"/api/rentals/{rental['id']}").json()["status"] == RentalStatus.EXPIRED
    assert client.get(f"/api/bikes/{rental['bike_number']}").json()["status"] == "available"
    assert new_rental(client).status_code == 201  # môže si rezervovať znova


def test_cancel_releases_bike(client, user):
    rental = new_rental(client, "juniorsky").json()
    assert client.post(f"/api/rentals/{rental['id']}/cancel").json()["status"] == "cancelled"
    assert client.get(f"/api/bikes/{rental['bike_number']}").json()["status"] == "available"


def test_unlock_before_start_date_is_refused(client, user):
    tomorrow = (clock.today() + timedelta(days=1)).isoformat()
    rental = new_rental(client, start=tomorrow).json()
    client.post(f"/api/rentals/{rental['id']}/pay")
    r = client.post("/api/rentals/current/unlock", json={"bike_number": rental["bike_number"]})
    assert r.status_code == 400


def test_other_users_rental_is_invisible(client, user):
    rental = new_rental(client).json()
    client.post("/api/auth/register", json={**USER, "email": "cudzi@example.sk"})
    assert client.get(f"/api/rentals/{rental['id']}").status_code == 404
    assert client.post(f"/api/rentals/{rental['id']}/pay").status_code == 404


def test_rental_requires_login_consent_and_future_date(client, user):
    r = client.post("/api/rentals", json={"bike_type": "mestsky", "start_date": "2000-01-01",
                                          "accept_terms": True, "accept_contract": False})
    assert set(r.json()["fields"]) == {"start_date", "accept_contract"}
    client.post("/api/auth/logout")
    assert client.get("/api/rentals").status_code == 401


def test_timestamps_include_timezone(client, user):
    new_rental(client)
    created = client.get("/api/rentals").json()[0]["created_at"]
    assert created.endswith(("Z", "+00:00")), created
