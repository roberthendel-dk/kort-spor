# KORTSPOR

Webapp til geografiske fortællinger for journalister. Den færdige grafik virker uden JavaScript.

- Appen: `index.html`. Åbnes direkte i en browser og virker uden internet
- [Dokumentation](dokumentation.md): brug, CMS-prøve, kortdata, test og begrænsninger
- [Kravspecifikation](kravspecifikation.md)
- `eksempler`: demoprojekt og færdige koder

**Status:** Version 0.4.1, etape 4 af 6. PNG, PDF, samlet ZIP, udvidet HTML med JavaScript og flere projekter er ikke bygget endnu.

Kortdata: © OpenStreetMap-bidragydere (ODbL 1.0). Byer uden for de fem kommuner: GeoNames (CC BY 4.0).

## Hosting
Læg `index.html` i en mappe på webserveren. På GitHub: Settings, Pages, Deploy from a branch, `main`, `/ (root)`.

## Byg og test
Redigér i `src`, ikke i `index.html`.
```
python3 tools/byg.py
pip install playwright pillow && python3 tests/test.py
```
