"""Mapa: stanovištia, bajky a vzdialenosť."""


def test_map_filters_and_distance(client):
    stations = client.get("/api/stations", params={"lat": 48.3775, "lng": 17.5880}).json()
    s1 = next(s for s in stations if s["code"] == "s1")
    assert s1["available"] == 5
    assert s1["available_by_type"] == {"mestsky": 3, "juniorsky": 1, "seniorsky": 1}
    assert s1["distance_m"] == 0

    bikes = client.get("/api/bikes", params={"type": "juniorsky", "status": "available"}).json()
    assert {b["number"] for b in bikes} == {"0271", "0415"}

    near = client.get("/api/bikes", params={"lat": 48.3775, "lng": 17.5880, "radius_m": 100}).json()
    assert near and all(b["distance_m"] <= 100 for b in near)

    bike = client.get("/api/bikes/0009").json()
    assert bike["type"] == "mestsky" and bike["station_name"]
    assert client.get("/api/bikes/9999").status_code == 404
