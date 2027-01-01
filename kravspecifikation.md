# Byg KORTSPOR: geografiske fortællinger uden JavaScript

Byg en færdig, fungerende webapp med navnet KORTSPOR: en gratis dansk pendant til Knight Labs StoryMapJS for journalister. Journalisten placerer en række stop på et kort og skriver til hvert stop. Læseren følger historien fra sted til sted.

Det afgørende krav er, at den færdige grafik fungerer i et CMS, der fjerner eller blokerer JavaScript. Når to hensyn støder sammen, vinder den scriptfri eksport.

Jeg vil have selve værktøjet, ikke en mockup eller en plan.

## 1. Materiale

- Vedhæftet `Kortspor.html`: min prototype. Den viser grundideen. Demofunktioner skal erstattes af ægte funktioner.
- https://github.com/NUKnightLab/StoryMapJS og https://storymap.knightlab.com/: funktionel reference. Genbrug ikke kode uden at følge licensen.
- SJ-værktøjerne, som du selv har kodet sammen med mig. Koden ligger offentligt på https://github.com/roberthendel-dk og er facit for stil og løsninger. Læs den, før du går i gang, og byg videre på den. Ret ikke i repoerne:
  - `tjektekst` (Tekstrens): forbillede for design og faner
  - `ordret-sj`: nyeste udgave af stilen, panelopbygning og SJ-navigation
  - `maptool`: kortstil, SVG-kort og indlejring
  - `timeline-sj` og `beforeafter-sj`: indlejringskode og brugerflade til embeds

Sig til med det samme, hvis prototypen mangler, eller hvis du ikke kan læse repoerne. Gæt ikke på indholdet.

## 2. Arbejdsgang

Arbejd i etaper. Hver etape skal virke og være testet, før du går til den næste. Fortsæt selv uden at vente på godkendelse, undtagen efter etape 1.

1. **CMS-prøve.** Skriv en kort teknisk vurdering (højst én side) af StoryMapJS og af, hvad der kan lade sig gøre uden JavaScript. Byg så én lille fortælling med tre stop og rigtigt kort i de fire indlejringsvarianter fra afsnit 4. Giv mig hver variant som en tekstfil, jeg kan sætte ind i mit CMS. Stop her, og spørg, hvilke der virkede. Svarer jeg ikke, så fortsæt med radioknap-varianten som standard og de øvrige som valgmuligheder.
2. **Kernen.** Redigering af fortælling og stop, kort, markører, søgning, autolagring, læserform A-C, scriptfri kode og HTML-fil, læservisning og demoprojekt.
3. **Kort og ruter.** Kortstile, lag, tegneværktøjer, ruter, import af GPX, GeoJSON, KML og CSV, sløring.
4. **Medier, udseende og resten af læserformerne.**
5. **Øvrige eksportformater, kvalitetskontrol og projekthåndtering.**
6. **Samlet test, dokumentation og ZIP.**

Kan du ikke nå alt i én omgang, så aflever den seneste hele etape og en præcis liste over, hvad der mangler. Vis aldrig en knap til noget, der ikke er bygget.

## 3. Tekniske rammer

- HTML, CSS og almindelig JavaScript. Ingen obligatorisk byggeproces. Hostes på GitHub Pages.
- Ingen backend, serverdatabase, brugeroprettelse, betalte tjenester, obligatoriske API-nøgler, AI-integration eller sporing.
- Redaktionelle data bliver i browseren. Skriv i Hjælp, hvad der alligevel sendes ud: søgeord, koordinater til ruteberegning og kald efter kortfliser.
- Biblioteker ligger lokalt i projektet, ikke på et CDN, og har åbne licenser.
- `index.html` skal også kunne åbnes direkte fra disken. Undgå derfor ES-moduler og `fetch` af lokale filer, eller læg data i almindelige scriptfiler. Oplys, hvad der eventuelt kræver en server.
- Hele brugerfladen er på dansk.

### Kort- og datakilder

Kontrollér vilkår og drift for hver tjeneste, før du bruger den. Notér kilde og dato i licensoversigten. Min egen research fra 1. januar 2027, som du skal efterprøve:

