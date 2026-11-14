"""Platobné karty: ukladanie bez citlivých údajov, predvolená karta, platba uloženou kartou."""

from app import clock
from app.models import PaymentCard

from .conftest import USER, new_rental

NEXT_YEAR = clock.today().year + 1
VISA = {"holder_name": "Jana Nová", "brand": "visa", "last4": "4242", "exp_month": 12, "exp_year": NEXT_YEAR}
MASTERCARD = {**VISA, "brand": "mastercard", "last4": "5454"}


def test_first_card_becomes_default(client, user):
    r = client.post("/api/me/cards", json=VISA)
    assert r.status_code == 201, r.text
    card = r.json()
    assert card["label"] == "Visa •••• 4242"
    assert card["is_default"] is True and card["is_expired"] is False

    second = client.post("/api/me/cards", json=MASTERCARD).json()
    assert second["is_default"] is False

    assert client.post(f"/api/me/cards/{second['id']}/default").json()["is_default"] is True
    cards = client.get("/api/me/cards").json()
    assert [c["last4"] for c in cards] == ["5454", "4242"]  # predvolená je prvá
    assert [c["is_default"] for c in cards] == [True, False]


def test_full_card_number_is_never_accepted(client, user):
    r = client.post("/api/me/cards", json={**VISA, "number": "4242424242424242", "cvc": "123"})
    assert r.status_code == 422
    assert client.get("/api/me/cards").json() == []


def test_invalid_and_expired_cards_are_rejected(client, user):
    expired = client.post("/api/me/cards", json={**VISA, "exp_year": clock.today().year - 1})
    assert expired.status_code == 422
    assert expired.json()["fields"]["exp_year"] == "Karta je po dátume platnosti."

    assert client.post("/api/me/cards", json={**VISA, "last4": "42a2"}).status_code == 422
    assert client.post("/api/me/cards", json={**VISA, "exp_month": 13}).status_code == 422


def test_duplicate_and_too_many_cards(client, user):
    assert client.post("/api/me/cards", json=VISA).status_code == 201
    assert client.post("/api/me/cards", json=VISA).status_code == 409
    for last4 in ("1111", "2222", "3333", "4444"):
        assert client.post("/api/me/cards", json={**VISA, "last4": last4}).status_code == 201
    r = client.post("/api/me/cards", json={**VISA, "last4": "5555"})
    assert r.status_code == 409 and "najviac 5" in r.json()["detail"]


def test_deleting_default_card_picks_another(client, user):
    first = client.post("/api/me/cards", json=VISA).json()
    second = client.post("/api/me/cards", json=MASTERCARD).json()
    assert client.delete(f"/api/me/cards/{first['id']}").status_code == 204
    cards = client.get("/api/me/cards").json()
    assert [(c["id"], c["is_default"]) for c in cards] == [(second["id"], True)]


def test_other_users_cards_are_invisible(client, user):
    card = client.post("/api/me/cards", json=VISA).json()
    client.post("/api/auth/logout")
    client.post("/api/auth/register", json={**USER, "email": "iny@example.sk"})
    assert client.get("/api/me/cards").json() == []
    assert client.delete(f"/api/me/cards/{card['id']}").status_code == 404
    assert client.post(f"/api/me/cards/{card['id']}/default").status_code == 404


def test_pay_with_saved_card(client, user):
    card = client.post("/api/me/cards", json=VISA).json()
    rental = new_rental(client).json()
    r = client.post(f"/api/rentals/{rental['id']}/pay", json={"method": "card", "card_id": card["id"]})
    assert r.status_code == 200, r.text
    assert r.json()["payment"]["card_label"] == "Visa •••• 4242"
    assert r.json()["rental"]["status"] == "active"

    # Popis karty v platbách ostane aj po jej odstránení
    client.delete(f"/api/me/cards/{card['id']}")
    assert client.get("/api/me/payments").json()[0]["card_label"] == "Visa •••• 4242"


def test_pay_with_expired_or_foreign_card_is_refused(client, user, db_session):
    card = client.post("/api/me/cards", json=VISA).json()
    with db_session() as db:  # karta medzičasom expirovala
        db.get(PaymentCard, card["id"]).exp_year = clock.today().year - 1
        db.commit()
    rental = new_rental(client).json()
    r = client.post(f"/api/rentals/{rental['id']}/pay", json={"method": "card", "card_id": card["id"]})
    assert r.status_code == 400
    assert client.post(f"/api/rentals/{rental['id']}/pay", json={"method": "card", "card_id": 999}).status_code == 404
    assert client.get(f"/api/rentals/{rental['id']}").json()["status"] == "pending_payment"
