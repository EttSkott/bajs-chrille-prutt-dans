# Bajs Chrille Prutt Dans

[Spela i webbläsaren](https://ettskott.github.io/bajs-chrille-prutt-dans/) · [Redigera på github.dev](https://github.dev/EttSkott/bajs-chrille-prutt-dans) · [Byggen och tester](https://github.com/EttSkott/bajs-chrille-prutt-dans/actions)

Ett svenskt rytmspel med Three.js, Vite och Web Audio. Ingen backend, inloggning eller extern musik behövs. Allt som besökaren hämtar ligger på samma statiska webbplats. Rekordet sparas i webbläsarens localStorage per enhet och webbadress.

## Spela

Tryck på Play för att starta ljudet. Tryck på pilen längst ner när den fallande pilen når mitten av knappen. Dubbelnoter går att spela med två tummar. Använd piltangenter eller A, S, W, D i ordningen vänster, ner, upp, höger. Mellanslag och Escape pausar. Spelet pausar också när fliken döljs.

**Baktryck** är ett originalspår på 96 sekunder med 199 noter. Åtta träffar i följd byter dans och utlöser en skur av toarullar. En miss bryter combon men du behåller den aktuella dansen.

| Före | Nu vid åtta i combo |
| --- | --- |
| <img src="docs/before.jpg" alt="Chrille i T-pose" width="290"> | <img src="docs/after.jpg" alt="Chrille med böjda armar och knän under en pruttcombo" width="290"> |

Bilderna är från automatiserade mobiltester i Chromium. Den högra kommer från en snabb omspelning med styrd ljudklocka. Flera effekter kan därför synas tätare än vid normal spelhastighet.

| Bedömning | Avvikelse åt båda håll | Poäng före bonus | Liv |
| --- | --- | --- | --- |
| Perfect | högst 135 ms | 100 | +4 |
| Good | högst 260 ms | 60 | +3 |
| Miss | utanför tidsfönstret | 0 | −3 |

Från fullt liv krävs 34 missar utan träff. När flera noter i samma spår kan träffas väljs den närmaste. Feltryck i ett tomt spår straffas inte. Multiplikatorn ökar efter varje tiotal träffar upp till 4×. Träffsäkerheten viktar Good till 65 %. En perfekt runda ger 73 600 poäng. Justera reglerna i src/round.js.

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
| src/band.js | Förladdning, uppspelning, volym, paus och transponering av samplingarna |
| src/dancer.js | GLTFLoader, Meshopt, kamera, ljus och 3D-rendering |
| src/rig.js | Tvåledslösare för knän och armbågar samt omräkning till skelettets lokala axlar |
| src/moves.js | Danser, träffposer, missreaktion och snurr |
| src/stage.js | Scen, publik, lampor, tecknade gasmoln och flygande toarullar |
| scripts/assets.mjs | Genererar appikoner från public/icon.svg |
| public/manifest.webmanifest, public/sw.js och scripts/cache.mjs | Installation på hemskärmen och versionsstyrd offlinecache |
| test/ | Poängtester, omspelning av hela låten och speltest i webbläsare |
| .github/workflows/pages.yml | Bygg, test och publicering från main |

## Modell och animation

Spelfilen är [public/model/chrille.glb](public/model/chrille.glb). Originalet [assets/BajsChrille.glb](assets/BajsChrille.glb) har redan ett skelett med 53 ben. Det gamla OBJ-paketet finns kvar i assets för referens. Inga modellfiler hämtas från externa tjänster. Vid modellbyte kör du `bash scripts/model.sh` i Codespaces, kontrollerar att benen har kvar sina namn och checkar in den färdiga GLB-filen. Vanliga byggen använder den incheckade versionen.

Modellen är 1,95 enheter hög och tittar längs +Z. Skelettet animeras i realtid. Det behövs inga bakade klipp. Funktionen choreography i src/moves.js anger positioner för höfter, handleder och fötter utifrån taktslag. Rig.dance böjer benen mot målen. Funktionen accent lägger träffar ovanpå dansen, med sidokick, hukning, rakethopp eller bakåtlutning. Vid miss sjunker axlarna och huvudet nickar ned. Lägg till dansnamn och rörelser i moves.js och matchande effekter i stage.js och band.js.

- **SpongeBob Shuffle** växlar stödben och sparkar ut hälarna.
- **Master Clown Target** pekar mot publiken och skjuter ut ringar.
- **Smögen Buss Endurance** rattar över fartgupp och tutar ut avgaser.
- **Pingis Fulserve** slår en serve och skickar iväg studsande fjärtar.

## Musik och synk

[public/audio/baktryck.mp3](public/audio/baktryck.mp3) är en egen instrumental i d-moll. Inga inspelningar eller loopar från andra låtar ingår. scripts/disco.mjs syntetiserar trummor, bas, gitarrackord, stråkar och blås. Efterklangen viks runt skarven för loopning. De 48 takterna i 4/4 med 120 BPM tar 96 sekunder. En runda spelar ett varv. Den första takten är inräkning. Svårigheten ökar med täthet, synkoper och dubbelnoter. Behåll BPM och taktantal i synk mellan src/song.js och scripts/disco.mjs.

scripts/puffs.mjs skapar mono-WAV med oregelbundna luftpulser, resonansfilter och brus. puff-0 till puff-3 utgår från D2, A2, D3 och F3. band.js justerar tonhöjden efter ackordet och sänker bakgrunden vid träff. miss.wav är ett separat kort pip. För att rendera om filerna i en Codespace med Node 22 och FFmpeg, kör `bash scripts/music.sh`. Checka in resultatet i public/audio. De färdiga filerna ingår redan i repot.

Webbläsaren förladdar filerna men skapar AudioContext först efter Play. Noterna och dansen följer currentTime. Paus sparar tidspositionen och skapar en ny ljudkälla vid återupptagning. Ljudknappen stänger av ljudet. Volymreglaget finns i pausmenyn och under Så spelar du.

## Bygg, testa och publicera

- `npm test` kontrollerar dubbelnoter, försenade bildrutor, en perfekt låt och en förlorad omgång.
- `npm run build` genererar dist/ inklusive modell och versionsmärkt service worker. Förhandsvisa med `npm run preview`.
- Kör `npx playwright install --with-deps chromium webkit` följt av `npm run test:browser` efter bygget för webbläsartester. Workflow-filen visar inställningarna för en Linux-miljö utan bildskärm.

I det här repot är Settings → Pages → Source satt till GitHub Actions. En push till main bygger, testar och publicerar automatiskt dist/ när testerna har godkänts. Kontrollera körningen i Actions. För att köra om senaste versionen utan kodändring väljer du Build, test and deploy → Run workflow.

För annan statisk hosting kan du importera repot i Netlify eller Vercel och använda Node 22, `npm run build` och utdatakatalogen `dist`. Ingen omdirigering eller serverfunktion behövs. Vite använder relativa adresser för att stödja både egen domän och en sökväg under github.io. Använd HTTPS för PWA.

## Lägg till på hemskärmen

Öppna spelets publika länk. I Safari på iPhone väljer du Dela → Lägg till på hemskärmen. I Chrome på Android använder du webbläsarens meny för att installera eller lägga till på startskärmen. Låt första hämtningen slutföras med nätanslutning. Stäng äldre flikar med spelet och öppna igen för att växla till en ny cachad version.

## Nästa steg

- Mät bildtakt, ljudfördröjning och batteritid på riktiga telefoner. Spelet begränsar pixelkvoten och 3D-ytans storlek och siktar på 60 fps. Den testade modellen ritar cirka 83 400 trianglar. Anpassa upplösningen efter uppmätt prestanda vid behov.
- Kontrollera två samtidiga fingrar, stående och liggande läge samt installation på iPhone och Android.
- Lägg till fler låtar, väljbar svårighet och kalibrering för Bluetooth-hörlurar. Låt det generösa träfffönstret vara standard för nybörjare.

## Badhi tog över 2026-12-16
Codex nådde usage limit efter dansuppgraderingen. Badhi klonade repot, körde tester 4/4 och build OK. Nästa steg: finslipa animation, musikbalans och mobiltest, Jonas pushar ändringar till GitHub.
