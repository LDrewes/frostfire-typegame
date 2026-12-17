# Frostfire: The Christmas Games

Frostfire is een Nederlandstalig browserspel waarmee je blind leert typen: typen zonder naar je toetsenbord te kijken. Het Winterhart is gestolen. Samen met Vonk het hondje reis je door vijf winterwerelden, van het bevroren dorp tot het grote kerstfestival. Door de letters en woorden op je scherm te typen, speel je missies uit en kom je verder in het verhaal.

![Een besneeuwd dorp met kerstlichtjes en noorderlicht](./public/assets/village.jpg)

*In het bevroren dorp begint je avontuur.*

- **Avontuur:** oefen stap voor stap nieuwe toetsen. Het toetsenbord op het scherm laat zien welke vinger bij welke toets hoort.
- **Tempo:** typ korte verhalen en ontdek hoeveel woorden je per minuut typt en hoe nauwkeurig je bent. Je kunt je eigen scores terugzien en vergelijken met andere spelers op dezelfde installatie.
- **Dagbonus:** haal een level of rond een tempochallenge af en klik op het cadeau-icoon (🎁). Elk profiel kan één cadeau per dag ophalen, bijvoorbeeld een sjaal voor Vonk. Een nieuwe dag begint om middernacht Nederlandse tijd. Je krijgt eerst spullen die je nog niet hebt. Via **Uitrusting** kun je kiezen wat Vonk draagt.

## Het spel op je eigen computer installeren

Je hebt een computer met een toetsenbord, een recente browser en internet voor de installatie nodig. Je hoeft geen code te schrijven of een account voor het spel aan te maken.

1. **Installeer Node.js.** Download de aanbevolen **LTS-versie** van [nodejs.org](https://nodejs.org/en/download) en volg het installatieprogramma. Frostfire heeft versie **22.13 of nieuwer** nodig. Met de installer krijg je ook `npm`, het programma dat de benodigde onderdelen van het spel downloadt.
2. **Download het spel.** Open [Frostfire op GitHub](https://github.com/LDrewes/frostfire-typegame), klik op **Code → Download ZIP** en pak het ZIP-bestand uit. Zie je de downloadknop niet omdat je geen toegang hebt? Vraag de eigenaar om toegang of om een ZIP-bestand. Heb je de projectmap al, dan kun je deze stap overslaan.
3. **Open een terminal in de projectmap.** Dat is de map waar `package.json` in staat. Een terminal is een venster waarin je opdrachten typt. Op Windows kun je in Verkenner met de rechtermuisknop in de map klikken en **Openen in Terminal** kiezen. Op Mac open je **Terminal**, typ je `cd` gevolgd door een spatie, sleep je de projectmap vanuit Finder naar het venster en druk je op Enter.
4. **Installeer de spelonderdelen.** Plak deze opdracht in de terminal, druk op Enter en wacht tot je weer een opdracht kunt typen:

   ```sh
   npm ci
   ```

5. **Start het spel.** Voer in hetzelfde venster deze opdracht uit:

   ```sh
   npm run dev
   ```

6. **Ga naar [http://127.0.0.1:3000](http://127.0.0.1:3000).** Verschijnt er bij **Local** in de terminal een ander adres? Gebruik dan dat adres. Vul je naam of bijnaam in en klik op **Start avontuur**. Willen meerdere mensen op deze computer spelen? Via **Spelers** maak je aparte profielen aan. De knop kan ook de naam van de huidige speler tonen.

Laat de terminal open zolang je speelt. Stoppen kan met **Ctrl+C** in de terminal. Wil je later verder spelen? Open opnieuw een terminal in de projectmap en voer alleen `npm run dev` uit.

**Lukt het niet?** Als `npm` niet wordt herkend, sluit de terminal en open hem opnieuw nadat je Node.js hebt geïnstalleerd. Krijg je een foutmelding over `package.json`, controleer dan of je in de juiste map zit. Open het spel altijd via het adres uit de terminal: dubbelklikken op `index.html` opent alleen de exportpagina van de oude versie.

## Waar blijft je voortgang?

Frostfire bewaart je profielen, voortgang, instellingen, temposcores en cadeaus op je computer, niet in je browser. Met de standaardinstellingen staan ze in `data/frostfire.sqlite` in de projectmap. Daar hoef je zelf niets voor in te stellen. Verwijder de map `data` niet als je je voortgang wilt houden. De standaardstartopdracht maakt het spel alleen bereikbaar op de computer waarop je het start.

### Voortgang uit de oude versie meenemen

1. Open [de oude spelpagina](./index.html) rechtstreeks als lokaal bestand, op dezelfde locatie en in dezelfde browser waarin je de oude versie speelde.
2. Klik op **Exporteer oude profielen**. Je krijgt een bestand met de naam `frostfire-profielen.json`.
3. Open de nieuwe versie via het adres in de terminal. Kies **Spelers → Voortgang uit de oude game importeren** en selecteer het bestand. De oude profielen worden toegevoegd zonder je huidige profielen te overschrijven.

## De wereldkaart

![Kaart met het bevroren dorp, het noorderlichtbos, de ijsgrotten, het winterstadion en het kerstfestival](./public/assets/winter-map.jpg)

*In het spel zie je via **Wereldkaart** welke gebieden je al hebt vrijgespeeld.*

## Voor ontwikkelaars

Next.js serveert het spel en de routes voor profielen, dagbonussen en temporesultaten. De opslag gebruikt SQLite via Node.js; met `FROSTFIRE_DB_PATH` kun je een ander databasepad instellen. Voor een productiebuild gebruik je `npm run build` en daarna `npm start`. Met `npm test` draai je de databasetests.
