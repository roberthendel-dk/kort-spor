# Teknisk vurdering, etape 1

## StoryMapJS
StoryMapJS bygger hele læservisningen med JavaScript. Kortet er Leaflet med kortfliser, og indlejring sker med en iframe. Fjernes scripts, er der ingen fortælling tilbage. Licensen er MPL 2.0. KORTSPOR bruger ingen af dens kode.

## Uden JavaScript
| Funktion | Muligt | Løsning |
|---|---|---|
| Næste, forrige, numre, klik på markør, tilbage til oversigt | Ja | Radioknapper og labels |
| Eget kortudsnit og zoom pr. stop | Ja | Forudgenereret SVG af rigtige kortdata |
| Skift af tekst og billeder, aktiv markør, progression | Ja | CSS |
| Tilpasning til mobil og smal spalte | Ja | Container queries |
| Glidende kamerakørsel mellem stop | Nej | Udsnittene toner over |
| Fri zoom og panorering | Nej | Kun i udvidet eksport |
| Strygebevægelse, der skifter stop | Nej | Kun i udvidet eksport |
| Iframe, der selv tilpasser højden | Nej | Fast højde, der er større på telefon |

`:target` er fravalgt, fordi det får siden til at hoppe og ændrer browserens historik.

## Kortdata
Kortet tegnes af de OpenStreetMap-data, der allerede ligger i Kort-værksted. Derfor kræver læservisningen ingen korttjeneste. Data er detaljerede i Slagelse, Sorø, Næstved, Faxe og Vordingborg kommuner. Fortællinger andre steder i landet kræver en anden kilde i etape 2.

## Målt
- Kode: 64 kB for tre stop og et oversigtskort. Et udsnit fylder 11-20 kB, så seks stop ventes at fylde omkring 100-120 kB uden billeder.
- Ét fælles kort med CSS-zoom er ikke afprøvet endnu. Separate udsnit er valgt foreløbig, fordi detaljer og navne kan tilpasses zoomen.
- Markørerne ligger korrekt i SVG-filen. Afrunding giver højst ca. 2 m i udsnittene og 6 m på oversigten.
- Broen til Gavnø: Koordinaten fra waymarking.com ligger på vejen over broen i kortet.

## Hvis CMS'et fjerner noget
| Fjernes | Resultat |
|---|---|
| Scripts | Ingen forskel |
| `<style>` | Alle stop under hinanden som almindelig tekst med kort. Knapper er skjult |
| `<input>` | Alle stop under hinanden med design. Knapper er skjult |
| `<svg>` | Kortene mangler. Prøv 3b |

## Testet
Chromium i bredderne 320, 600, 700, 800 og 1000 pixels: alle skift, tastatur, JavaScript slået fra, to fortællinger på samme side og aggressiv fremmed CSS. Den statiske udgave kan påvirkes af avisens CSS, fordi den kun har inline styles.

Ikke testet: Safari, Firefox, skærmlæser og avisens CMS.

## Placeringer
| Stop | Koordinater | Kilde |
|---|---|---|
| Næstved Havn | 55.2253, 11.7558 | ports.marinelink.com |
| Gavnø Slot | 55.18885, 11.72448 | waymarking.com |
| Karrebæksminde | 55.1775, 11.64778 | Wikipedia |
