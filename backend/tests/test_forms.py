"""Verejné formuláre bez prihlásenia."""

import re


def test_public_forms(client):
    interest = {
        "renter_kind": "obyvatel", "first_name": "Peter", "last_name": "Malý", "email": "peter@example.sk",
        "phone": "+421 905 111 222", "birth_date": "1990-05-01", "residence": "trvaly",
        "street": "Hlavná 5", "postal_code": "917 01", "bike_type": "mestsky",
        "accept_terms": True, "accept_gdpr": True,
    }
    r = client.post("/api/interest", json=interest)
    assert r.status_code == 201
    assert re.fullmatch(r"Z-\d{4}-0001", r.json()["code"]), r.json()
    assert r.json()["created_at"].endswith(("Z", "+00:00"))
    assert client.post("/api/interest", json={**interest, "accept_gdpr": False}).status_code == 422

    assert client.post("/api/notify-me", json={"email": "a@b.sk"}).status_code == 201
    assert client.post("/api/notify-me", json={"email": "A@b.sk"}).status_code == 201

    assert client.post("/api/contact", json={"email": "eva@example.sk", "message": "Dobrý deň", "consent": True}).status_code == 201
    assert client.post("/api/contact", json={"email": "eva@example.sk", "message": "x" * 1001, "consent": True}).status_code == 422
