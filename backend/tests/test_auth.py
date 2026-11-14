"""Účty: registrácia, prihlásenie, ochrana proti CSRF a slovenské chyby."""

from .conftest import USER


def test_api_responses_are_not_cached_and_have_security_headers(client, user):
    r = client.get("/api/auth/me")
    assert r.headers["cache-control"] == "no-store"
    assert r.headers["x-content-type-options"] == "nosniff"
    assert r.headers["x-frame-options"] == "DENY"


def test_cross_site_post_is_rejected(client, user):
    r = client.post("/api/auth/logout", headers={"Origin": "https://zly-web.example"})
    assert r.status_code == 403
    same = client.post("/api/auth/logout", headers={"Origin": "http://testserver"})
    assert same.status_code == 204


def test_register_login_logout(client, user):
    assert client.get("/api/auth/me").json()["email"] == "jana@example.sk"
    client.post("/api/auth/logout")
    assert client.get("/api/auth/me").status_code == 401

    bad = client.post("/api/auth/login", json={"email": "jana@example.sk", "password": "zle12345"})
    assert bad.status_code == 401
    assert bad.json()["detail"] == "Nesprávny e-mail alebo heslo."

    ok = client.post("/api/auth/login", json={"email": "JANA@example.sk", "password": "heslo1234"})
    assert ok.status_code == 200
    assert client.get("/api/auth/me").status_code == 200


def test_remember_me_sets_persistent_cookie(client, user):
    client.post("/api/auth/logout")
    r = client.post("/api/auth/login", json={"email": USER["email"], "password": USER["password"], "remember": True})
    assert "Max-Age" in r.headers["set-cookie"]
    assert "HttpOnly" in r.headers["set-cookie"]
    r = client.post("/api/auth/login", json={"email": USER["email"], "password": USER["password"]})
    assert "Max-Age" not in r.headers["set-cookie"]


def test_login_is_blocked_after_too_many_failures(client, user):
    for _ in range(5):
        client.post("/api/auth/login", json={"email": USER["email"], "password": "zle12345"})
    r = client.post("/api/auth/login", json={"email": USER["email"], "password": USER["password"]})
    assert r.status_code == 429


def test_validation_errors_are_per_field_in_slovak(client):
    r = client.post("/api/auth/register", json={**USER, "email": "zly", "phone": "12", "password": "kratke",
                                                "accept_gdpr": False, "first_name": ""})
    assert r.status_code == 422
    body = r.json()
    assert body["detail"] == "Skontrolujte zvýraznené polia."
    assert body["fields"]["phone"] == "Zadajte telefónne číslo v tvare +421 900 000 000."
    assert body["fields"]["password"] == "Heslo musí mať aspoň 8 znakov vrátane čísla."
    assert body["fields"]["accept_gdpr"] == "Na pokračovanie je potrebný váš súhlas."
    assert body["fields"]["first_name"] == "Toto pole je povinné."
    assert body["fields"]["email"] == "Zadajte e-mail v tvare meno@domena.sk."


def test_register_duplicate(client, user):
    r = client.post("/api/auth/register", json={**USER, "email": "JANA@example.sk"})
    assert r.status_code == 409
