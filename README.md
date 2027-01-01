# KORTSPOR

Geografiske fortællinger til artikler, uden JavaScript i den færdige grafik.

**Status:** Etape 1, CMS-prøve. Selve værktøjet er ikke bygget endnu.

- CMS-prøven: `index.html`
- Koderne som tekstfiler: mappen `proeve`
- [Teknisk vurdering](dokumentation.md)
- [Kravspecifikation](kravspecifikation.md)

Kortdata: © OpenStreetMap-bidragydere (ODbL 1.0).

## Byg og test
Kortdata læses fra repoet `maptool` (Kort-værksted).
```
pip install shapely pyproj playwright
python3 tools/byg_proeve.py sti/til/maptool .
python3 tests/test_proeve.py proeve sti/til/skaermbilleder
```
