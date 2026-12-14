# Obsidian DataviewJS Project Dashboard

Una plancia interattiva per gestire progetti, clienti e attività (task) direttamente in **Obsidian** tramite **DataviewJS**, pensata per offrire un'alternativa leggera e personalizzabile ai plugin di project management.

## Funzionalità principali

* **KPI in tempo reale:** Riepilogo di progetti attivi/totali, attività aperte, completate e percentuale globale di avanzamento.
* **Filtri rapidi e ricerca istantanea:** Filtro per stato (*Tutti*, *Solo attivi*, *In corso*, *Da iniziare*, *In pausa*, *Completati*), menu a tendina per cliente e ricerca full-text su nome progetto, cliente, branch Git e testo/sezioni dei task.
* **Doppia visualizzazione:** Switch rapido tra vista **Tile** (griglia adattiva) e vista **100%** (schede a larghezza piena), con persistenza della scelta in `localStorage`.
* **Gestione task inline:** Espansione delle attività rimanenti raggruppate per intestazione (`##`), con spunta diretta della checkbox che aggiorna il file Markdown sottostante.
* **Creazione guidata nuovo progetto:** Modale integrata (`+ Nuovo Progetto`) con generazione automatica dello slug del branch Git e creazione automatica delle sottocartelle cliente nel vault.

---

## Requisiti

1. [Obsidian](https://obsidian.md/) (desktop o mobile).
2. Plugin community **Dataview** installato e abilitato.
3. Nelle impostazioni di Dataview, abilitare **Enable JavaScript Queries** (`Impostazioni → Dataview → Enable JavaScript Queries`).

---

## Installazione

1. Scarica o clona questo repository.
2. Copia la cartella `project-dashboard` (contenente `view.js` e `view.css`) all'interno del tuo vault Obsidian, ad esempio in una cartella dedicata agli script (`_scripts/project-dashboard/`):

   ```text
   IlTuoVault/
   └── _scripts/
       └── project-dashboard/
           ├── view.js
           └── view.css
