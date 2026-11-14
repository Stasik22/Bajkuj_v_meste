"""Výpočty s GPS súradnicami pre mapu."""

from math import asin, cos, radians, sin, sqrt

EARTH_RADIUS_M = 6_371_000  # priemerný polomer Zeme v metroch


def distance_m(lat1: float, lng1: float, lat2: float, lng2: float) -> int:
    """Vzdialenosť dvoch bodov v metroch (haversine).

    Počíta vzdušnú čiaru po povrchu Zeme, nie cestu po uliciach. Na vzdialenosti
    v rámci mesta je presnosť na metre, čo na „bajk je 120 m od vás" stačí.
    """
    dlat = radians(lat2 - lat1)
    dlng = radians(lng2 - lng1)
    a = sin(dlat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(dlng / 2) ** 2
    return round(2 * EARTH_RADIUS_M * asin(sqrt(a)))