- **DAWA er lukket** (1. oktober 2026), og GSearch er meldt lukket eller på vej til det. Brug dem ikke, heller ikke selv om ældre vejledninger anbefaler dem.
- **Adressevælger** fra Klimadatastyrelsen er den officielle afløser for adressesøgning, men kræver token. Den kan kun være et valgfrit felt i Indstillinger. Læg aldrig et token i koden.
- **Nominatims offentlige server** tillader ikke autocomplete og har særlige begrænsninger for kode skrevet af sprogmodeller. Brug den ikke.
- **Photon** (photon.komoot.io) er uden nøgle, men uden driftsgaranti. Den er en mulig onlinesøgning, hvis vilkårene tillader det. Søg først ved Enter eller efter en pause i indtastningen, og gem svar i cache.
- **OpenFreeMap** leverer vektorfliser uden nøgle og tillader kommerciel brug. Den er første valg sammen med MapLibre GL JS i redigeringsværktøjet.
- **FOSSGIS' ruteserver** (routing.openstreetmap.de) har profiler for bil, cykel og gang. Læs vilkårene, og begræns antallet af kald.

Søgningen skal virke, selv når alle eksterne tjenester er nede. Læg derfor et lokalt indeks i projektet med danske byer og stednavne og med vejnavne for Næstved, Faxe, Vordingborg, Slagelse og Sorø kommuner, lavet af åbne data. Vis, hvilken kilde hvert resultat kommer fra. Koordinater og klik på kortet virker altid.

Kommunegrænser lægges også lokalt i forenklet form.

## 4. Den scriptfri læservisning

### Ufravigelige krav

Eksporten må ikke indeholde `<script>`, `on*`-attributter, `javascript:`-adresser, eksterne biblioteker eller afhængighed af redigeringsværktøjet eller en server, der danner indholdet.

Den skal desuden:

- have unikke id'er, unikke `name`-værdier til radiogrupper og et unikt CSS-præfiks pr. eksport, så flere grafikker kan stå i samme artikel
- holde al CSS inde i sin egen container og modstå avisens CSS uden at ændre noget udenfor
- være responsiv ned til 320 pixels
- kunne læses som en almindelig artikel med alle stop i rækkefølge, hvis CMS'et fjerner al CSS
- bevare kortkrediteringen synligt.

### De fire indlejringsvarianter

CMS'er fjerner forskellige ting. Byg derfor varianterne, og lad journalisten vælge:

1. **Radioknapper og labels**: fuld interaktivitet. Standard.
2. **Details og summary**: til CMS'er, der fjerner `<input>`.
3. **Statisk vertikal fortælling med inline styles**: til CMS'er, der også fjerner `<style>`.
4. **Iframe** til en fil, journalisten selv hoster.

### Anbefalet opbygning

- Ét skjult radiofelt pr. stop plus ét for oversigten. Skjul dem visuelt, ikke med `display:none`, så piletasterne virker. Vis fokus på det tilhørende element.
- Styr visningen med søskendeselektorer. `:has()` må kun være en forbedring.
- Markører på kortet er labels, der er placeret i procent oven på SVG-kortet. Forrige, næste, nummerrækken og tilbage til oversigten er også labels.
- Undgå `:target` som standard. Det får siden til at hoppe og ændrer browserens historik.
- Respektér `prefers-reduced-motion`.

### Kortudsnit

Hvert stop får sit eget forudgenererede, geografisk korrekte SVG-udsnit, så læseren oplever skift i position og zoom. Dan det af vektordata: hent de nødvendige fliser, projicér, klip til udsnittet, forenkl efter zoomniveau, og skriv SVG-stier. Et skærmbillede af kortet i SVG-indpakning tæller ikke.

Afprøv to løsninger: ét fælles kort med CSS-transformation og separate udsnit pr. stop. Vælg efter målt filstørrelse og læselighed, og skriv tallene i dokumentationen.

Mål: under 150 KB kode for seks stop uden billeder. Vis en advarsel og konkrete råd ved overskridelse.

Kræver en funktion JavaScript, skal den mærkes "Kun i udvidet eksport" dér, hvor journalisten vælger den.

## 5. Design: et SJ-værktøj

KORTSPOR skal ligne og opføre sig som de andre SJ-værktøjer: Tekstrens, ORDRET, Kort-værksted, Collage-værksted, Tidslinje-værksted og Før og efter-værksted. En bruger af dem skal kunne finde rundt med det samme. Tekstrens er nærmeste forbillede.

Start fra `src/style.css` i repoet `tjektekst`, og genbrug variabler og komponenter. Opfind ikke nye udgaver af knapper, faner, felter eller beskeder. Har du ikke adgang, så brug værdierne her, som er læst ud af koden:

