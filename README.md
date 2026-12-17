# Frostfire: The Christmas Games

Start lokaal met Node.js 22.13 of nieuwer:

```sh
npm ci
npm run dev
```

Open [Frostfire op localhost](http://127.0.0.1:3000). Voor een productiebuild gebruik je `npm run build` en daarna `npm start`. Met `npm test` voer je de databasetests uit.

Next.js serveert de game en de Node.js-routes voor profielen en cadeaus. De database staat standaard in `data/frostfire.sqlite`. Gebruik `FROSTFIRE_DB_PATH` voor een ander pad. Profielen, instellingen, checkpoints en cadeaus worden bewaard in SQLite, niet in de browser. De meegeleverde startcommando’s luisteren op localhost; er is geen inlogscherm.

## Dagbonus

Via het cadeau-icoon kan elk profiel dagelijks één willekeurig cadeau ophalen, bijvoorbeeld een jas, een sjaal of het kerstpakje voor Vonk. Open je dagbonus nadat je die dag een level hebt gehaald of een tempochallenge hebt afgerond. Een nieuwe dag begint om middernacht in Nederland. Je krijgt eerst items die je nog niet hebt; zodra alles verzameld is, kan een item terugkomen. Je kunt cadeaus meteen aantrekken of later kiezen via **Uitrusting**.

## Bestaande voortgang meenemen

Open [de oude spelpagina](./index.html) rechtstreeks als lokaal bestand, op dezelfde locatie en in dezelfde browser waarin de oude game is gespeeld. Klik op **Exporteer oude profielen**. Open vervolgens de nieuwe game en selecteer het JSON-bestand via **Spelers → Voortgang uit de oude game importeren**. Geïmporteerde profielen krijgen een eigen plek en overschrijven geen bestaande profielen.
