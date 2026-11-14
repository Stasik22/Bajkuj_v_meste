import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import clock
from app import seed as seed_module
from app.config import settings
from app.db import Base, get_db
from app.main import app
from app.ratelimit import login_limiter

USER = {
    "first_name": "Jana", "last_name": "Nová", "email": "jana@example.sk",
    "phone": "+421 900 123 456", "password": "heslo1234",
    "accept_terms": True, "accept_gdpr": True,
}


@pytest.fixture
def db_session(monkeypatch):
    """Každý test má vlastnú databázu v pamäti s ukážkovými dátami."""
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Session = sessionmaker(engine, expire_on_commit=False)
    Base.metadata.create_all(engine)
    monkeypatch.setattr(seed_module, "SessionLocal", Session)
    seed_module.seed()
    return Session


@pytest.fixture
def client(db_session, monkeypatch):
    monkeypatch.setattr(settings, "auto_migrate", False)
    login_limiter._failures.clear()

    def override():
        with db_session() as session:
            yield session

    app.dependency_overrides[get_db] = override
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def user(client):
    r = client.post("/api/auth/register", json=USER)
    assert r.status_code == 201, r.text
    return r.json()


TODAY = clock.today().isoformat()


def new_rental(client, bike_type="seniorsky", start=TODAY):
    return client.post("/api/rentals", json={
        "bike_type": bike_type, "start_date": start, "accept_terms": True, "accept_contract": True,
    })