| Brug | Lyst | Mørkt |
|---|---|---|
| Baggrund | #f7efe3 | #1b1817 |
| Panel | #fcf9f4 | #242020 |
| Felter og knapper | #ffffff | #2e2928 |
| Tekst og aktiv knap | #231f20 | #f4ece0 |
| Brødtekst | #363330 | #ded4c8 |
| Dæmpet tekst | #5f5852 | #b9aea3 |
| Kanter | #dcd4c8 | #4a4340 |
| Hover | #ffe3bf | #4a3823 |
| Accent | #f58b1b | #f58b1b |
| Tæller, bund og tekst | #fdeeb5 og #6b4e00 | #4a3d12 og #f7dd8c |
| Fejl, bund og tekst | #fadcd8 og #8f1d14 | #54261f og #ffc1b8 |
| I orden, bund og tekst | #dcefd9 og #1c5a2a | #243d29 og #b5e0bb |

- **Skrift:** `system-ui`, 14 pixels. Navnet i topbjælken er 22 pixels fed med bogstavafstand -1 pixel, undertitlen 13 pixels. Hent ingen webfonte.
- **Topbjælke:** #231f20 i både lyst og mørkt tema.
- **Hjørner:** 7 pixels på knapper og felter, 9 på paneler og tællere, 12 på dialoger.
- **Knapper:** hvide med tynd kant og halvfed tekst. Aktive er mørke med lys tekst. Hovedhandlingen er orange med mørk tekst, aldrig hvid.
- **Fokus:** orange omrids på 3 pixels med 2 pixels afstand. Tilføj en tynd mørk kant, da orange alene er for svag mod den lyse bund.
- **Beskeder:** mørk bjælke med lys tekst under fanerne.
- **Skygger:** kun på menuer og dialoger.
- **Versionsnummer:** lille, dæmpet tekst nederst.

Ingen gradients, emojis, store dekorationer eller overflødige ikoner.

Følg også familiens filopbygning: redigerbar kode i `src/`, en færdig samlet `index.html`, `README.md`, `dokumentation.md` på dansk og `tests/`. Byggetrinnet er en hjælp til udvikling, ikke et krav for at bruge eller hoste værktøjet.

GitHub-udgaven har ikke den fælles SJ-navigation. Lav topbjælken, så navigationen kan tilføjes i en særskilt udgave til tools.roberthendel.dk/SJ/, og brug kun relative stier, så appen virker i en undermappe. `ordret-sj` viser, hvordan det er løst.

**Topbjælke:** KORTSPOR, "Geografiske fortællinger", og til højre den orange knap "Kopiér indlejringskode".
**Faner:** Fortælling, Kort, Medier, Udseende, Læservisning, Eksport. Yderst til højre "Mere".

**Venstre kolonne (cirka 22 procent):** fortællingens titel, antal stop, gemmestatus og listen over stop med nummer, stednavn, rubrik og markering af det aktive. Stop kan tilføjes, duplikeres, skjules, slettes med bekræftelse og flyttes med både træk og knapper.

**Højre kolonne (cirka 78 procent):** stort interaktivt kort med nummererede markører og værktøjer, redigering af det aktuelle stop, løbende forhåndsvisning og navigation mellem stop.

Ændringer slår igennem med det samme.

## 6. Funktioner

### Fortælling

**Introduktion:** overrubrik, rubrik, manchet, introduktionstekst, forfatter, dato, forsidebillede, kilde og valgfri afslutning.

**Stop:** automatisk nummer, stednavn, adresse, koordinater, dato, klokkeslæt, overrubrik, rubrik, brødtekst, faktaboks, citat, citatperson, kilde, eksternt link, linktekst og et eller flere billeder med billedtekst, fotograf og alternativ tekst.

Felter er valgfrie, og tomme felter efterlader ingen tomme områder. Tekst kan have fed, kursiv, links, afsnit og punktopstilling. Rens indsat tekst for anden formatering.

### Kort

- Søg efter adresser, veje, byer og lokaliteter med danske resultater først.
- Indtast koordinater, eller indsæt dem fra andre korttjenester. Genkend de almindelige formater, og advar, hvis bredde- og længdegrad ser ud til at være byttet om.
- Placér markører ved klik, og flyt dem med musen. Zoom, panorér, nulstil, tilpas til alle stop, fastlås udsnit, og vælg zoom pr. stop.
- Standardudsnit er Syd- og Vestsjælland. Genveje: Hele Danmark, Sjælland og Næstved, Faxe, Vordingborg, Slagelse og Sorø kommuner.

