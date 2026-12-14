# Obsidian DataviewJS Project Dashboard

Una plancia interattiva per gestire progetti, clienti e attività (task) direttamente in **Obsidian** tramite **DataviewJS**, pensata per offrire un'alternativa leggera e personalizzabile ai plugin di project management.

<img width="1406" height="1074" alt="Screenshot 2026-12-14 alle 18 02 45" src="https://github.com/user-attachments/assets/aabac9bc-dc9d-4292-9881-e44d00921ff4" />

## Funzionalità principali

- **KPI in tempo reale:** Riepilogo di progetti attivi/totali, attività aperte, completate e percentuale globale di avanzamento.
- **Filtri rapidi e ricerca istantanea:** Filtro per stato (*Tutti*, *Solo attivi*, *In corso*, *Da iniziare*, *In pausa*, *Completati*), menu a tendina per cliente e ricerca full-text su nome progetto, cliente, branch Git e testo/sezioni dei task.
- **Doppia visualizzazione:** Switch rapido tra vista **Tile** (griglia adattiva) e vista **100%** (schede a larghezza piena), con persistenza della scelta in `localStorage`.
- **Gestione task inline:** Espansione delle attività rimanenti raggruppate per intestazione (`##`), con spunta diretta della checkbox che aggiorna il file Markdown sottostante.

- **Creazione guidata nuovo progetto:** Modale integrata (`+ Nuovo Progetto`) con generazione automatica dello slug del branch Git e creazione automatica delle sottocartelle cliente nel vault.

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
   ```

3. Crea una nuova nota nel vault (es. `Dashboard Progetti.md`) e inserisci il seguente blocco di codice:

   ````markdown
   ```dataviewjs
   await dv.view("_scripts/project-dashboard")
   ```
   ````

4. Passa alla modalità **Lettura** (*Reading View*) o **Live Preview** per visualizzare la plancia.

---

## Configurazione

Puoi personalizzare il comportamento della dashboard senza modificare `view.js`, passando un oggetto di opzioni come secondo argomento a `dv.view()`:

````markdown
```dataviewjs
await dv.view("_scripts/project-dashboard", {
  sourceQuery: '"Projects"',
  baseClientFolder: "Projects/Clients",
  defaultStatus: "OPEN",
  defaultLayout: "tile",
  showGitBranch: true,
  locale: "it",
  dateFormat: "dd/MM/yyyy",
  newProjectSections: ["Analisi", "Sviluppo", "Test e Rilascio"]
})
```
````

### Parametri disponibili

| Parametro | Tipo | Default | Descrizione |
| :--- | :--- | :--- | :--- |
| `sourceQuery` | `string` | `'""'` | Query sorgente Dataview per limitare la ricerca (es. `'"Progetti"'` o `'#progetto'`). |
| `isProjectPage` | `function` | `(p) => p["pm-project"] === true \|\| p.type === "project"` | Funzione predicato per identificare quali note vengono trattate come progetti. |
| `baseClientFolder` | `string` | `"Projects/Clients"` | Cartella radice in cui vengono create le nuove note progetto e le sottocartelle cliente. |
| `defaultStatus` | `string` | `"OPEN"` | Filtro stato attivo all'apertura (`"ALL"`, `"OPEN"`, `"in-progress"`, `"planning"`, `"on-hold"`, `"completed"`). |
| `defaultLayout` | `string` | `"tile"` | Layout iniziale (`"tile"` oppure `"wide"`). |
| `showGitBranch` | `boolean` | `true` | Mostra o nasconde il badge del branch Git sulle schede e il relativo campo nella modale di creazione. |
| `locale` | `string` | `"it"` | Codice lingua per l'ordinamento alfabetico. |
| `dateFormat` | `string` | `"dd/MM/yyyy"` | Formato Luxon utilizzato per visualizzare le scadenze (`due`). |
| `newProjectSections` | `string[]` | `["Analisi", "Sviluppo", "Test e Rilascio"]` | Intestazioni H2 generate automaticamente nelle nuove note create tramite `+ Nuovo Progetto`. |
| `statuses` | `object` | *Vedi `view.js`* | Mappa personalizzabile di etichette, colori e ordine degli stati. |
| `priorities` | `object` | *Vedi `view.js`* | Mappa personalizzabile di etichette, icone e ordine delle priorità. |

---

## Struttura della nota progetto (Frontmatter)

Per essere rilevata dalla dashboard, una nota deve avere `type: project` (oppure `pm-project: true`) nel frontmatter YAML. I task vengono letti automaticamente da qualsiasi elenco puntato con checkbox (`- [ ]`) presente nel corpo della nota.

```markdown
---
type: project
status: in-progress
priority: high
customer: "[[Acme Corp]]"
due: 2026-12-31
branch: "feature/portale-clienti"
---

## Analisi
- [x] Raccolta requisiti con il cliente
- [ ] Definizione schema database

## Sviluppo
- [ ] Implementazione autenticazione
- [ ] Creazione dashboard riepilogativa

## Test e Rilascio
- [ ] Collaudo in ambiente di staging
```

### Valori supportati nel Frontmatter

- **`status`:**
  - `in-progress` (alias: `active`) → *In corso*
  - `planning` (alias: `todo`, `not-started`) → *Da iniziare*
  - `on-hold` (alias: `paused`) → *In pausa*
  - `completed` (alias: `done`) → *Completato*
- **`priority` (opzionale):** `urgent`, `high`, `medium`, `low`
- **`customer` / `client` (opzionale):** Testo semplice (`"Acme Corp"`) oppure wikilink (`"[[Acme Corp]]"`)
- **`due` (opzionale, alias `due-date`, `due_date`, `deadline`):** Data in formato ISO `YYYY-MM-DD` (evidenziata in rosso se scaduta)
- **`branch` (opzionale):** Nome del branch Git associato al progetto

---

## Personalizzazione grafica

Tutti gli stili sono isolati in `view.css` sotto il selettore radice `.plancia-dotpm` e utilizzano le variabili CSS native di Obsidian (`--background-primary`, `--background-secondary`, `--interactive-accent`, `--text-normal`, ecc.), adattandosi automaticamente al tema chiaro o scuro in uso.

---

## Licenza

MIT
