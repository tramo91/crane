# Crane · CLAUDE.md

Questo file è il brief del progetto (sotto, "Brief originale") più le regole tecniche verificate sul codice. Leggi anche `AGENTS.md` (skill OpenUI per agenti).

## Regole di lavoro

- Track **Application** del buildathon OpenUI. Giudicata su: 1. utilità, 2. aderenza dell'interfaccia ("ogni risposta è lo schermo giusto, non una chat con qualche componente"), 3. cura UX. "Tocchi e clic, non solo testo".
- Interfaccia in **inglese** (giuria internazionale). Il modello capisce l'italiano.
- Evento, arena e brand sono **inventati**: Festival Lumen, Arena Dorsale. Nessun nome o logo di biglietterie reali.
- **Mai chiavi nella repo.** `THESYS_API_KEY` sta solo in `.env.local` (ignorato da git). `.env.example` contiene solo i nomi.
- Un componente per volta, provato con una risposta vera del modello e con `evals/prompts.md` prima di passare al successivo.
- Non costruire ciò che è in "Cosa non si costruisce" qui sotto.

## Come funziona (stato attuale)

- Creato con `npx @openuidev/cli@0.6.4 create --name crane --backend-framework vercel-ai-sdk` (template OpenUI Cloud), poi la chat standard è stata sostituita da una cornice telefono custom (`src/components/crane/Crane.tsx`).
- Modello: OpenUI Cloud Gateway (`https://api.thesys.dev/v1`), piano Free. Modello di default `google/gemini-4-hydrogen-free`, cambiabile con `CRANE_MODEL`.
- `src/lib/library.tsx`: libreria (`createLibrary`), root `Sheet`, 12 componenti: `Sheet`, `Say`, `Button` più i 9 di Crane (`TicketStub`, `PartyPicker`, `BudgetRange`, `PriorityRank`, `TicketDecoder`, `SeatMap`, `FallbackLadder`, `WishCard`, `TurnReveal`). Le viste stanno in `src/components/crane/Moments.tsx` (+ `ArenaMap.tsx`, `TicketStub.tsx`) e usano le classi documentate in cima a `globals.css`.
- `npm run generate` scrive `src/generated/spec.json` (parte da sola prima di `npm run dev`). Rilancialo dopo ogni modifica alla libreria o a `promptOptions`. `npm run check:examples` controlla che ogni esempio si analizzi senza errori.
- Attenzione: `reactive(schema)` va applicato per ultimo. `reactive(z.string()).describe(...)` perde il segno reattivo (il `$variable` non si aggiorna più); si scrive `reactive(z.string().describe(...))`.
- In modalità cloud il prompt accetta solo `preamble`, `additionalRules`, `examples`: i tool e il flusso dei cinque momenti sono descritti in `additionalRules`, con un esempio per momento in `examples`.
- Dati: `src/lib/catalog.ts` (evento, sei tipologie, geometria dell'arena, conteggio persone da "2 adults" + "+ child") e `src/lib/sim.ts` (coda con orologio accelerato `CRANE_QUEUE_SPEED`, disponibilità, desiderio salvato, posti tenuti 8 minuti). Tool in `src/app/api/tools/[name]/route.ts`: `queue_position`, `ticket_types`, `inventory`, `save_wish`, `get_wish`, `turn_result`, `take_seats` (più `demo_skip`, `demo_reset`). La Tribuna Gold si esaurisce quando arriva il turno (scritto apposta per la scena A barrato, B acceso).
- `src/lib/tool-provider.ts` passa i tool al `Renderer` aggiungendo il `sessionId`; `save_wish` salva anche in `localStorage`, `get_wish` lo rilegge: il desiderio resta per il prossimo drop.
- `Crane.tsx`: controlla la coda ogni 3 s. Al turno fa partire il cronometro (`src/lib/turn-clock.ts`), se l'utente stava scrivendo o arrivava una risposta mostra il lembo corallo `.interrupt`, e manda al modello un messaggio nascosto "It's my turn now. What I told you so far: {…}" con i valori dei controlli (raccolti con `onStateUpdate`/`onParseResult` di ogni foglio). Il modello risponde con `TurnReveal`, che mostra "From your turn to your seats: N s".
- Ogni `@ToAssistant` arriva a `onAction` con il contesto e lo stato dei `$variable`: il testo visibile resta corto, il modello riceve anche "(Current choices: {…})".
- Al ritorno con un desiderio salvato il primo messaggio nascosto è "I'm back for a new drop. My saved wish: {…}" e il modello mostra biglietto + `WishCard`.
- Sintassi verificata: `Query("tool", {args}, {default}, secondiRefresh)`; `Mutation("tool", {args})` parte solo con `@Run(...)`; `@ToAssistant("...", {contesto})` arriva a `onAction` come `continue_conversation` con `params.context`.
- Comandi demo nascosti: `Shift+Alt+S` porta a 40 posti dal turno (circa 2 s), `Shift+Alt+R` azzera la coda e i posti tenuti (il desiderio salvato resta).
- **Dentro la gru (concept di Tramo, 14 dicembre).** Lo schermo È la gru: ogni risposta del modello vive dentro uno spicchio triangolare di carta (`Facet` in `Crane.tsx`) che si apre a cerniera dalla piega; gli spicchi già piegati e quelli che verranno sono i cunei del ventaglio (`Fan.tsx`) attorno allo stesso apice. Cinque spicchi: 1 Where (mappa), 2 Who (persone), 3 Budget, 4 Plan, 5 Seats. La risposta va nello spicchio dei **componenti che usa** (`facetOf` in `Crane.tsx`: `TurnReveal` → 5, `FallbackLadder`/`WishCard` → 4, `PartyPicker` → 2, `BudgetRange`/`PriorityRank` → 3, `TicketDecoder`/`SeatMap` → 1; solo testo → resta dov'è). Risposta in arrivo = lo spicchio successivo socchiuso (`data-state="ajar"`), niente spinner. La domanda (`Say(..., "lead")`) è letta dal sorgente OpenUI e messa sul lembo (`.lid`); l'unica azione primaria è la punta corallo dello spicchio (`.actions--tip`). Il contenuto è adattato al triangolo da `Facet` (max-width per blocco secondo la larghezza della carta a quell'altezza); se non ci sta, lo spicchio si apre più largo (`data-roomy`) e scorre. Tutti i `Renderer` restano montati: toccando un cuneo piegato lo si riapre con i controlli com'erano. Geometria in `geometry.ts`. Il numero in coda sta nella testata (dal polling), non nelle risposte. Inizio: la gru vista da fuori, poi ci si vola dentro. Fine: quando `take_seats` riesce `TurnRevealView` lancia `crane:taken`, tutto si richiude, la gru si ricompone e si infila nel biglietto Festival Lumen (`Finale.tsx`), resta la conferma. Con `prefers-reduced-motion` tutto è immediato.
- `/preview` (solo in sviluppo) disegna tutti gli esempi di `promptOptions` con il Renderer e i tool veri, senza chiamare il modello, e registra le azioni in fondo alla pagina.

## Stile attuale: B · Kami (sostituisce la sezione "Stile: origami di carta" del brief)

Scelta dopo aver scartato il rosa pastello e il grafite/cobalto "brutalista". Le tre direzioni (A Sumi, B Kami, C Yoru) sono in `src/app/directions` (`/directions?d=A|B|C`).
- Un pacco di carta da origami: colore fuori (teal, zafferano, indaco, menta, notte), bianco dentro, rovescio bianco alle pieghe, ombre nette mai sfocate, angoli vivi. Corallo solo per l'azione e per ciò che è tuo. Bricolage Grotesque.
- **Tutto il tema è in `src/app/theme.css`** (carte per spicchio `--paper-N`, inchiostri, font, grana, ombre, colori della gru e della mappa). `globals.css` e i componenti leggono solo quei token. Per passare ad A o C: nuovo blocco `[data-theme]` in `theme.css`, font in `layout.tsx`, `data-theme` su `<html>`; il ventaglio con l'apice in alto di A/C è geometria (`geometry.ts`), non un token.
- Tutte le classi sono documentate in cima a `src/app/globals.css`.
- Le persone sono figure di carta piegata (`Figures.tsx`), la gru è `KamiCrane.tsx`.

---

# Brief originale


# Crane: la coda che lavora per te

Strappi il biglietto, sei il numero 4.812. Mentre aspetti pieghi il tuo desiderio insieme all'AI: quanti siete, quanto spendi, cosa vuoi vedere, cosa accetti come piano B. Al tuo turno la carta si apre e ti mostra solo i posti che vanno bene per te.

**Verdetto.** Il concept è adatto al tema (ogni risposta dell'AI è una vera interfaccia: mappa, cursore, scala di piani B) e si costruisce da soli in 8 giorni se si tiene una sola scena e un solo evento finto. Il punto debole per la giuria è "app che la gente riusa": va mostrato che il desiderio resta salvato per il prossimo drop.

- Track: **Application** (utilità, aderenza dell'interfaccia, cura UX, voti da 1 a 5).
- Da fare subito: progetto creato con la CLI di OpenUI e un componente custom che riceve dati live entro stasera.
- Invio **venerdì 18 dicembre**: si chiude il 20, la classifica è visibile e i voti presi presto ne portano altri.

## Revisione del 12 dicembre: design e cofounder

Il concept regge. Le modifiche qui sotto sono già riportate nelle sezioni del brief.

Design e UX · 6,5 su 10

### Bello, ma mancano stati e azioni primarie

1\. Ogni turno dell'AI deve avere una sola azione primaria ("Va bene così"): nel momento due c'erano tre controlli e nessun pulsante.

2\. Manca lo stato più importante: il turno arriva mentre stai ancora rispondendo. Va progettato come interruzione che usa il desiderio parziale.

3\. Origami solo nei tre momenti di emozione. Dentro un turno i controlli sono piatti su un solo foglio, mai fogli dentro fogli.

4\. Sotto scadenza, metafora più letterale: la mappa si apre come un foglio piegato a fisarmonica, non come una gru che si trasforma in mappa.

5\. Priorità a tocchi in ordine, non a trascinamento: costa meno e funziona meglio sul telefono.

Cofounder · il collo di bottiglia sono i voti

### Vince chi si fa guardare per 3 secondi

1\. Il video parte con 2 secondi dell'apertura della mappa, poi il dolore. Sei secondi di grigio all'inizio, muti nel feed di X, fanno scorrere via.

2\. Una metrica da mostrare a schermo: "dal tuo turno ai posti: 9 s". È la prova di utilità che la giuria può citare.

3\. Invio il 18, non il 19: la classifica è visibile e i voti presi presto portano altri voti. Lista di 30 persone a cui chiedere il voto di persona, con il link per provarla.

4\. Soglia: se il 20 sera i voti sono sotto 50, niente altro tempo sulla promozione e si torna su Moor.

## Il problema e l'idea

Oggi

### Entri e vai per tentativi

Dopo la coda vedi una lista di tipologie che non capisci ("Tribuna Gold numerata", "Parterre B"), non sai dove sono né cosa vedrai, e metà sono "non disponibile". Provi, torni indietro, riprovi, mentre il tempo della sessione scade.

Con Crane

### Decidi mentre aspetti

La coda diventa tempo utile. L'AI ti chiede cosa vuoi con interfacce, non con domande a muro di testo, e costruisce con te un piano A, B e C. Al tuo turno vedi subito il piano migliore ancora disponibile, sulla mappa, con il prezzo totale.

Perché OpenUI

### Ogni risposta è uno strumento

Budget diventa un cursore, "dove" diventa una mappa a pop-up, "chi viene" diventa un selettore di persone. La posizione in coda si aggiorna da sola con una Query che si rinnova ogni pochi secondi, che è proprio una funzione documentata di OpenUI Lang.

### Nome

**Crane**Consigliato. La gru di carta: in Giappone se ne piegano mille per esprimere un desiderio. Aspettare piegando un desiderio è tutto il concept in una parola, ed è leggibile in inglese dalla giuria.

**Numerino**Il bigliettino del banco salumi. Molto italiano e simpatico, ma intraducibile per una giuria internazionale.

**Stub**La matrice del biglietto. Corto e chiaro, ma generico e senza il mondo origami.

**Kami**"Carta" in giapponese. Bello, ma il nome è già usato da un'app nota di annotazione PDF.

Evento, arena e brand sono inventati (Festival Lumen, Arena Dorsale). Nessun nome o logo di biglietterie reali nel prodotto, nel video o nel post. Prima dell'invio fare una ricerca rapida che nessun progetto OpenUI usi già "Crane".

## Cinque momenti, cinque interfacce generate

Le schermate sono i mockup da costruire. Il testo dell'utente è libero: è il modello a scegliere quale componente rispondere.

Momento uno · lo strappo

### Il biglietto della coda

Entri nella coda dell'evento e un biglietto di carta si stacca con un piccolo strappo animato. Il numero scende in tempo reale. Sotto, una sola domanda: "Mentre aspetti, cosa vorresti?".

Componente TicketStub alimentato da Query("queue_position", ..., 5): l'aggiornamento ogni 5 secondi lo fa il renderer, senza richiamare il modello.

Festival Lumen · sab 14 giugno

N° 4.812

davanti a te 4.811~14 min

strappa

Mentre aspetti, cosa vorresti?

Momento due · il desiderio

### Parli, l'AI risponde con controlli

Scrivi come parleresti a un amico. L'AI non fa cinque domande in fila: genera in un colpo solo i controlli che mancano, già precompilati con ciò che hai detto. Ogni risposta aggiunge una piega alla gru.

PartyPicker, BudgetRange e PriorityRank sono componenti custom; i valori vivono in variabili \$ che restano sincronizzate.

Siamo in 2, massimo 90 € a testa, vogliamo vedere bene il palco e stare vicini

Chi viene

2 adulti+ bambino+ sedia a rotelle

Budget a persona

40 €**fino a 90 €**150 €

Cosa conta di più (tocca in ordine)

1 vista sul palco2 viciniprezzouscita veloce

Va bene così

Momento tre · il decoder

### Tipologie spiegate prima di entrare

"Cos'è la Tribuna Gold?" La risposta è una tabella con posizione, vista, copertura e prezzo, e il settore si accende sulla mappa. È la risposta diretta al dolore di oggi: tipologie opache.

TicketDecoder con dati presi da Query("ticket_types"); la mappa SeatMap riceve il settore evidenziato.

Tipologie per te (2 × max 90 €)

| Tipo             | Dove                      | Vista    | €   |
|------------------|---------------------------|----------|-----|
| Parterre B       | In piedi, dietro il mixer | Media    | 69  |
| Tribuna Gold     | Settore C, file 4–12      | Frontale | 89  |
| Tribuna Laterale | Settore E, coperta        | Di lato  | 59  |

Momento quattro · i piani B

### La scala dei compromessi

L'AI propone un piano A e due ripieghi, e ti chiede di confermarli adesso, a mente fredda. Se al tuo turno il piano A è finito, passi al B senza ricominciare da capo.

FallbackLadder: riordinabile; "conferma" esegue una Mutation che salva il desiderio (e lo tiene per il prossimo drop).

Il tuo piano

*A*Tribuna Gold, 2 vicini, ≤ 89 €

*B*Tribuna Laterale coperta, 2 vicini, ≤ 59 €

*C*Parterre B, in piedi, 69 €

Se nessuno è disponibile

Avvisami al prossimo dropAccetto posti separati

Momento cinque · l'apertura

### È il tuo turno: la carta si apre

La gru si dispiega e diventa una mappa a pop-up dell'arena. Il piano A risulta esaurito e viene barrato in diretta, il B si accende in rosso con i due posti, la vista dal posto e un timer di 8 minuti. Un tocco per comprare (finto, nessun pagamento).

Il cambio di stato è guidato dai dati: Query("inventory") passa a "esaurito" e il renderer mostra il ripiego già deciso.

PALCO

*A*Tribuna Gold · esaurita

*B*Settore E, fila 7, posti 14–15 · 118 € totali

**Posti tenuti per te 7:42**Prendo

Stato critico · l'interruzione

### Il turno arriva mentre stai ancora rispondendo

Succederà spesso. Un foglio rosso scende dall'alto: "È il tuo turno. Cerco con quello che mi hai detto finora". Usa il desiderio parziale (persone e budget bastano) e passa all'apertura. Niente perdita di dati, nessuna domanda in più.

Altri stati da progettare: risposta in arrivo (foglio vuoto che si riempie, niente spinner), errore del modello (riprova con un tocco, i controlli già compilati restano), niente disponibile per A, B e C (avviso al prossimo drop), timer dei posti scaduto.

**È il tuo turno**  
Cerco con quello che mi hai detto: 2 persone, fino a 90 €, vicini.

Cosa conta di più

1 vista sul palcoprezzo

Il momento "imprevisto" da mostrare in video: l'utente scrive "c'è anche mia nonna, cammina poco" e l'AI aggiunge un filtro di accessibilità e un posto vicino all'uscita. Senza questo, la giuria può pensare a un wizard già scritto.

## Come si costruisce con OpenUI

### Flusso

Libreria di componenti custom definita con Zod, da cui la CLI genera il system prompt. Il modello risponde in OpenUI Lang, il componente Renderer di @openuidev/react-lang la disegna in streaming. I dati (coda, tipologie, disponibilità) arrivano da tool locali passati al Renderer tramite toolProvider.

### Stack

Next.js creato con `npx @openuidev/cli@latest create`, @openuidev/react-lang e react-headless, un modello veloce via API (qualsiasi provider va bene per il bando), backend finto in memoria che simula coda e inventario con un orologio accelerato per la demo.

### Libreria, 9 componenti

TicketStub, PartyPicker, BudgetRange, PriorityRank, TicketDecoder, SeatMap, FallbackLadder, TurnReveal, WishCard. Più i componenti standard di testo e layout. Non di più: meno componenti, meno errori del modello.

### Esempio di risposta del modello

Sintassi presa dalla documentazione di OpenUI (una riga per istruzione, root per prima, argomenti in ordine di schema, Query con intervallo di aggiornamento, @ToAssistant, Mutation con @Run). I nomi dei componenti sono quelli di Crane, da definire.

Copia

```
root = Stack([stub, ask, party, budget, plan])
pos = Query("queue_position", {event: "lumen-14-06"}, {n: 4812, eta: 14}, 5)
stub = TicketStub("Festival Lumen", pos.n, pos.eta)
ask = TextContent("Ecco cosa ho capito. Sistema quello che non va.")
$people = "2"
$budget = 90
party = PartyPicker($people, ["2 adulti", "+ bambino", "+ sedia a rotelle"])
budget = BudgetRange($budget, 40, 150)
saveWish = Mutation("save_wish", {people: $people, budget: $budget})
plan = Button("Prepara il mio piano B", Action([@Run(saveWish), @ToAssistant("Costruisci la scala dei piani")]))
```

## Repo e avvio con Claude Code

Il bando chiede solo un link a una repo pubblica: nessuna struttura obbligatoria. Questa è quella consigliata, pensata perché Claude Code abbia tutto il contesto in un file e la giuria capisca il progetto in 30 secondi.

    crane/
      README.md          GIF dell'apertura, video, come avviarla, esempi di OpenUI Lang
      CLAUDE.md          brief, regole, componenti, cosa NON costruire
      app/
        page.tsx         cornice telefono + chat in coda
        api/chat/route.ts  chiamata al modello in streaming
      lib/
        library.ts       createLibrary con i 9 componenti
        prompt.ts        system prompt generato dalla libreria
        tools.ts         toolProvider: queue_position, ticket_types,
                         inventory, save_wish
        sim.ts           coda e inventario finti, orologio accelerato
      components/        TicketStub, PartyPicker, BudgetRange, PriorityRank,
                         TicketDecoder, SeatMap, FallbackLadder,
                         TurnReveal, WishCard
      styles/paper.css   carta, ombre, pieghe, palette
      public/crane/      6 stadi SVG della gru
      evals/prompts.md   10 richieste di prova e output attesi
      .env.example       solo il nome della chiave, mai la chiave

### Primo giorno in Claude Code

1\. `npx @openuidev/cli@latest create --name crane`

2\. `npx skills add thesysdev/skills --skill openui`: la skill ufficiale che insegna OpenUI all'agente.

3\. Salvare questa pagina come CLAUDE.md (o incollarne le sezioni Momenti, Build, Tagli).

4\. Primo prompt: "Crea TicketStub con Query queue_position aggiornata ogni 5 secondi, usando sim.ts; fermati quando lo vedo renderizzato da una risposta vera del modello."

5\. Un componente per volta, ognuno provato con i prompt di evals/ prima di passare al successivo.

Modello: il concorso non fornisce un'AI, va bene qualsiasi LLM. Consigliato: una tua chiave API di un modello veloce chiamata da app/api/chat/route.ts, chiave in .env.local fuori dalla repo. Alternativa gratuita: piano Free di OpenUI Cloud di Thesys (circa 100 chiamate al giorno con i modelli gratuiti, che possono usare i dati per l'addestramento; condizioni lette in una copia di ottobre, da ricontrollare). I 100 \$ di crediti del concorso arrivano solo dopo l'accettazione del progetto.

Repo pubblica con licenza MIT. Il README conta quasi quanto il video: i giudici aprono il link della repo.

## Stile: origami di carta, non l'app di sempre

### Materiale

Ogni turno dell'AI è un solo foglio di carta: angolo piegato, ombra netta e dura (niente sfocature). Dentro, i controlli sono piatti e calmi, mai fogli dentro fogli. Gru e biglietto hanno facce in tre toni con una sola direzione della luce, come un origami low-poly. Il fondo è indaco ai-zome, l'accento rosso vermiglio come un timbro hanko.

### Movimento

Tre animazioni e basta: lo strappo del biglietto, la piega (ogni risposta aggiunge una faccia alla gru, sei stadi disegnati in SVG, piccola in un angolo) e l'apertura finale: un foglio piegato a fisarmonica in tre pannelli che si distende e mostra la mappa vista dall'alto, appena inclinata. Trasformazioni 3D in CSS, 400–600 ms. Niente WebGL: costa troppi giorni.

### Tipografia

Shippori Mincho per numeri e titoli (il numero in coda grande come su un biglietto), Zen Kaku Gothic New per l'interfaccia. Entrambi gratuiti su Google Fonts. Questa pagina usa già palette e font proposti.

Limite da rispettare: lo stile deve far capire meglio, non decorare. La mappa a pop-up serve a vedere dove sei; se una piega non aggiunge chiarezza, si toglie.

## Video di 60 secondi

**0–2 s**

Gancio: il foglio che si apre sulla mappa con due posti rossi. Nessun testo.

**2–6 s**

Il dolore, in grigio. Lista di tipologie finte, "Non disponibile" ripetuto dodici volte, clic a vuoto. Testo: "Ticket queues today."

**6–13 s**

Suono di carta. Il biglietto si strappa: N° 4.812. Testo: "What if the wait did the work?"

**13–31 s**

Si scrive la frase dei due amici; in streaming compaiono cursore, persone e priorità; la gru prende pieghe; il numero scende. Poi il momento imprevisto della nonna.

**31–39 s**

"Cos'è la Tribuna Gold?" Si accende il settore sulla mappa. Si conferma la scala A, B, C.

**39–52 s**

"It's your turn." La gru si apre in mappa a pop-up, A viene barrato, B si accende, timer, "Prendo". Contatore a schermo: "From your turn to your seats: 9 s".

**52–60 s**

Nome Crane, una riga "Your wish, folded while you wait", "Built with OpenUI", link al repo.

Registrare dal vero (streaming compreso) e velocizzare le attese, senza montare risposte finte: la giuria valuta l'interfaccia reale. Sottotitoli in inglese, musica con licenza libera.

## Cosa non si costruisce

~~Pagamenti, account, login.~~ Il tasto "Prendo" mostra una conferma finta.

~~Inventario reale o scraping di siti di biglietteria.~~ Un solo evento finto, un'arena con 12 settori.

~~Coda reale.~~ Simulazione con orologio accelerato e un pulsante nascosto per arrivare al turno.

~~Gru in 3D vera.~~ Sei stadi SVG con facce piatte e transizioni CSS.

~~Voce, notifiche push, app nativa.~~ Web mobile, mostrata in una cornice di telefono su desktop.

~~Più lingue.~~ Interfaccia in inglese per la giuria; il modello capisce comunque l'italiano.

~~Più eventi e ricerca eventi.~~ Il prodotto parte quando sei già in coda.

~~Un renderer nuovo.~~ Si usa quello React esistente; la track Renderer è un'altra gara.

## Rischi e contromisure

**Il modello sbaglia la sintassi o i componenti**  
Componenti custom = più errori di formato.

Libreria piccola, descrizioni chiare negli schemi, 10 prompt di prova il giorno due. Il renderer tiene l'ultimo albero valido se una parte fallisce.

Alto

**Lo stile origami mangia i giorni**  
È la parte più divertente, quindi la più pericolosa.

Massimo due giorni (15 e 16). Se al 16 sera l'apertura non funziona, si passa a una dissolvenza piatta.

Alto

**Sembra un wizard già scritto**  
La giuria premia l'aderenza dell'interfaccia generata.

Nel video, una richiesta imprevista (la nonna) che produce un componente diverso. Nel README, due esempi di output diversi dallo stesso componente.

Medio

**"App che si riusa": punteggio basso sull'utilità**  
Si compra un concerto ogni tanto.

Il desiderio (WishCard) resta salvato e si riusa al prossimo drop o per un altro evento. Dirlo in una frase nel video.

Medio

**Latenza in video**  
Lo streaming lento appesantisce i 60 secondi.

Modello veloce, risposte brevi, montaggio che accelera solo le attese.

Basso

**Riferimenti a marchi reali**

Solo brand inventati. Nel post si parla di "ticket sites" in generale.

Basso

## Piano dal 12 al 20 dicembre

**Sab 12**Progetto creato con la CLI, lettura della documentazione, TicketStub con Query che si aggiorna. Nome deciso. Controllo: un componente custom disegnato da una risposta vera del modello.

**Dom 13**Libreria v1: PartyPicker, BudgetRange, PriorityRank, WishCard. Backend finto: coda, tipologie, inventario. System prompt generato.

**Lun 14**TicketDecoder, SeatMap (piatta), FallbackLadder con Mutation. Dieci prompt di prova, si corregge il prompt. Controllo: flusso completo brutto ma funzionante.

**Mar 15**Sistema visivo origami: carta, ombre, tipografia, gru in sei stadi.

**Mer 16**TurnReveal: apertura a pop-up, cambio da A a B, timer, "Prendo". Controllo: se l'apertura non regge, versione piatta.

**Gio 17**Stati (interruzione, errore, niente disponibile), il momento della nonna. Registrazione del video in serata. Prova con 3 persone senza spiegazioni: capiscono cosa fare entro 10 secondi?

**Ven 18**Montaggio, README con GIF, deploy del link da provare. Invio sul sito, post su X e LinkedIn con tag @openuidev, messaggi personali alle 30 persone della lista.

**Sab 19**Correzioni dai primi commenti (le modifiche sono ammesse fino al 20). Secondo post con la GIF dell'apertura.

**Dom 20**Solo margine. Sera: controllo della soglia di 50 voti, poi si chiude e si torna su Moor.

## Invio, voti e probabilità

### Cosa serve all'invio

Nome, descrizione in una riga, track Application, link al repo, video di circa un minuto, link facoltativo per provarla. Post pubblico su X o LinkedIn con tag a OpenUI, che deve restare online.

### Per i voti (Hottest Build)

Una GIF di 6 secondi dell'apertura della gru come contenuto del post: è il momento che si condivide. Link da provare in un clic. Un voto per persona: conta la rete che porti, non la qualità. I primi 150 progetti accettati ricevono 100 \$ di crediti OpenUI Cloud; aperto dall'8 dicembre, potrebbero essere già finiti.

### Una riga per l'invio

"Crane turns the ticket queue into useful time: tell the AI what you want while you wait, and when it's your turn the page unfolds to the best seats still left for you."

### Stime indicative, non scientifiche

Build accettata e consegnata

**~85%**

Vittoria track Application

**~5–10%**

Hottest Build

**~3–5%**

Ipotesi: non conosciamo il numero di partecipanti né il livello degli altri progetti. La stima su Hottest Build dipende quasi solo dalla rete di contatti che vota.

Fonti verificate il 12 dicembre 2026: [bando burnthechat.com](https://burnthechat.com), [repository OpenUI](https://github.com/thesysdev/openui), [interattività](https://www.openui.com/docs/openui-lang/interactivity) e [Query e Mutation](https://www.openui.com/docs/openui-lang/queries-mutations) della documentazione OpenUI. Evento, arena, prezzi e numeri in coda sono esempi inventati.
