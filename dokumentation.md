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
| Klik mellem stop | Virker fra 0.2.1, både med og uden iframe |
| Fold stop ud | Virker, også i 0.2 |
| Lodret fortælling (statisk) | Virker |
| Iframe med alt i koden | Virker i 0.2, hvor højden måles ud fra indholdet |
| Iframe med link | Ikke afklaret. Siden fandtes ikke, da den blev prøvet |

**Fundet og rettet i 0.2.1:** Den sorte bjælke, Start turen, Næste og markørernes klikfelter manglede i CMS'et. De brugte attributten `hidden`. Avisens side tvinger efter alt at dømme `hidden` skjult med `!important` i et `@layer`, som Tailwind gør, og det slår al anden CSS. Fejlen er genskabt med den regel og den indsatte kode. Koden bruger nu `style="display:none"`, som fortællingens egen CSS kan ophæve. En fast test dækker det.

## Kortdata
Kortdata, søgning og adresser kommer fra Kort-værksted (`maptool`): OpenStreetMap via Geofabrik fra 27.12.2026, ODbL 1.0. Nabolande er fra Natural Earth. Filerne ligger i `data`. Ved opdatering kopieres felterne `kortdata`, `minidata` og `adresser` fra `maptool/index.html`.

Kortet er detaljeret i Slagelse, Sorø, Næstved, Faxe og Vordingborg kommuner. Resten af landet vises som omrids med 444 byer fra GeoNames (npm-pakkerne `cities.json` og `all-the-cities`, CC BY 4.0). Der er ingen veje, og en del byer mangler indbyggertal. OpenStreetMap-udtrækket for hele landet kunne ikke hentes, da versionen blev bygget.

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

## Sløring
Vælg "Hvor præcist vises stedet?" på stoppet. Læseren får en cirkel, og stedet ligger et tilfældigt sted i den.
- Cirklens midte er forskudt, og al eksport bruger kun den: markør, udsnit, oversigt, linjer og beregnede ruter. Adressefeltet udelades.
- Testen laver koden ud fra tre forskellige præcise steder med samme cirkel og kontrollerer, at de tre koder er helt ens.
- Forskydningen trækkes én gang og genbruges. Ellers kunne flere udgivelser sammenlignes. Skift ikke cirklens størrelse, når en artikel først er udgivet.
- Kontrollen advarer, hvis vejnavnet står i teksten, eller hvis et andet stop, en tegning eller en tegnet rute peger på stedet. Den kan ikke vurdere, om teksten i øvrigt røber noget.
- Projektet i browseren og filen "Med præcise steder" indeholder det rigtige sted.
- I et tyndt befolket område kan selv en cirkel på 2 km pege på få huse.

## Ruter
- Lige og buede linjer kaldes altid rækkefølge og ikke rute.
- Bil, cykel og gang beregnes i browseren ad vejnettet i de fem kommuner. Ensretning, svingforbud, færgetider og lukkede veje er ikke med. Det er et forslag og ikke dokumentation for, hvor nogen har kørt.
- Tog følger skinnerne i kortdata. Kontrollér selv, at der kører passagertog på strækningen.
- Kan en rute ikke beregnes, vises der ingen linje, og kontrollen melder fejl.
- En ekstern rutetjeneste er fravalgt. Den ville sende stedernes koordinater ud af huset.

## Import
GPX, KML, GeoJSON og CSV under Mere. Tidspunkter i GPX gemmes ikke. CSV bruger overskrifter som `sted`, `rubrik`, `tekst`, `adresse`, `breddegrad`, `længdegrad`, `koordinater`, `dato` og `klokkeslæt`. Adresser uden koordinater slås op, og kun entydige svar bruges. Et spor fra en telefon kan vise, hvor nogen bor.

## Billeder, video og lyd
- JPEG, PNG og WebP tilføjes under Medier. Billedet tegnes om i browseren. Det fjerner EXIF, også GPS, og skalerer til højst 2.000 pixels. HEIC skal gemmes som JPEG først. Gennemsigtighed bliver hvid.
- Klik på det vigtigste i billedet. Format og beskæring lægges rundt om punktet.
- Flere billeder ved et stop ligger på en række, der kan rulles. Kortene og billederne fylder mest i koden, så hold øje med størrelsen under Eksport.
- "På en server" laver kode med links til billederne. Gem dem som ZIP, læg dem i en mappe, og skriv mappens adresse. Gem dem igen, hvis rækkefølgen ændres, for navnene er fortløbende numre.
- Billeder fra en adresse hentes fra den server, når læseren åbner artiklen. De kan kun beskæres med format.
- MP4, WebM og MP3 afspilles med browserens egen afspiller. Skifter læseren stop, fortsætter lyden, til den stoppes.
- YouTube og Vimeo vises som link. Afspilleren kan slås til, men kræver JavaScript og sender oplysninger om læseren.

## Læserformer
Klassisk, Kort øverst, Oversigtskort (ét kort, mindst kode), Tidslinje, Kort med tekstboks og Lodret fortælling. I "Kort med tekstboks" rykkes stedet til venstre, så teksten ikke dækker det. Har du selv valgt udsnittet, bruges det uændret.

Alle stop får samme højde, så artiklen ikke hopper. Forrige og Næste ligger fast i bunden, så de er samme sted ved alle stop. Indlejring uden iframe er standard og anbefales. På smalle skærme er fortællingen højst 92 procent af skærmens højde. Numre, kort og knapper bliver stående, og teksten ruller imellem dem. På brede skærme viser kortet mere af området over og under udsnittet, så det fylder kolonnen ud, og fortællingen er højst 580 pixels høj. Det ekstra kort er skjult på telefon. I en iframe styres højden af iframens egen style. Er ét stop meget længere end de andre, bliver der luft under de korte.

## Udseende
Fire skabeloner bestemmer opstillingen: Spor, Linje, Bjælke og Felt. De virker, når læseren klikker sig frem. Syv farvetemaer bestemmer farver og skrift og lader skabelonen stå. Projekter fra før version 0.5 åbner med Spor. Dertil kommer frie farver, skrift, størrelser, afstande og opstilling. "Avisens egen skrift" virker kun uden iframe. En anden skrift skal allerede være på avisens side. Kontrollen fanger for lav kontrast.

## Ikke med endnu
Terrænkort (kræver højdedata), eget baggrundskort, signaturforklaring, symboler og egne SVG-ikoner. Et stednavn ved en markør flyttes ved at vælge side, ikke ved at trække.

## Privatliv
Appen sender intet. Den henter kun medier, som du selv har angivet en adresse til.

## Begrænsninger
- Læseren kan ikke selv zoome, og kortet glider ikke mellem stoppene.
- En iframe har fast højde. Den er målt ved 360 og 700 pixels bredde, så andre bredder kan give lidt luft eller rulning.
- Den lodrette fortælling har kun inline styles og kan påvirkes af avisens CSS.
- Kræver en browser fra 2023 eller nyere. Det gælder også det fulde design i den færdige kode.
- Testet i Chromium og kort i WebKitGTK, der bruger samme motor som Safari. Mobilvisningen er testet i Chromium med touch i bredder fra 320 pixels. Ikke testet i Firefox eller med skærmlæser.
