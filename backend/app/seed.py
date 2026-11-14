"""Naplní databázu ukážkovými dátami (rovnaké bajky ako na mapa.html).

    uv run python -m app.seed
    uv run python -m app.seed --admin admin@bajkuj.sk --password TajneHeslo123

Dá sa spustiť opakovane: čo už v databáze je, sa nepridá druhý raz.
S --admin vytvorí administrátora, alebo existujúcemu účtu dá práva admina a nové heslo.
"""

import argparse

from sqlalchemy import select

from app.db import SessionLocal
from app.migrate import migrate
from app.models import Bike, BikeStatus, BikeType, Station, User
from app.security import hash_password

# Súradnice okolo centra Trnavy; názvy sú zástupné ako vo fronte.
STATIONS = [
    ("s1", "[Názov stanovišťa 1]", 48.3775, 17.5880),
    ("s2", "[Názov stanovišťa 2]", 48.3740, 17.5835),
    ("s3", "[Názov stanovišťa 3]", 48.3810, 17.5925),
]

# číslo, typ, stav, stanovište, lat, lng
BIKES = [
    ("0009", BikeType.MESTSKY, BikeStatus.AVAILABLE, "s1", 48.3776, 17.5882),
    ("0142", BikeType.MESTSKY, BikeStatus.AVAILABLE, "s1", 48.3774, 17.5878),
    ("0201", BikeType.MESTSKY, BikeStatus.AVAILABLE, "s1", 48.3775, 17.5881),
    ("0271", BikeType.JUNIORSKY, BikeStatus.AVAILABLE, "s1", 48.3773, 17.5879),
    ("0330", BikeType.SENIORSKY, BikeStatus.AVAILABLE, "s1", 48.3777, 17.5880),
    ("0318", BikeType.SENIORSKY, BikeStatus.RENTED, None, 48.3760, 17.5900),
    ("0056", BikeType.MESTSKY, BikeStatus.UNAVAILABLE, None, 48.3795, 17.5850),
    ("0410", BikeType.MESTSKY, BikeStatus.AVAILABLE, "s2", 48.3741, 17.5836),
    ("0415", BikeType.JUNIORSKY, BikeStatus.AVAILABLE, "s2", 48.3739, 17.5834),
]


def seed(admin_email: str | None = None, admin_password: str | None = None) -> None:
    with SessionLocal() as db:
        # Stanovištia – pridáme len tie, ktoré ešte nie sú (podľa kódu)
        stations = {s.code: s for s in db.scalars(select(Station))}
        for code, name, lat, lng in STATIONS:
            if code not in stations:
                stations[code] = Station(code=code, name=name, lat=lat, lng=lng)
                db.add(stations[code])

        # Bajky – pridáme len tie, ktoré ešte nie sú (podľa čísla)
        existing = set(db.scalars(select(Bike.number)))
        for number, type_, status, station, lat, lng in BIKES:
            if number not in existing:
                db.add(Bike(number=number, type=type_, status=status, lat=lat, lng=lng,
                            station=stations.get(station) if station else None))

        if admin_email and admin_password:
            user = db.scalar(select(User).where(User.email == admin_email.lower()))
            if user:
                user.is_admin = True
                user.password_hash = hash_password(admin_password)
            else:
                db.add(User(email=admin_email.lower(), password_hash=hash_password(admin_password),
                            first_name="Admin", last_name="Bajkuj", phone="", is_admin=True))
            print(f"Admin: {admin_email}")

        db.commit()
    print("Hotovo – ukážkové dáta sú v databáze.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--admin", help="e-mail administrátora")
    parser.add_argument("--password", help="heslo administrátora")
    args = parser.parse_args()
    migrate()  # tabuľky musia existovať skôr, než do nich niečo vložíme
    seed(args.admin, args.password)
