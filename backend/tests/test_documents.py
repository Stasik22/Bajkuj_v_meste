"""Dokumenty: zmluva po zaplatení, protokol po prevzatí bajku, len vlastné dokumenty."""

from .conftest import USER, new_rental


def paid_rental(client):
    rental = new_rental(client).json()
    client.post(f"/api/rentals/{rental['id']}/pay", json={"method": "card"})
    return client.get(f"/api/rentals/{rental['id']}").json()


def kinds(client):
    return [d["kind"] for d in client.get("/api/me/documents").json()]


def test_documents_appear_with_rental_progress(client, user):
    assert kinds(client) == ["terms"]

    rental = new_rental(client).json()
    assert kinds(client) == ["terms"]  # nezaplatený prenájom ešte nemá zmluvu

    client.post(f"/api/rentals/{rental['id']}/pay", json={"method": "card"})
    docs = client.get("/api/me/documents").json()
    assert [d["kind"] for d in docs] == ["terms", "contract"]
    contract = docs[1]
    assert contract["title"] == f"Nájomná zmluva č. {rental['code']}"
    assert contract["status"] == "Podpísaná"

    bike = client.get("/api/rentals/current").json()["bike_number"]
    client.post("/api/rentals/current/unlock", json={"bike_number": bike})
    assert kinds(client) == ["terms", "contract", "handover"]


def test_contract_contains_rental_data_and_downloads(client, user):
    rental = paid_rental(client)
    page = client.get(f"/api/me/documents/zmluva-{rental['id']}")
    assert page.status_code == 200
    assert page.headers["content-type"].startswith("text/html")
    assert rental["code"] in page.text and "Jana Nová" in page.text and rental["bike_number"] in page.text
    assert "30,00 €" in page.text

    download = client.get(f"/api/me/documents/zmluva-{rental['id']}", params={"download": True})
    assert download.headers["content-disposition"] == f'attachment; filename="zmluva-{rental["code"]}.html"'


def test_handover_is_set_on_first_unlock_only(client, user):
    rental = paid_rental(client)
    assert client.get(f"/api/me/documents/protokol-{rental['id']}").status_code == 404  # ešte neprevzatý

    client.post("/api/rentals/current/unlock", json={"bike_number": rental["bike_number"]})
    first = client.get("/api/rentals/current").json()["handed_over_at"]
    assert first is not None
    client.post("/api/rentals/current/lock", json={"on_stand": True, "not_blocking_sidewalk": True, "shackle_closed": True})
    client.post("/api/rentals/current/unlock", json={"bike_number": rental["bike_number"]})
    assert client.get("/api/rentals/current").json()["handed_over_at"] == first

    page = client.get(f"/api/me/documents/protokol-{rental['id']}")
    assert page.status_code == 200 and rental["bike_number"] in page.text


def test_other_users_documents_and_bad_ids_are_404(client, user):
    rental = paid_rental(client)
    for bad in ("zmluva-999", "zmluva-abc", "nieco-1", "zmluva"):
        assert client.get(f"/api/me/documents/{bad}").status_code == 404

    client.post("/api/auth/logout")
    client.post("/api/auth/register", json={**USER, "email": "iny@example.sk"})
    assert client.get(f"/api/me/documents/zmluva-{rental['id']}").status_code == 404
    assert kinds(client) == ["terms"]


def test_user_data_is_escaped_in_documents(client):
    client.post("/api/auth/register", json={**USER, "first_name": "<script>alert(1)</script>"})
    rental = paid_rental(client)
    page = client.get(f"/api/me/documents/zmluva-{rental['id']}").text
    assert "<script>" not in page and "&lt;script&gt;" in page
