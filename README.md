# Bajs Chrille Prutt Dans

[Spela i webbläsaren](https://ettskott.github.io/bajs-chrille-prutt-dans/) · [Redigera på github.dev](https://github.dev/EttSkott/bajs-chrille-prutt-dans) · [Byggen och tester](https://github.com/EttSkott/bajs-chrille-prutt-dans/actions)

Ett svenskt rytmspel med Three.js, Vite och Web Audio. Ingen backend, inloggning eller extern musik behövs. Allt som besökaren hämtar ligger på samma statiska webbplats. Rekordet sparas i webbläsarens localStorage per enhet och webbadress.

## Spela

Tryck på Play för att starta ljudet. Tryck på pilen längst ner när den fallande pilen når mitten av knappen. Dubbelnoter går att spela med två tummar. Använd piltangenter eller A, S, W, D i ordningen vänster, ner, upp, höger. Mellanslag och Escape pausar. Spelet pausar också när fliken döljs.

Låten har 146 noter på ungefär 70 sekunder. Tempot går från 96 till 110, 126 och 144 BPM. Var åttonde träff i följd byter Chrille dans. Han börjar med SpongeBob Shuffle. Sedan kommer Discoankan, Gummikycklingen, Helikoptern och Fisraketen.

| Bedömning | Avvikelse | Poäng före bonus | Liv |
| --- | --- | --- | --- |
| Perfect | högst 65 ms | 100 | +2 |
| Good | högst 155 ms | 60 | +1 |
| Miss | utanför tidsfönstret | 0 | −7 |

En miss nollställer combo. Poängmultiplikatorn ökar efter varje tiotal träffar upp till 4×. Träffsäkerheten viktar Good till 65 %. En perfekt runda ger 52 400 poäng. Feltryck i ett tomt spår straffas inte.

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
| src/band.js | Web Audio, bas, trummor, brus, pruttar och schemaläggning |
| src/dancer.js | OBJLoader, MTLLoader, kamera, ljus, danser och reaktioner på enskilda noter |
| src/stage.js | Scen, publik, lampor och gasmoln i två Canvas 2D-lager bakom 3D-modellen |
| scripts/assets.mjs | Packar upp modellen och genererar appikoner från public/icon.svg |
| public/manifest.webmanifest, public/sw.js och scripts/cache.mjs | Installation på hemskärmen och versionsstyrd offlinecache |
| test/ | Poängtester och speltest i webbläsare med Playwright |
| .github/workflows/pages.yml | Bygg, test och publicering från main |

Originalet finns i **assets/BajsChrille_OBJ.zip**. Installationen och Vite-skripten skapar public/model/ med BajsChrille.obj, BajsChrille.mtl och BC_BaseColor.png. Byt arkivet, inte de genererade filerna. Behåll namnen och den relativa sökvägen i MTL-filen. Blender- och GLB-filerna ingår inte.

Chrille är 1,95 enheter hög och tittar längs +Z. Modellen saknar skelett. Dansen flyttar och vrider hela kroppen kring dess mitt. Armarna är fasta. Vid miss vrids de separata huvuddelarna tillsammans kring halsen. SpongeBob-steget är en stiliserad helkroppsvariant med sidoförflyttning och studs. Lägg till danser i listan dances och funktionen movement.

Ljudets currentTime är spelets klocka. Ljudmotorn schemalägger 150 ms framåt. Flytta aldrig noterna med ett fast antal pixlar per bildruta. Ändra i stället lead i tick för att justera hur långt i förväg en not visas.

## Bygg, testa och publicera

- `npm test` kontrollerar dubbelnoter, försenade bildrutor, en perfekt låt och en förlorad omgång.
- `npm run build` genererar dist/ inklusive modell och versionsmärkt service worker. Förhandsvisa med `npm run preview`.
- Kör `npx playwright install --with-deps chromium webkit` följt av `npm run test:browser` efter bygget för webbläsartester. Workflow-filen visar inställningarna för en Linux-miljö utan bildskärm.

I det här repot är Settings → Pages → Source satt till GitHub Actions. En push till main bygger, testar och publicerar automatiskt dist/ när testerna har godkänts. Kontrollera körningen i Actions. För att köra om senaste versionen utan kodändring väljer du Build, test and deploy → Run workflow.

För annan statisk hosting kan du importera repot i Netlify eller Vercel och använda Node 22, `npm run build` och utdatakatalogen `dist`. Ingen omdirigering eller serverfunktion behövs. Vite använder relativa adresser för att stödja både egen domän och en sökväg under github.io. Använd HTTPS för PWA.

## Lägg till på hemskärmen

Öppna spelets publika länk. I Safari på iPhone väljer du Dela → Lägg till på hemskärmen. I Chrome på Android använder du webbläsarens meny för att installera eller lägga till på startskärmen. Låt första hämtningen slutföras med nätanslutning. Stäng äldre flikar med spelet och öppna igen för att växla till en ny cachad version.

## Nästa steg

- Provspela på riktiga iPhone- och Android-enheter. Kontrollera ljudfördröjning, två samtidiga fingrar, noternas läsbarhet, batteritid och start från hemskärmen. Lägg till kalibrering vid behov.
- Mät bildtakt på enklare telefoner innan geometrin förenklas. Pixelkvoten och 3D-ytans storlek är redan begränsade. Behåll originalarkivet om en lågpolygonvariant tas fram.
- Lägg till fler låtar och väljbara svårigheter. Fundera på poängavdrag vid upprepat tryckande utan noter.
- Om en framtida version ska ha separata knä- och fotsteg krävs en annan modelluppdelning eller rigg.
