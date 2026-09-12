"""
Fetch bird occurrence records from the GBIF API.

Week 1 goal: confirm this works end to end for ONE species before
expanding to the full species/region list. Don't add more scope yet.
"""

import requests


def get_taxon_key(species_name: str) -> int:
    """Resolve a scientific species name to GBIF's internal taxonKey."""
    resp = requests.get(
        "https://api.gbif.org/v1/species/match",
        params={"name": species_name},
    )
    resp.raise_for_status()
    return resp.json()["usageKey"]


def fetch_occurrences(taxon_key: int, country: str = "US",
                       year_range: str = "2015,2024", limit: int = 20):
    """Pull a page of occurrence records for a species."""
    resp = requests.get(
        "https://api.gbif.org/v1/occurrence/search",
        params={
            "taxonKey": taxon_key,
            "country": country,
            "year": year_range,
            "hasCoordinate": "true",
            "limit": limit,
        },
    )
    resp.raise_for_status()
    return resp.json()


if __name__ == "__main__":
    # Baltimore Oriole — swap for whatever species the team settles on
    taxon_key = get_taxon_key("Icterus galbula")
    print(f"taxonKey: {taxon_key}")

    data = fetch_occurrences(taxon_key)
    print(f"Total matching records: {data['count']}")
    for r in data["results"][:5]:
        print(r["decimalLatitude"], r["decimalLongitude"], r["eventDate"])

    # NOTE: if a real pull ever takes more than ~15 minutes of querying,
    # switch to GBIF's async download API instead — it needs a free
    # GBIF account (register at gbif.org). Fine to keep using this
    # search endpoint for now.
