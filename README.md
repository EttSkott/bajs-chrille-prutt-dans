# Bajs Chrille Prutt Dans

[Spela i webbläsaren](https://ettskott.github.io/bajs-chrille-prutt-dans/) · [Redigera på github.dev](https://github.dev/EttSkott/bajs-chrille-prutt-dans) · [Byggen och tester](https://github.com/EttSkott/bajs-chrille-prutt-dans/actions)

Ett svenskt rytmspel med Three.js, Vite och Web Audio. Ingen backend, inloggning eller extern musik behövs. Allt som besökaren hämtar ligger på samma statiska webbplats. Rekordet sparas i webbläsarens localStorage per enhet och webbadress.

## Intro och menymusik

<img src="docs/tictic.webp" alt="AI-ledaren i mörk hoodie sparkar bort Chrilles clownhuvud. Kameran zoomar in på TicTic Leadprogrammer INC." width="240">

Introt ritas direkt i webbläsaren medan modellen och ljuden laddas. Tryck på **Hoppa över** eller använd Enter, mellanslag eller Escape för att gå till menyn direkt. Föredrar du minskad rörelse visar spelet en stillbild med eftertexten.

**Muzzing 01** startar automatiskt när menyn öppnas, även om du låter introt spela klart. Om webbläsaren kräver att du trycker först räcker ett tryck på scenen eller ett dansval. Tryck på låttiteln för paus eller fortsättning. Knappen till höger byter mix. De två versionerna av *Muzzing at 145 (Seamless Loop)* ligger i [muzz-1.mp3](public/audio/muzz-1.mp3) och [muzz-2.mp3](public/audio/muzz-2.mp3). De spelas i originalhastighet och avlöser varandra med en kort övertoning. **Play** tonar ut menymusiken och startar den valda spellåten från början. Med **Byt låt** växlar du mellan de två spelbara låtarna. Namnet på valet står under Play. Menyspelaren väljer bara bakgrundsmusiken.

## Skins och clownläge

| Bassdasset | Utan clownsmink | DJ Dasset på scenen |
| --- | --- | --- |
| <img src="docs/wardrobe.jpg" width="230" alt="Chrille med svart WC-linne och neongula detaljer i garderoben"> | <img src="docs/bare.jpg" width="230" alt="Närbild på Chrille med smink och röd näsa avstängda"> | <img src="docs/step5.jpg" width="230" alt="Chrille dansar Hakkefis. DJ Dasset varnar för spolknappen."> |

Öppna **Skins** i huvudmenyn. Välj ett linne med pilarna eller tryck på någon av de fem tröjorna. **Clown på** växlar mellan smink och omålat ansikte. Tryck mitt på Chrille för en närbild. Tryck igen eller välj **Klar** för att gå tillbaka. Med tangentbord går det också att välja outfit med sidopilarna och lämna med Escape.

Original, Bassdasset, Neonkräks, Folkhemsfis och Kalsongkungen är tillgängliga från början. Kläder och smink sparas lokalt för varje webbläsare. Valet av smink gäller även pixelintrot nästa gång sidan öppnas.

## Spela

**Hardstyle** är startvalet för nya spelare. **Byt låt** byter både spellåt och vilket rekord som visas i menyn. Valet sparas lokalt. Det tidigare rekordet tillhör Baktryck och behåller sin gamla lagringsnyckel.

| Spellåt | Längd | Noter | Hålltoner | Maxpoäng |
| --- | ---: | ---: | ---: | ---: |
| Hardstyle · Muzzing 01 | 60 s | 112 | 7 | 39 500 |
| Baktryck | 94 s | 178 | 9 | 66 100 |

Tryck på **dansnamnet under Chrille** för att [välja bland elva danser](docs/dance-picker.jpg). Du kan också bläddra med pilarna eller trycka på **Slumpa**. Stanna i menyn i åtta slag för att se en hel loop.

- Med **Byt dans vid 8× combo** på börjar Hardstyle normalt med **Hakkefis** och Baktryck med **Muskelfis Muzz**. Var åttonde träff i följd byter dans.
- Slå av reglaget för att köra samma dans hela låten. Din favorit sparas i webbläsaren. Du får fortfarande alla poäng, flygturer och megafjärtar.

Tryck på pilen längst ner när den fallande pilen når mitten av knappen. Dubbelnoter går att spela med två tummar. Använd piltangenter eller A, S, W, D i ordningen vänster, ner, upp, höger. Mellanslag och Escape pausar. Spelet pausar också när fliken döljs.

Åtta träffar i följd utlöser en skur av toarullar. En miss bryter combon men du behåller den aktuella dansen.

- **Randig svans** betyder att du kan hålla inne knappen eller tangenten. Du får träffen direkt och 100 bonuspoäng om du håller till slutet. Släpper du inom de sista 120 ms räknas det också. Ett för tidigt släpp kostar varken liv eller combo.
- **DJ Dasset** är toaletten med hörlurar till höger på scenen. Tryck på den för att spola. Det påverkar varken poäng eller liv. Slutskärmen räknar megafjärtar, spräckta moln och spolningar.
- **Grönt moln** kan spräckas genom att trycka på det. Molnet ger ett nytt ljud och en flygtur med gassvans. Var åttonde träff ger automatiskt en längre flygtur och megafjärt. En molntryckning påverkar inte notpoängen.

## Se rörelserna

De fem nya danserna är inspelade från spelets 3D-modell i Chromium. Varje förhandsvisning visar åtta slag i 150 BPM med samma kamera. WebP-filerna hör till dokumentationen och laddas aldrig av spelet.

| Mirin’ Muzz | Running Man | Liquid Lock |
| --- | --- | --- |
| <img src="docs/mirin.webp" width="230" alt="Chrille gör armcirklar och avslutar med en flexpose"> | <img src="docs/running-man.webp" width="230" alt="Höga knälyft med ett bakåtglidande stödben"> | <img src="docs/liquid.webp" width="230" alt="Chrille växlar från armvågor till tvära stopp"> |

| Jumpstyle | Melbourne Shuffle |
| --- | --- |
| <img src="docs/jumpstyle.webp" width="230" alt="Sparkar, hälkick och ett stjärnhopp"> | <img src="docs/melbourne.webp" width="230" alt="Sidoglid med tå- och hälvridning"> |

### Fler rörelser i spelet

| Muskelfis Muzz | Hardstyle vid första basdroppet |
| --- | --- |
| <img src="docs/muzz.webp" width="260" alt="Muskelfis Muzz, hela åttaslagsloopen från spelets meny"> | <img src="docs/step41.jpg" width="260" alt="Chrille flyger med molnsvans bland hjärtkalsonger och toarullar vid 25 träffar i rad"> |

| Megafjärt i luften | Knäböj vid landning |
| --- | --- |
| <img src="docs/mega.jpg" alt="Chrille snurrar över scenen med en grön molnsvans medan spelaren håller en not" width="260"> | <img src="docs/landing.jpg" alt="Tillbaka på scenen, med böjda knän och en puff runt kängorna" width="260"> |

Bilderna kommer från Chromium med mobilskärm och styrd klocka. I de två sista bilderna håller spelaren W efter att ha fått åtta träffar i rad.

<details>
<summary>Tidigare versioner</summary>

| Före | Första versionen med skelett |
| --- | --- |
| <img src="docs/before.jpg" alt="Chrille i T-pose" width="290"> | <img src="docs/after.jpg" alt="Chrille med böjda armar och knän under en pruttcombo" width="290"> |

Bilderna är från automatiserade mobiltester i Chromium. Den högra kommer från en snabb omspelning med styrd ljudklocka. Flera effekter kan därför synas tätare än vid normal spelhastighet.

</details>

## Poäng och liv

| Bedömning | Avvikelse åt båda håll | Poäng före bonus | Liv |
| --- | --- | --- | --- |
| Perfect | högst 135 ms | 100 | +4 |
| Good | högst 260 ms | 60 | +3 |
| Miss | utanför tidsfönstret | 0 | −3 |

Från fullt liv krävs 34 missar utan träff. När flera noter i samma spår kan träffas väljs den närmaste. Feltryck i ett tomt spår straffas inte. Multiplikatorn ökar efter varje tiotal träffar upp till 4×. Träffsäkerheten viktar Good till 65 %. Justera reglerna i src/round.js.

## Fortsätt i molnet

Öppna repot i github.dev för att redigera filer. För en utvecklingsserver med förhandsvisning, välj Code → Codespaces i GitHub och öppna projektet i en Codespace. Alla kommandon nedan kan köras i molnets terminal där. De behövs inte för att spela.

```sh
npm ci
npm run dev -- --host 0.0.0.0
```

Öppna den vidarebefordrade porten 5173. Använd Node 22 som i Actions. Vid ändring av beroenden använder du npm install och checkar in package-lock.json. Samma kommandon fungerar vid valfri lokal utveckling.

## Projektkarta för Badhi

| Fil | Ansvar |
| --- | --- |
| index.html och src/style.css | Startmeny, paneler, HUD, pilar, säkra skärmkanter och liggande läge |
| src/main.js | Tillstånd, inmatning, fallande noter, paus, poängvisning och rekord |
| src/song.js | En takt per sträng. Varje tecken är en åttondel. Punkt ger paus, 0–3 är spår, A–D är ackord |
| src/round.js | Tidsfönster, combo, poäng och liv utan beroende av DOM eller ljud |
| src/intro.js och src/pixels.js | Pixelgrafik, spark, kamerarörelse och laddningsskärm |
| src/menu-music.js | De två mixarna, övertoning, paus och låtbyte |
| src/band.js | Förladdning, uppspelning, volym och mix av originalsamplingarna |
| src/outfits.js och src/wardrobe.js | Garderob, sparade val, tryck på kläderna och omålat ansikte |
| src/picker.js | Dansväljare, slumpning och sparat sololäge |
| src/dj.js | DJ Dassets repliker, reaktioner, spolningar och slutrapport |
| src/dancer.js | GLTFLoader, Meshopt, kamera, ljus och 3D-rendering |
| src/rig.js | Tvåledslösare för knän och armbågar samt omräkning till skelettets lokala axlar |
| src/moves.js | Dansloopar, reaktioner på noter, hopp och landning |
| src/flight.js | Flygbana, rotation runt midjan, avstamp och knäböj vid landning |
| src/stage.js | Scen, publik, lampor, tecknade gasmoln och flygande toarullar |
| scripts/assets.mjs | Genererar appikoner från public/icon.svg |
| public/manifest.webmanifest, public/sw.js och scripts/cache.mjs | Installation på hemskärmen och versionsstyrd offlinecache |
| test/ | Poängtester, omspelning av hela låten och speltest i webbläsare |
| .github/workflows/pages.yml | Bygg, test och publicering från main |

## Modell och animation

Spelfilen är [public/model/chrille.glb](public/model/chrille.glb). Originalet [assets/BajsChrille.glb](assets/BajsChrille.glb) har redan ett skelett med 53 ben. Det gamla OBJ-paketet finns kvar i assets för referens. Inga modellfiler hämtas från externa tjänster. Vid modellbyte kör du `bash scripts/model.sh` i Codespaces, kontrollerar att benen har kvar sina namn och checkar in den färdiga GLB-filen. Vanliga byggen använder den incheckade versionen.

Modellen är 1,95 enheter hög och tittar längs +Z. Skelettet animeras i realtid. Det behövs inga bakade klipp. Funktionen choreography i src/moves.js anger positioner för höfter, handleder och fötter utifrån taktslag. Rig.dance böjer benen mot målen. Funktionen accent lägger träffar ovanpå dansen, med sidokick, hukning, rakethopp eller bakåtlutning. Vid miss sjunker axlarna och huvudet nickar ned. Musikens klocka styr både dans och flygning. En paus fryser även moln och rörelser.

Varje dans går i en åtta slag lång loop. I src/moves.js finns en funktion per stil. De delar mål för kroppen och kan därför blandas under ett steg. Vid ny dans anger firstBeat vilket slag som blir början på nästa rörelse efter landningen. Nyckelbenen följer slag och höga armlyft. Underarmen utgår från överarmens rörelse när armbågen böjs. Dansbyten utgår från den senaste visade posen och tonar över under 240 ms. Händerna byggs från skelettets viloläge i varje bildruta, så fingrarna kan knytas och öppnas utan att vridningen växer mellan varven.

- **Hakkefis** stampar på slagen och saxar med kängorna mellan slagen. Under de sista två slagen kommer dubbla armpumpar. Under basdroppen vid slag 40 och 135 i Hardstyle går alla danser tillfälligt över till samma stamp om automatiska byten är på.
- **Muskelfis Muzz** har fötterna i golvet och spänner bröstet på slag 1–2. På 3–4 glider Chrille åt sidan med häl–tå-steg. Slag 5–6 ger två jumpstyle-sparkar. På 7–8 spänner han höger biceps, pekar upp med vänster hand och viftar med fingrarna mellan slagen.
- **Mirin’ Muzz** planterar kängorna och låter bröstet leda slaget. Knutna nävar går i höga cirklar och landar i en utdragen bicepspose.
- **Running Man** skjuter en fot bakåt och lyfter det andra knät framför kroppen. Armarna pendlar i motfas.
- **Liquid Lock** skickar vågen genom axlar, armbågar och handleder. Efter fyra slag växlar den till kantiga stopp.
- **Jumpstyle** har framåtsparkar, hälkick och ett brett hopp. Serien speglas efter fyra slag.
- **Melbourne Shuffle** glider i sidled med växlande tå- och hälstöd. Det fria benet sparkar ut.
- **SpongeBob Shuffle** växlar stödben och sparkar ut hälarna.
- **Master Clown Target** pekar mot publiken och skjuter ut ringar.
- **Smögen Buss Endurance** rattar över fartgupp och tutar ut avgaser.
- **Pingis Fulserve** kastar upp bollen, slår en serve tvärs över kroppen och skickar iväg studsande fjärtar.

För att lägga till en dans uppdaterar du names och dances i samma ordning i src/moves.js. Lägg också till fyra molntexter i Stage.smoke och justera Band.pop om du vill ändra ljudet.

Var åttonde träff ger en längre flygtur. Chrille tar sats, sträcker ut sig, snurrar ett varv och går ner i en djup knäböj vid landningen. I src/flight.js beräknas banan som även används för gassvansen i src/stage.js. Nya noter kan spelas genom hela hoppet. Ytterligare tryck på moln i luften ger extra gas utan att avbryta flygningen.

Klädtrycken ritas på små canvas-texturer vid första användning. Trycket följer linnets geometri. Clownläget styr den lösa näsan och sminkdetaljerna. I omålat läge får ansiktet hudton med nyanser runt ögon och kinder. Modellens originalmaterial kan återställas utan att modellen laddas om.

## Musik och synk

Hardstyle använder den första menyinspelningen och en egen notkarta med tolv dubbeltryck. Den uppmätta pulsen ligger nära 150 BPM. Funktionen `song(true)` väljer den kartan och dess tidpunkter. Basdroppen vid 16,49 och 54,50 sekunder styr ljus, dans, repliker och flygande kalsonger.

[public/audio/baktryck.mp3](public/audio/baktryck.mp3) är den Suno-version som Jonas och Badhi lagt i repot. Behåll originalfilerna när du justerar mixen. De gamla syntesskripten disco.mjs och puffs.mjs är experiment från första prototypen. Körning av scripts/music.sh skriver bara till tmp, så att den aktuella ljuduppsättningen bevaras.

Notkartan för Baktryck i src/song.js följer uppmätta trumslag i ljudfilen. Takten ligger nära 125 BPM men glider något, särskilt runt pausen vid 60 sekunder. Funktionen atBeat interpolerar från slag till sekunder och beatAt gör det omvända för dansen. Varje sträng är en takt med en åttondel per tecken. Punkt betyder vila, streck förlänger föregående not och bokstäver A–D är dubbelnoter. Justera anchors och notmönstren tillsammans om musikfilen byts ut.

| Fil i public/audio | Funktion |
| --- | --- |
| puff-0.wav | Torr, vänster |
| puff-1.wav | Blöt, ner |
| puff-2.wav | Lång, upp och uthållen del av hållnoter |
| puff-3.wav | Pipig, höger |
| combo.wav | Megafjärt var åttonde träff |
| miss.wav | Kort missljud |

Alla träffar spelar originalens WAV-filer i normal hastighet och tonhöjd. Tabellen lanes anger filindex, förskjutning i den tysta början och volym. Ljudet får klinga ut. Om nya slag kommer tätt tonas föregående ljud ut för att ge plats. En hållnot använder en enda sammanhängande lång inspelning. Var åttonde träff spelar combo.wav ensam. Bakgrunden sänks kort och en limiter fångar oväntade toppar.

Menyn och spelet delar AudioContext. Första mixen förladdas under introt. Om automatisk ljudstart blockeras försöker menyn öppna samma ljudkontext igen vid nästa tryck. Noterna och dansen följer currentTime. Paus sparar tidspositionen och skapar en ny ljudkälla vid återupptagning. Ljudknappen stänger av ljudet. Volymreglaget finns i pausmenyn och under Så spelar du.

## Bygg, testa och publicera

- `npm test` kontrollerar dubbelnoter, försenade bildrutor, en perfekt låt, en förlorad omgång, looparna på den levererade riggen, fotkontakt, armrörelser, fingrar, landning och menymusikens låtbyten.
- `npm run build` genererar dist/ inklusive modell och versionsmärkt service worker. Förhandsvisa med `npm run preview`.
- Kör `npx playwright install --with-deps chromium webkit` följt av `node test/audio.mjs`, `node test/gallery.mjs`, `node test/rave.mjs` och `npm run test:browser` efter bygget för webbläsartester. Webbläsartesterna provar både automatiska dansbyten och en hel låt med samma favorit efter omladdning. Ljudtestet mäter korrelationen mellan de sex isolerade effekterna efter mixern och motsvarande original i Chromium. Workflow-filen visar inställningarna för en Linux-miljö utan bildskärm.

I det här repot är Settings → Pages → Source satt till GitHub Actions. En push till main bygger, testar och publicerar automatiskt dist/ när testerna har godkänts. Kontrollera körningen i Actions. Efter publiceringen hämtar en kontroll spelet utan inloggning och jämför namnet på JavaScript-filen med det nyss byggda paketet. För att köra om senaste versionen utan kodändring väljer du Build, test and deploy → Run workflow.

För annan statisk hosting kan du importera repot i Netlify eller Vercel och använda Node 22, `npm run build` och utdatakatalogen `dist`. Ingen omdirigering eller serverfunktion behövs. Vite använder relativa adresser för att stödja både egen domän och en sökväg under github.io. Använd HTTPS för PWA.

## Lägg till på hemskärmen

Öppna spelets publika länk. I Safari på iPhone väljer du Dela → Lägg till på hemskärmen. I Chrome på Android använder du webbläsarens meny för att installera eller lägga till på startskärmen. Låt första hämtningen slutföras med nätanslutning. Stäng äldre flikar med spelet och öppna igen för att växla till en ny cachad version.

## Nästa steg

- Mät bildtakt, ljudfördröjning och batteritid på riktiga telefoner. Spelet begränsar pixelkvoten och 3D-ytans storlek och siktar på 60 fps. Den testade modellen ritar cirka 83 400 trianglar. Anpassa upplösningen efter uppmätt prestanda vid behov.
- Kontrollera två samtidiga fingrar, stående och liggande läge samt installation på iPhone och Android.
- Lägg till fler låtar, väljbar svårighet och kalibrering för Bluetooth-hörlurar. Låt det generösa träfffönstret vara standard för nybörjare.

## Tidigare överlämning till Badhi den 16 december 2026
Codex nådde usage limit efter dansuppgraderingen. Badhi klonade repot, körde tester 4/4 och build OK. Sedan dess har animering, musikbalans och mobiltester byggts ut. Se stegen ovan för fortsatt arbete.
