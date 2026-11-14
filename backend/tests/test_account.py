"""Môj účet: profil a prehľad."""

from .conftest import USER, new_rental


def test_update_profile(client, user):
    r = client.patch("/api/me", json={"street": "Hlavná 1", "postal_code": "917 01", "birth_date": "1990-05-12"})
    assert r.status_code == 200
    assert r.json()["street"] == "Hlavná 1"
    assert client.patch("/api/me", json={"postal_code": "12"}).status_code == 422

    client.post("/api/auth/register", json={**USER, "email": "iny@example.sk"})  # prihlási iného
    assert client.patch("/api/me", json={"email": "jana@example.sk"}).status_code == 409


def test_overview_for_account_pages(client, user):
    data = client.get("/api/me/overview").json()
    assert data["user"]["first_name"] == "Jana"
    assert data["rental"] is None
    assert data["unread_notifications"] == 0

    new_rental(client)
    data = client.get("/api/me/overview").json()
    assert data["rental"]["status"] == "pending_payment"
    assert data["unpaid_rentals"] == 1
    assert data["unread_notifications"] == 1
