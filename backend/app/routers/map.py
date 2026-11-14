"""Dáta pre mapa.html: stanovištia a bajky so stavom a vzdialenosťou.

Verejné (bez prihlásenia). Ak front pošle svoju polohu (lat, lng), každý záznam
dostane aj distance_m a zoznam je zoradený od najbližšieho.
"""

from fastapi import APIRouter, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.deps import DB
from app.models import Bike, BikeStatus, BikeType, Station
from app.schemas import BikeOut, StationOut
from app.services.geo import distance_m

router = APIRouter(tags=["Mapa"])


def _distance(lat: float | None, lng: float | None, obj: Bike | Station) -> int | None:
    """Vzdialenosť od používateľa v metroch; None, ak polohu neposlal."""
    if lat is None or lng is None:
        return None
    return distance_m(lat, lng, obj.lat, obj.lng)


def _bike_out(bike: Bike, lat: float | None = None, lng: float | None = None) -> BikeOut:
    """Bajk vo formáte pre front (so stanovišťom a vzdialenosťou)."""
    return BikeOut(
        number=bike.number,
        type=bike.type,
        status=bike.status,
        lat=bike.lat,
        lng=bike.lng,
        station_code=bike.station.code if bike.station else None,
        station_name=bike.station.name if bike.station else None,
        distance_m=_distance(lat, lng, bike),
    )


@router.get("/stations", response_model=list[StationOut])
def list_stations(db: DB, lat: float | None = None, lng: float | None = None) -> list[StationOut]:
    """Všetky stanovištia a koľko je na nich voľných bajkov (spolu aj podľa typu)."""
    # selectinload načíta bajky všetkých stanovíšť jedným dotazom, nie jedným na každé stanovište
    stations = db.scalars(select(Station).options(selectinload(Station.bikes)))
    result = []
    for station in stations:
        by_type = {t: 0 for t in BikeType}  # aj typ bez voľných bajkov má v odpovedi 0
        for bike in station.bikes:
            if bike.status == BikeStatus.AVAILABLE:
                by_type[bike.type] += 1
        result.append(
            StationOut(
                code=station.code,
                name=station.name,
                address=station.address,
                lat=station.lat,
                lng=station.lng,
                available=sum(by_type.values()),
                available_by_type=by_type,
                distance_m=_distance(lat, lng, station),
            )
        )
    # Bez polohy je distance_m None → všetky majú 0 a poradie ostane také, ako prišlo z databázy
    return sorted(result, key=lambda s: s.distance_m or 0)


@router.get("/bikes", response_model=list[BikeOut])
def list_bikes(
    db: DB,
    type: list[BikeType] | None = Query(None, description="Filter podľa typu"),
    # „status" je v Pythone názov importovaného modulu, preto parameter volá status_ s aliasom
    status_: list[BikeStatus] | None = Query(None, alias="status", description="Filter podľa stavu"),
    lat: float | None = None,
    lng: float | None = None,
    radius_m: int | None = Query(None, gt=0, description="Len bajky do tejto vzdialenosti (treba lat/lng)"),
) -> list[BikeOut]:
    """Bajky na mape s voliteľnými filtrami, napr. /api/bikes?type=juniorsky&status=available."""
    query = select(Bike).options(selectinload(Bike.station))
    if type:
        query = query.where(Bike.type.in_(type))
    if status_:
        query = query.where(Bike.status.in_(status_))

    bikes = [_bike_out(bike, lat, lng) for bike in db.scalars(query)]
    # Filter podľa vzdialenosti robíme v Pythone – bajkov je málo, databáza by to zbytočne komplikovala
    if radius_m is not None and lat is not None and lng is not None:
        bikes = [b for b in bikes if b.distance_m is not None and b.distance_m <= radius_m]
    return sorted(bikes, key=lambda b: b.distance_m or 0)


@router.get("/bikes/{number}", response_model=BikeOut)
def get_bike(number: str, db: DB) -> BikeOut:
    """Jeden bajk podľa čísla na ráme (odomknutie zobrazí jeho typ a stanovište)."""
    bike = db.scalar(select(Bike).options(selectinload(Bike.station)).where(Bike.number == number))
    if not bike:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Bajk s týmto číslom neexistuje.")
    return _bike_out(bike)
