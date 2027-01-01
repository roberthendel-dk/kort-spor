# Dokumentation til KORTSPOR

## Sådan bruges den
1. Vælg "Tilføj stop", og søg efter en adresse, vej eller by. Du kan også klikke på kortet eller indsætte koordinater eller et link fra Google Maps.
2. Skriv teksten. Tomme felter vises ikke for læseren.
3. Rammen på kortet viser læserens udsnit. Flyt og zoom, og vælg "Brug dette udsnit".
4. Vælg læserform under Kort, og se resultatet under Læservisning.
5. Vælg "Kopiér indlejringskode", og sæt koden ind i et HTML-felt i CMS'et.

Projektet gemmes automatisk i browseren. Der er kun ét ad gangen, så gem det som fil, før du begynder på et nyt.

## Valg af kode
| Valg | CMS-prøve 1. januar 2027 |
|---|---|
| Klik mellem stop | Næste og markører virkede, men ikke den sorte bjælke med numre. Bjælken er bygget om i 0.2 og skal prøves igen |
| Fold stop ud | Virker |
| Lodret fortælling (statisk) | Virker |
| Iframe med alt i koden | Virkede, men med tom plads i bunden. Højden måles nu ud fra indholdet og skal prøves igen |
| Iframe med link | Siden fandtes ikke på GitHub Pages. Derfor siger prøven intet om CMS'et |

Den sorte bjælke virkede i iframen og i både Chromium og WebKit. Den præcise årsag i CMS'et er ikke fundet. Numrene ligger nu inde i hvert stop og bruger samme opbygning som Næste-knappen.

## Kortdata
Kortdata, søgning og adresser kommer fra Kort-værksted (`maptool`): OpenStreetMap via Geofabrik fra 27.12.2026, ODbL 1.0. Nabolande er fra Natural Earth. Filerne ligger i `data`. Ved opdatering kopieres felterne `kortdata`, `minidata` og `adresser` fra `maptool/index.html`.

Kortet er detaljeret i Slagelse, Sorø, Næstved, Faxe og Vordingborg kommuner. Resten af landet vises som omrids med kommunegrænser.

Markører, der ville dække hinanden, skubbes fra hinanden. En streg viser det rigtige sted.

## Demonstrationens placeringer
| Stop | Koordinater | Kilde |
|---|---|---|
| Næstved Havn | 55.2253, 11.7558 | ports.marinelink.com |
| Gavnø | 55.18885, 11.72448 | waymarking.com |
| Karrebæk | 55.1890, 11.6517 | bamwor.com, stemmer med Karrebækstræde i kortet |
| Karrebæksminde | 55.1775, 11.64778 | Wikipedia |
| Græshoppebroen | 55.176567, 11.647083 | waymarking.com, højst 15 m fra vejen over broen i kortet |
| Enø | 55.17168, 11.66996 | OpenStreetMap (Enø By) |

## Privatliv
Appen sender og henter intet. Der er endnu ingen sløring: Markørens præcise sted kan læses ud af den færdige kode. Brug derfor ikke værktøjet til følsomme adresser før etape 3.

## Begrænsninger
- Læseren kan ikke selv zoome, og kortet glider ikke mellem stoppene.
- En iframe har fast højde. Den er målt ved 360 og 700 pixels bredde, så andre bredder kan give lidt luft eller rulning.
- Den lodrette fortælling har kun inline styles og kan påvirkes af avisens CSS.
- Kræver en browser fra 2023 eller nyere. Det gælder også det fulde design i den færdige kode.
- Testet i Chromium og kort i WebKitGTK, der bruger samme motor som Safari. Ikke testet i Firefox, på en rigtig iPhone eller med skærmlæser.
