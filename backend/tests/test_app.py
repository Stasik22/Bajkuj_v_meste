"""Základ aplikácie: zdravie servera a servírovanie webu."""


def test_health(client):
    assert client.get("/api/health").json() == {"status": "ok"}


def test_frontend_is_served_but_backend_files_are_not(client):
    assert client.get("/").status_code == 200
    assert client.get("/index.html").status_code == 200
    page = client.get("/pages/mapa.html")
    assert page.status_code == 200
    assert page.headers["cache-control"] == "no-cache"
    assert client.get("/backend/pyproject.toml").status_code == 404
    assert client.get("/backend/.env.example").status_code == 404