**Kortstile:** almindeligt, lyst redaktionelt, gråt, mørkt, minimalistisk, eget baggrundskort og terræn, hvis det kan tilbydes gratis og lovligt.

**Tilpasning:** farver på land, vand, skov, veje, bygninger, markører og ruter, linjetykkelse, linjetype, skriftstørrelse og kortets mål. Vis kun farvevalg, hvor korttypen understøtter dem.

**Til og fra:** vejnavne, bynavne, mindre stednavne, motorveje, jernbaner, kommunegrænser, markørnumre, forbindelseslinjer, nordpil, målestok, signaturforklaring og oversigtskort.

### Markører og tegning

Nummererede cirkler, bogstaver, kortnåle, punkter, symboler, tekstetiketter og egne SVG-ikoner, som renses for scripts og eksterne referencer. Størrelse, form, farve og tekst kan ændres pr. markør. Det aktive stop er tydeligt ved mere end farve.

Tegn linjer, pile, cirkler, polygoner, fremhævede områder, stiplede forbindelser og manuelle ruter. Undgå overlap automatisk, og lad journalisten flytte en etiket uden at flytte markøren.

### Ruter

Ingen forbindelse, lige linje, buet linje, manuel rute, bil, cykel, gang og jernbanestrækning med passagertrafik. Jernbaneruter findes i åbne banedata. Kan strækningen ikke dokumenteres, siger værktøjet det.

- Import af GPX, GeoJSON og KML.
- Ruten vises samlet eller gradvist gennem fortællingen.
- Kan en rute ikke beregnes, får brugeren klar besked. Værktøjet skifter aldrig i stilhed til en lige linje.
- Lige og buede linjer må aldrig fremstå som en tilbagelagt rute. Beregnede ruter mærkes "beregnet rute". Det er et forslag til en vej, ikke bevis for, hvordan nogen har kørt.

### Medier

Upload, træk og slip, billed-URL, beskæring, fokuspunkt, billedformat og komprimering af JPEG, PNG og WebP. Flere billeder pr. stop. Fjern EXIF-data, også GPS, ved import. HTML5-video og -lyd. Eksterne videoembeds er valgfrie.

Eksportér med billeder som data-URL eller som eksterne referencer. Vis forventet filstørrelse løbende.

### Læserformer

- **A. Klassisk storymap:** kort til venstre, tekst til højre.
- **B. Kort øverst:** teksten nedenunder.
- **C. Vertikal fortælling:** hvert stop med eget kortudsnit.
- **D. Interaktivt oversigtskort:** klik på markører.
- **E. Tidslinje med kort.**
- **F. Stort baggrundskort med tekstbokse**, hvis det kan gøres tilgængeligt.

Alle skal fungere scriptfrit. På mobil falder A og F tilbage til en lodret opbygning.

### Udseende

Skrifttype, skrift- og rubrikstørrelse, farver på tekst, baggrund, accent, knapper og markører, billed- og kortformat, afstande, maksimal bredde, placering af kilde og visning af stopnumre og navigation. Udseendet er uafhængigt af redigeringsværktøjets design.

Standardudseendet for en ny fortælling følger grafikkerne fra `maptool` og `timeline-sj`: orange på creme, med blå, grøn og lilla samt hvid bund som færdige valg. Så passer kort, tidslinjer og fortællinger sammen i samme artikel.

Skabeloner: Klassisk nyhed, Breaking, Reportage, Historisk fortælling, Minimalistisk, Mørkt tema.

### Eksport

1. Indlejringskode uden JavaScript i de fire varianter.
2. Selvstændig HTML-fil uden JavaScript.
3. Udvidet HTML-fil med JavaScript.
4. Responsiv iframe-kode. Oplys, at automatisk højde kræver JavaScript på værtssiden.
5. Statisk SVG.
6. PNG i høj opløsning.
7. PDF via browserens udskrift med eget printlayout.
8. JSON-projektfil.
9. ZIP med HTML og mediefiler.

En automatisk kontrol parser den færdige kode og leder efter scripts, event handlers, `javascript:`-adresser, eksterne afhængigheder, dublerede id'er og manglende kreditering. Vis kodelængde, filstørrelse og advarsler.

### Læservisning

