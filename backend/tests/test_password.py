"""Heslá: zmena v profile, obnovenie cez e-mail, odhlásenie ostatných zariadení."""

import re
from urllib.parse import unquote

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.routers.auth import reset_limiter

from .conftest import USER


@pytest.fixture
def mailbox(monkeypatch):
    """Zachytí e-maily namiesto odoslania."""
    sent = []
    monkeypatch.setattr("app.routers.auth.send_email", lambda to, subject, text: sent.append((to, subject, text)))
    reset_limiter._failures.clear()
    return sent


def reset_token(mailbox) -> str:
    link = re.search(r"https?://\S+", mailbox[-1][2]).group(0)
    return unquote(link.split("token=", 1)[1])


def test_change_password(client, user, mailbox):
    wrong = client.post("/api/me/password", json={"current_password": "zle", "new_password": "noveheslo1"})
    assert wrong.status_code == 400
    assert wrong.json()["fields"] == {"current_password": "Súčasné heslo nie je správne."}

    weak = client.post("/api/me/password", json={"current_password": USER["password"], "new_password": "kratke"})
    assert weak.status_code == 422 and "new_password" in weak.json()["fields"]

    same = client.post("/api/me/password", json={"current_password": USER["password"], "new_password": USER["password"]})
    assert same.json()["fields"] == {"new_password": "Nové heslo musí byť iné ako súčasné."}

    ok = client.post("/api/me/password", json={"current_password": USER["password"], "new_password": "noveheslo1"})
    assert ok.status_code == 204
    assert client.get("/api/auth/me").status_code == 200  # toto zariadenie ostalo prihlásené
    assert mailbox and mailbox[-1][1].startswith("Heslo bolo zmenené")

    client.post("/api/auth/logout")
    assert client.post("/api/auth/login", json={"email": USER["email"], "password": USER["password"]}).status_code == 401
    assert client.post("/api/auth/login", json={"email": USER["email"], "password": "noveheslo1"}).status_code == 200


def test_password_change_logs_out_other_devices(client, user, mailbox):
    other = TestClient(app)  # druhé zariadenie s vlastnou cookie
    other.post("/api/auth/login", json={"email": USER["email"], "password": USER["password"]})
    assert other.get("/api/auth/me").status_code == 200

    client.post("/api/me/password", json={"current_password": USER["password"], "new_password": "noveheslo1"})
    assert other.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me").status_code == 200


def test_forgot_password_does_not_reveal_accounts(client, user, mailbox):
    known = client.post("/api/auth/password/forgot", json={"email": USER["email"]})
    unknown = client.post("/api/auth/password/forgot", json={"email": "nikto@example.sk"})
    assert known.status_code == unknown.status_code == 200
    assert known.json() == unknown.json()
    assert [m[0] for m in mailbox] == [USER["email"]]  # e-mail len skutočnému účtu
    assert "/pages/nove-heslo.html?token=" in mailbox[0][2]


def test_reset_password_link_works_once(client, user, mailbox):
    client.post("/api/auth/logout")
    client.post("/api/auth/password/forgot", json={"email": USER["email"]})
    token = reset_token(mailbox)

    r = client.post("/api/auth/password/reset", json={"token": token, "password": "noveheslo1"})
    assert r.status_code == 200, r.text
    assert client.get("/api/auth/me").json()["email"] == USER["email"]  # rovno prihlásený

    again = client.post("/api/auth/password/reset", json={"token": token, "password": "inakeheslo2"})
    assert again.status_code == 400 and "neplatný" in again.json()["detail"]


def test_reset_token_is_not_a_login_cookie(client, user, mailbox):
    client.post("/api/auth/password/forgot", json={"email": USER["email"]})
    token = reset_token(mailbox)
    stranger = TestClient(app, cookies={"bajkuj_session": token})
    assert stranger.get("/api/auth/me").status_code == 401
    # ani naopak: prihlasovací token nie je odkaz na obnovenie hesla
    session = client.cookies.get("bajkuj_session")
    assert client.post("/api/auth/password/reset", json={"token": session, "password": "noveheslo1"}).status_code == 400


def test_forgot_password_is_rate_limited(client, mailbox):
    codes = [client.post("/api/auth/password/forgot", json={"email": "a@example.sk"}).status_code for _ in range(6)]
    assert codes == [200] * 5 + [429]
