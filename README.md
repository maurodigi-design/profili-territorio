# Profili e competenze per territorio

Dashboard Digivis su professioni CP2021 e competenze negli annunci di lavoro Indeed e LinkedIn,
filtrabile per regione e provincia. Dati del database del 2 novembre 2026.

## Contenuto

- `index.html` – la pagina
- `dash.js` – carica i dati, gestisce i filtri e comunica l'altezza a WordPress
- `data/` – un CSV compresso (.csv.gz) per l'Italia, uno per ogni regione (con le sue province) e alcuni file di servizio
- `fonts/`, `fonts.css` – carattere Crimson Text (licenza OFL, in `fonts/OFL.txt`)
- `vendor/d3.min.js` – libreria grafica d3 v7.9.0
- `vercel.json` – permette l'incorporamento solo da digivis.eu

## Pubblicazione su Vercel

Add New → Project → importa il repository → Framework Preset **Other**,
nessun comando di build e nessuna Output Directory → Deploy.

## Aggiornare i dati

Sostituisci i file in `data/` con quelli nuovi (stessi nomi, compressi in gzip) e fai il commit: Vercel ripubblica da solo.

## Filtri nell'indirizzo

`?regione=Lazio&provincia=Roma` apre la dashboard già filtrata.