Desktop, tablet, mobil, 600, 700, 800 pixels, fuld og brugerdefineret bredde. Visningen bruger den faktiske eksportkode, ikke en efterligning. "JavaScript slået fra" viser koden i en iframe med `sandbox` uden `allow-scripts`. Tilføj "CSS slået fra", så fallback kan kontrolleres.

### Projekter

**Mere-menuen:** Nyt, Åbn, Gem, Gem som, Dupliker, Importér JSON, Eksportér JSON, Importér CSV, Importér GeoJSON, Gendan seneste version, Indstillinger, Hjælp, Om værktøjet.

Automatisk lagring i IndexedDB, gendannelse, fortryd og gentag, advarsel ved ikke-gemte ændringer, seneste projekter, flere projekter og rydning af lokale data. Projektfilen har et versionsnummer, så ældre filer kan åbnes senere.

### Kvalitetskontrol før eksport

Vis fejl og advarsler hver for sig, og lad et klik føre til stedet. Kontrollér manglende koordinater, rubrikker, billedkreditering, alternativ tekst og kortkreditering, tomme stop, identiske koordinater, mulige overlap, links med ugyldigt format, store billeder, lav kontrast og mobilproblemer. En browser kan ikke pålideligt afgøre, om et link er dødt, så lov det ikke.

### Præcision og sløring

Hver placering angives som præcis eller omtrentlig, og læseren kan se forskellen. Journalisten kan sløre en placering af hensyn til ofre, privatliv og følsomme adresser.

De præcise koordinater må ikke kunne findes eller regnes ud fra eksporten. Det gælder også:

- kortudsnittets midtpunkt
- rutens endepunkter
- cirklens centrum: forskyd det tilfældigt én gang, og gem forskydningen
- adressefelt, id'er, kommentarer, filnavne og billeders metadata.

JSON-filen til redigering kan indeholde den præcise placering. Advar ved eksport, og tilbyd en udgave uden.

## 7. Tilgængelighed

WCAG 2.2 AA for både værktøj og eksport: tastatur, synligt fokus, semantisk HTML, kontrast, reduceret bevægelse og en tekstoversigt over alle stop. Træk og slip har altid et alternativ. Farve er aldrig eneste informationsbærer.

## 8. Demoprojekt

"Fra Næstved til det åbne hav" med stoppene Næstved Havn, Gavnø, Karrebæk, Karrebæksminde, Græshoppebroen og Enø.

Slå hver koordinat op i en åben kilde, og angiv den. Skriv korte tekster, der tydeligt er mærket som demonstrationsindhold, uden opdigtede citater, hændelser eller faktuelle påstande. De tre sidste stop ligger tæt. Brug dem som prøve på håndtering af overlap.

## 9. Test

Test i en rigtig browser, og ret fejlene, før du afleverer. Skriv resultatet i en testrapport, også det, du ikke kunne teste.

- Hver knap og hvert menupunkt er afprøvet.
- KORTSPOR og Tekstrens er sammenlignet på skærmbilleder side om side i samme bredde, i lyst og mørkt tema. Ret synlige forskelle i farver, skrift, hjørner, højder og afstande.
- Eksporten virker med JavaScript slået fra, i alle læserformer og i 320, 600 og 800 pixels.
- To fortællinger på samme side med aggressiv fremmed CSS påvirker ikke hinanden eller siden.
- Fortællingen kan læses med al CSS fjernet.
- Demoens markører ligger korrekt i SVG-eksporten. Sammenlign med mindst tre kendte punkter, og angiv afvigelsen i meter.
- Et projekt er identisk efter gem, genindlæsning, eksport og import.
- Et sløret stop: gennemsøg eksporten for de oprindelige koordinater.
- Søgning og ruter med netværket slået fra giver brugbare beskeder.

## 10. Aflevering

- Webappen med `index.html` og alle filer
- GitHub Pages-klar ZIP
- Demoprojekt i JSON
- Scriptfri eksempelgrafik og en tekstfil med indlejringskoden
- Dansk README med installation og kort brugervejledning
- Oversigt over biblioteker, datakilder og licenser
- Tekniske begrænsninger og testrapport

Kan en funktion ikke laves gratis eller uden backend, så forklar hvorfor, og byg det bedste gratis alternativ. Ingen knapper er pynt, og ingen funktioner foregiver at virke.

Afslut med en kort status: hvad der virker, hvad der er begrænset, og hvad jeg selv skal teste i CMS'et.
