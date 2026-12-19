/**
 * Contenuti originali per la sezione "Studio" di Robottino Adult.
 * Proposta del 19 dicembre 2026 — dati puri, nessuna dipendenza.
 *
 * - Nessuna cronologia, nessun dato personale: solo contenuti statici.
 * - Storie e testi scritti da zero per questo progetto (nessuna opera protetta).
 * - Frasi brevi e punteggiatura semplice, pensate anche per la sintesi vocale.
 * - Fatti semplificati quando un dettaglio poteva essere incerto.
 */

export type EspressioneSuggerita =
  | "felice"
  | "calmo"
  | "sorpreso"
  | "ascolta"
  | "parla";

export type MovimentoSuggerito =
  | "saluta"
  | "balla"
  | "bravo"
  | "abbraccio"
  | "inchino";

export interface ParagrafoStoria {
  testo: string;
  espressione: EspressioneSuggerita;
  /** Movimento facoltativo: null quando è meglio restare fermi. */
  movimento: MovimentoSuggerito | null;
}

export interface Storia {
  id: string;
  titolo: string;
  tema: string;
  /** Durata stimata di lettura ad alta voce, in minuti. */
  durataStimataMinuti: number;
  paragrafi: ParagrafoStoria[];
  finaleAlternativo: string;
}

export interface DomandaVerifica {
  domanda: string;
  rispostaCorretta: string;
  spiegazione: string;
}

export interface ArgomentoStudio {
  id: string;
  titolo: string;
  categoria: string;
  spiegazione: string[];
  esempio: string;
  puntiChiave: [string, string, string];
  domandeVerifica: [DomandaVerifica, DomandaVerifica, DomandaVerifica];
}

export type DifficoltaQuiz = "facile" | "media";

export interface DomandaQuiz {
  id: string;
  categoria: string;
  difficolta: DifficoltaQuiz;
  domanda: string;
  opzioni: [string, string, string];
  /** Indice (0, 1 o 2) dell'opzione corretta dentro `opzioni`. */
  indiceRispostaCorretta: 0 | 1 | 2;
  spiegazione: string;
}

export interface Vocabolo {
  id: string;
  italiano: string;
  inglese: string;
  fraseEsempioItaliano: string;
  fraseEsempioInglese: string;
}

// ---------------------------------------------------------------------------
// 1) Raccontami una storia — storie brevi originali per adulti
// ---------------------------------------------------------------------------

export const storie: Storia[] = [
  {
    id: "storia-faro",
    titolo: "La luce che restava accesa",
    tema: "Costanza e piccoli gesti",
    durataStimataMinuti: 2,
    paragrafi: [
      {
        testo:
          "Per quarant'anni, ogni sera, Elio salì i novantadue gradini del faro. Non lo faceva per abitudine. Lo faceva perché sapeva che, da qualche parte nel buio, qualcuno cercava una direzione.",
        espressione: "calmo",
        movimento: null,
      },
      {
        testo:
          "Una notte di novembre il vento spense quasi tutto. Le onde colpivano le rocce e la pioggia entrava dalle fessure della porta. Elio strinse la lampada tra le mani e restò sveglio fino all'alba.",
        espressione: "parla",
        movimento: null,
      },
      {
        testo:
          "All'alba vide una piccola barca ferma vicino alla riva. Il pescatore gli fece un cenno con la mano. Non disse nulla, ma quel cenno bastava: la luce lo aveva guidato a casa.",
        espressione: "sorpreso",
        movimento: "saluta",
      },
      {
        testo:
          "Quando Elio andò in pensione, il faro diventò automatico. Lui però continuò a passeggiare fin là ogni sera, con un thermos di tè caldo e le mani in tasca.",
        espressione: "calmo",
        movimento: null,
      },
      {
        testo:
          "Un giorno una ragazza gli chiese perché tornasse ancora. Elio sorrise e rispose: perché alcune luci non servono solo a chi naviga. Servono anche a chi le ha accese.",
        espressione: "felice",
        movimento: "inchino",
      },
    ],
    finaleAlternativo:
      "Nel finale alternativo, la ragazza diventa la nuova guardiana del faro e Elio le consegna il suo vecchio quaderno dei venti.",
  },
  {
    id: "storia-forno",
    titolo: "Il pane delle cinque del mattino",
    tema: "Lavoro, memoria e comunità",
    durataStimataMinuti: 2,
    paragrafi: [
      {
        testo:
          "Il forno di Marta apriva alle cinque del mattino. A quell'ora la strada era vuota, ma il profumo del pane arrivava fino alle finestre del quartiere.",
        espressione: "calmo",
        movimento: null,
      },
      {
        testo:
          "Marta conosceva tutti. Sapeva chi voleva la crosta croccante, chi comprava per la madre e chi, il lunedì, aveva bisogno di una parola gentile più che del pane.",
        espressione: "parla",
        movimento: null,
      },
      {
        testo:
          "Un inverno, un guasto fermò il forno per tre giorni. La mattina dopo, davanti alla porta chiusa, Marta trovò sacchetti di farina lasciati dai vicini, con un biglietto: questa volta tocca a noi.",
        espressione: "sorpreso",
        movimento: "abbraccio",
      },
      {
        testo:
          "Quando il forno ripartì, Marta fece una pagnotta in più ogni giorno e la lasciò sul davanzale, senza nome. Chi ne aveva bisogno, la prendeva. Nessuno faceva domande.",
        espressione: "felice",
        movimento: null,
      },
      {
        testo:
          "Anni dopo, sua nipote le chiese il segreto del suo pane. Marta rise: acqua, farina, tempo. E qualcuno che ti aspetta, dall'altra parte della porta.",
        espressione: "felice",
        movimento: "bravo",
      },
    ],
    finaleAlternativo:
      "Nel finale alternativo, la nipote apre un piccolo forno nella stessa strada e tiene la pagnotta sul davanzale, come la nonna.",
  },
  {
    id: "storia-stazione",
    titolo: "Il giardino tra i binari",
    tema: "Attesa e nuovi inizi",
    durataStimataMinuti: 2,
    paragrafi: [
      {
        testo:
          "Bruno lavorava alla stazione da vent'anni. Conosceva gli orari a memoria e riconosceva i viaggiatori dal rumore dei passi.",
        espressione: "calmo",
        movimento: null,
      },
      {
        testo:
          "Tra il secondo e il terzo binario c'era una striscia di terra dimenticata. Una primavera, Bruno vi piantò dei semi di girasole, quasi per scherzo.",
        espressione: "parla",
        movimento: null,
      },
      {
        testo:
          "I girasoli crebbero alti e gialli. I viaggiatori cominciarono a fotografarli, e qualcuno lasciò una piccola annaffiatoio verde vicino alla panchina.",
        espressione: "sorpreso",
        movimento: null,
      },
      {
        testo:
          "Una sera, una donna che partiva per sempre gli disse: ogni volta che passo di qui, mi ricordo che anche nei luoghi di passaggio può crescere qualcosa.",
        espressione: "ascolta",
        movimento: null,
      },
      {
        testo:
          "Bruno non rispose subito. Guardò i girasoli voltati verso l'ultimo sole e pensò che, forse, anche lui poteva restare e fiorire nello stesso posto.",
        espressione: "felice",
        movimento: "inchino",
      },
    ],
    finaleAlternativo:
      "Nel finale alternativo, Bruno raccoglie i semi e li regala ai viaggiatori, così il giardino viaggia con loro in altre città.",
  },
  {
    id: "storia-violino",
    titolo: "Le mani del liutaio",
    tema: "Artigianato e pazienza",
    durataStimataMinuti: 2,
    paragrafi: [
      {
        testo:
          "Nella bottega di Aldo, il legno profumava di resina e di tempo. Ogni violino nasceva lentamente, una pialla dopo l'altra, senza fretta.",
        espressione: "calmo",
        movimento: null,
      },
      {
        testo:
          "Un giorno entrò una giovane musicista con lo strumento rotto e gli occhi lucidi. Aldo ascoltò il legno con le dita, come si ascolta una persona che non trova le parole.",
        espressione: "ascolta",
        movimento: null,
      },
      {
        testo:
          "Ci vorrà un mese, disse. Lei annuì. In quel mese passò ogni settimana, e Aldo le mostrò come una crepa, se curata bene, può diventare parte della voce.",
        espressione: "parla",
        movimento: null,
      },
      {
        testo:
          "Quando il violino suonò di nuovo, la bottega si riempì di un suono caldo e profondo. La musicista rise e pianse insieme, senza vergognarsene.",
        espressione: "sorpreso",
        movimento: "bravo",
      },
      {
        testo:
          "Aldo chiuse la bottega quella sera un po' più tardi del solito. Le sue mani tremavano appena, ma sapevano ancora riconoscere la strada giusta.",
        espressione: "felice",
        movimento: "inchino",
      },
    ],
    finaleAlternativo:
      "Nel finale alternativo, la musicista torna ogni anno a suonare in bottega, e Aldo lascia la porta aperta perché la strada possa ascoltare.",
  },
  {
    id: "storia-biblioteca",
    titolo: "La bibliotecaria della notte",
    tema: "Libri, solitudine e incontri",
    durataStimataMinuti: 2,
    paragrafi: [
      {
        testo:
          "La biblioteca chiudeva alle sette, ma per Sara il momento più bello cominciava dopo, quando rimetteva i libri al loro posto in silenzio.",
        espressione: "calmo",
        movimento: null,
      },
      {
        testo:
          "Ogni libro le raccontava qualcosa di chi lo aveva letto: una pagina piegata, un biglietto dimenticato, una sottolineatura timida a matita.",
        espressione: "parla",
        movimento: null,
      },
      {
        testo:
          "Una sera trovò, dentro un romanzo, un biglietto senza firma: grazie a chi lascia i libri in ordine, mi avete tenuto compagnia in un anno difficile.",
        espressione: "sorpreso",
        movimento: "abbraccio",
      },
      {
        testo:
          "Sara non seppe mai chi lo avesse scritto. Ma da quel giorno lasciò, in alcuni libri, una piccola frase gentile su un foglietto, senza firmarla.",
        espressione: "felice",
        movimento: null,
      },
      {
        testo:
          "Perché una biblioteca, pensava, non è solo un posto dove si prendono libri. È un posto dove le persone si parlano senza conoscersi.",
        espressione: "calmo",
        movimento: "inchino",
      },
    ],
    finaleAlternativo:
      "Nel finale alternativo, un lettore risponde al foglietto con un altro biglietto, e nasce una corrispondenza anonima tra gli scaffali.",
  },
  {
    id: "storia-rifugio",
    titolo: "Il rifugio sopra le nuvole",
    tema: "Montagna, fatica e gratitudine",
    durataStimataMinuti: 2,
    paragrafi: [
      {
        testo:
          "Il rifugio di Nina stava a duemila metri, dove l'aria è sottile e le nuvole, certe mattine, restano sotto la terrazza.",
        espressione: "calmo",
        movimento: null,
      },
      {
        testo:
          "Ogni giorno Nina accoglieva camminatori stanchi: chi aveva perso il sentiero, chi aveva vinto una paura, chi cercava solo una zuppa calda.",
        espressione: "parla",
        movimento: "saluta",
      },
      {
        testo:
          "Una sera arrivò un uomo anziano, lento ma sorridente. Disse che era salito per salutare la montagna della sua giovinezza, un'ultima volta.",
        espressione: "ascolta",
        movimento: null,
      },
      {
        testo:
          "Nina gli preparò la stanza con la finestra migliore. All'alba, l'uomo guardò il sole accendere le cime e restò in silenzio a lungo.",
        espressione: "calmo",
        movimento: null,
      },
      {
        testo:
          "Prima di scendere, lasciò sul registro una sola riga: la montagna non mi ha dato risposte, ma mi ha insegnato a fare domande migliori.",
        espressione: "felice",
        movimento: "inchino",
      },
    ],
    finaleAlternativo:
      "Nel finale alternativo, l'uomo torna l'estate dopo con la nipote, e Nina li accoglie con la stessa zuppa calda.",
  },
  {
    id: "storia-bicicletta",
    titolo: "La bicicletta rossa",
    tema: "Riparare invece di buttare",
    durataStimataMinuti: 2,
    paragrafi: [
      {
        testo:
          "La bicicletta rossa di Paolo aveva trent'anni, due ruote un po' storte e un campanello che suonava da solo nelle discese.",
        espressione: "felice",
        movimento: null,
      },
      {
        testo:
          "Gli amici gli dicevano di comprarne una nuova. Paolo scuoteva la testa: questa conosce la strada di casa meglio di me.",
        espressione: "parla",
        movimento: null,
      },
      {
        testo:
          "Un sabato, nel cortile, i bambini del palazzo gli chiesero di insegnargli a riparare una catena. Paolo tirò fuori gli attrezzi e la lezione durò tutto il pomeriggio.",
        espressione: "sorpreso",
        movimento: "bravo",
      },
      {
        testo:
          "Da quel giorno, il cortile diventò una piccola officina del sabato: si aggiustavano freni, si gonfiavano ruote e si raccontavano storie.",
        espressione: "felice",
        movimento: "balla",
      },
      {
        testo:
          "La bicicletta rossa continuò a cigolare, è vero. Ma quel cigolio, ormai, era il suono di un quartiere che aveva imparato a riparare le cose insieme.",
        espressione: "calmo",
        movimento: "abbraccio",
      },
    ],
    finaleAlternativo:
      "Nel finale alternativo, i bambini regalano a Paolo un campanello nuovo, e lui tiene quello vecchio appeso in officina come ricordo.",
  },
];

// ---------------------------------------------------------------------------
// 2) Aiutami a studiare — spiegazioni semplici con verifica gentile
// ---------------------------------------------------------------------------

export const argomentiStudio: ArgomentoStudio[] = [
  {
    id: "studio-sistema-solare",
    titolo: "Il sistema solare",
    categoria: "Scienze",
    spiegazione: [
      "Il sistema solare è l'insieme formato dal Sole e da tutto ciò che gli gira intorno: otto pianeti, le loro lune, asteroidi e comete.",
      "Il Sole è una stella: produce luce e calore e, con la sua gravità, tiene i pianeti in orbita. La Terra è il terzo pianeta dal Sole.",
      "I quattro pianeti più vicini al Sole (Mercurio, Venere, Terra e Marte) sono rocciosi. I quattro più lontani (Giove, Saturno, Urano e Nettuno) sono molto più grandi e fatti soprattutto di gas o ghiacci.",
    ],
    esempio:
      "Se il Sole fosse un pallone da spiaggia, la Terra sarebbe più piccola di una biglia e si troverebbe a molti metri di distanza: lo spazio è davvero enorme.",
    puntiChiave: [
      "Il Sole è una stella e sta al centro del sistema solare.",
      "I pianeti sono otto e girano intorno al Sole.",
      "La Terra è il terzo pianeta dal Sole.",
    ],
    domandeVerifica: [
      {
        domanda: "Quanti sono i pianeti del sistema solare?",
        rispostaCorretta: "Otto.",
        spiegazione:
          "Esatto: Mercurio, Venere, Terra, Marte, Giove, Saturno, Urano e Nettuno. Contarli in ordine aiuta a ricordarli.",
      },
      {
        domanda: "Il Sole è un pianeta o una stella?",
        rispostaCorretta: "Una stella.",
        spiegazione:
          "Giusto: il Sole produce luce propria, come le altre stelle. I pianeti, invece, riflettono la luce del Sole.",
      },
      {
        domanda: "Quale pianeta è il terzo dal Sole?",
        rispostaCorretta: "La Terra.",
        spiegazione:
          "Proprio così: prima Mercurio, poi Venere, poi la Terra, il pianeta dove viviamo.",
      },
    ],
  },
  {
    id: "studio-vulcani",
    titolo: "I vulcani",
    categoria: "Scienze della Terra",
    spiegazione: [
      "Sotto la crosta terrestre si trova roccia molto calda. Quando questa roccia è fusa e si trova sottoterra si chiama magma; quando esce in superficie si chiama lava.",
      "Un vulcano è un'apertura nella crosta terrestre da cui possono uscire lava, cenere e gas. Non tutti i vulcani eruttano spesso: alcuni restano quieti per molti anni.",
      "Le eruzioni possono essere pericolose, ma nel tempo la cenere vulcanica rende anche il terreno molto fertile. Per questo, vicino a molti vulcani, le persone coltivano da secoli.",
    ],
    esempio:
      "L'Etna, in Sicilia, è uno dei vulcani attivi più conosciuti d'Europa: le sue eruzioni vengono osservate e studiate costantemente dagli scienziati.",
    puntiChiave: [
      "Il magma è roccia fusa sottoterra; la lava è quella che esce.",
      "Da un vulcano possono uscire lava, cenere e gas.",
      "La cenere vulcanica, col tempo, rende il terreno fertile.",
    ],
    domandeVerifica: [
      {
        domanda: "Come si chiama la roccia fusa quando esce dal vulcano?",
        rispostaCorretta: "Lava.",
        spiegazione:
          "Bene: sottoterra si chiama magma, in superficie diventa lava. È lo stesso materiale, cambia il nome.",
      },
      {
        domanda: "Che cosa può uscire da un vulcano durante un'eruzione?",
        rispostaCorretta: "Lava, cenere e gas.",
        spiegazione:
          "Esatto: non esce solo lava. Anche cenere e gas fanno parte dell'eruzione.",
      },
      {
        domanda: "Perché vicino ai vulcani spesso si coltiva bene?",
        rispostaCorretta: "Perché la cenere vulcanica rende il terreno fertile.",
        spiegazione:
          "Giusto: con il tempo la cenere si mescola al suolo e lo arricchisce di sostanze utili alle piante.",
      },
    ],
  },
  {
    id: "studio-fotosintesi",
    titolo: "La fotosintesi",
    categoria: "Biologia",
    spiegazione: [
      "Le piante verdi si preparano il cibo da sole, con un processo chiamato fotosintesi. Per farlo usano la luce del sole, l'acqua assorbita dalle radici e l'anidride carbonica presa dall'aria.",
      "Il risultato è uno zucchero che nutre la pianta. Durante il processo, la pianta libera ossigeno nell'aria: è anche grazie alle piante se possiamo respirare.",
      "Il colore verde delle foglie viene dalla clorofilla, la sostanza che cattura la luce del sole e rende possibile la fotosintesi.",
    ],
    esempio:
      "Una pianta sul balcone, di giorno, usa la luce per crescere e libera ossigeno. Di notte, senza luce, la fotosintesi si ferma.",
    puntiChiave: [
      "La fotosintesi usa luce, acqua e anidride carbonica.",
      "La pianta produce zucchero per nutrirsi e libera ossigeno.",
      "La clorofilla è la sostanza verde che cattura la luce.",
    ],
    domandeVerifica: [
      {
        domanda: "Che cosa serve a una pianta per la fotosintesi?",
        rispostaCorretta: "Luce del sole, acqua e anidride carbonica.",
        spiegazione:
          "Perfetto: sono i tre ingredienti di base. Senza luce, il processo non avviene.",
      },
      {
        domanda: "Che cosa libera la pianta nell'aria durante la fotosintesi?",
        rispostaCorretta: "Ossigeno.",
        spiegazione:
          "Esatto: l'ossigeno è il gas che respiriamo. Le piante ci aiutano a produrlo.",
      },
      {
        domanda: "Come si chiama la sostanza verde delle foglie?",
        rispostaCorretta: "Clorofilla.",
        spiegazione:
          "Giusto: la clorofilla cattura la luce del sole e dà alle foglie il loro colore verde.",
      },
    ],
  },
  {
    id: "studio-frazioni",
    titolo: "Le frazioni",
    categoria: "Matematica",
    spiegazione: [
      "Una frazione indica una parte di un intero diviso in parti uguali. Si scrive con due numeri separati da una linea: per esempio, tre quarti si scrive 3/4.",
      "Il numero sotto la linea, il denominatore, dice in quante parti uguali è diviso l'intero. Il numero sopra, il numeratore, dice quante di quelle parti prendiamo.",
      "Se numeratore e denominatore sono uguali, la frazione vale un intero: 4/4 è tutto. Se il numeratore è più piccolo del denominatore, la frazione è minore di uno.",
    ],
    esempio:
      "Una pizza divisa in 4 fette uguali: se ne mangi 1, hai mangiato 1/4 della pizza. Se ne mangi 2, hai mangiato 2/4, cioè metà pizza.",
    puntiChiave: [
      "La frazione è una parte di un intero diviso in parti uguali.",
      "Il denominatore dice in quante parti è diviso l'intero.",
      "Il numeratore dice quante parti prendiamo.",
    ],
    domandeVerifica: [
      {
        domanda: "In 3/4, che cosa indica il numero 4?",
        rispostaCorretta: "Che l'intero è diviso in 4 parti uguali.",
        spiegazione:
          "Bene: il 4 è il denominatore e indica il numero totale delle parti uguali.",
      },
      {
        domanda: "Quanto vale la frazione 4/4?",
        rispostaCorretta: "Un intero.",
        spiegazione:
          "Esatto: se prendi tutte le parti, hai l'intero completo.",
      },
      {
        domanda: "Quale frazione è più grande: 1/2 o 1/4?",
        rispostaCorretta: "1/2, cioè metà.",
        spiegazione:
          "Giusto: dividere in 2 parti dà fette più grandi che dividere in 4. Più parti ci sono, più ogni parte è piccola.",
      },
    ],
  },
  {
    id: "studio-geografia-italia",
    titolo: "La geografia dell'Italia",
    categoria: "Geografia",
    spiegazione: [
      "L'Italia è una penisola nel mar Mediterraneo, con una forma che ricorda uno stivale. A nord è chiusa dalla catena delle Alpi, mentre gli Appennini la percorrono da nord a sud.",
      "Il fiume più lungo d'Italia è il Po, che attraversa la pianura Padana e sfocia nel mare Adriatico. Le isole più grandi sono la Sicilia e la Sardegna.",
      "La capitale è Roma. Tra le altre grandi città ci sono Milano, Napoli, Torino e Firenze, ognuna con la sua storia e le sue tradizioni.",
    ],
    esempio:
      "Guardando una cartina: le Alpi stanno in alto, a nord; la Sicilia è l'isola in basso, vicino alla punta dello stivale; la Sardegna è l'isola a ovest, nel mar Tirreno.",
    puntiChiave: [
      "L'Italia è una penisola a forma di stivale nel Mediterraneo.",
      "Il Po è il fiume italiano più lungo.",
      "Sicilia e Sardegna sono le isole più grandi; la capitale è Roma.",
    ],
    domandeVerifica: [
      {
        domanda: "Qual è il fiume più lungo d'Italia?",
        rispostaCorretta: "Il Po.",
        spiegazione:
          "Esatto: il Po attraversa la pianura Padana da ovest a est e sfocia nel mare Adriatico.",
      },
      {
        domanda: "Quali sono le due isole italiane più grandi?",
        rispostaCorretta: "Sicilia e Sardegna.",
        spiegazione:
          "Giusto: la Sicilia è la più grande, seguita dalla Sardegna.",
      },
      {
        domanda: "Come si chiama la catena montuosa che percorre l'Italia da nord a sud?",
        rispostaCorretta: "Gli Appennini.",
        spiegazione:
          "Bene: le Alpi chiudono l'Italia a nord, gli Appennini la attraversano in lunghezza.",
      },
    ],
  },
  {
    id: "studio-antico-egitto",
    titolo: "L'antico Egitto",
    categoria: "Storia",
    spiegazione: [
      "L'antica civiltà egizia nacque lungo il fiume Nilo, in Africa. Le piene del fiume rendevano fertile la terra e permettevano di coltivare grano e altre piante.",
      "Gli Egizi costruirono grandi monumenti di pietra, tra cui le piramidi, che servivano come tombe per i faraoni, i loro sovrani. La più famosa è la piramide di Cheope, vicino al Cairo.",
      "Gli Egizi scrivevano con i geroglifici, segni a forma di piccole immagini. Decifrare questi segni ha permesso agli studiosi di conoscere la loro storia, le loro credenze e la vita di ogni giorno.",
    ],
    esempio:
      "Senza il Nilo, gran parte dell'Egitto sarebbe deserto: è per questo che si dice spesso che l'Egitto è un dono del suo fiume.",
    puntiChiave: [
      "La civiltà egizia nacque lungo il fiume Nilo.",
      "Le piramidi erano tombe per i faraoni.",
      "I geroglifici erano la scrittura degli antichi Egizi.",
    ],
    domandeVerifica: [
      {
        domanda: "Lungo quale fiume nacque la civiltà egizia?",
        rispostaCorretta: "Il Nilo.",
        spiegazione:
          "Esatto: le piene del Nilo rendevano fertile la terra e rendevano possibile l'agricoltura.",
      },
      {
        domanda: "A che cosa servivano le piramidi?",
        rispostaCorretta: "Erano tombe per i faraoni.",
        spiegazione:
          "Giusto: erano costruzioni enormi e durature, pensate per custodire il faraone dopo la morte.",
      },
      {
        domanda: "Come si chiamava la scrittura degli antichi Egizi?",
        rispostaCorretta: "Geroglifici.",
        spiegazione:
          "Bene: erano segni a forma di piccole immagini, incisi o dipinti su pietra e papiro.",
      },
    ],
  },
  {
    id: "studio-ciclo-acqua",
    titolo: "Il ciclo dell'acqua",
    categoria: "Scienze",
    spiegazione: [
      "L'acqua sulla Terra si muove di continuo in un ciclo. Il calore del sole fa evaporare l'acqua dei mari, dei laghi e dei fiumi: l'acqua diventa vapore e sale nell'aria.",
      "In alto, il vapore si raffredda e si condensa in minuscole goccioline: così si formano le nuvole. Quando le gocce diventano troppo pesanti, cadono come pioggia, neve o grandine.",
      "L'acqua caduta torna nei fiumi, nei laghi e nei mari, oppure filtra nel terreno. Poi il ciclo ricomincia: è la stessa acqua che si muove da milioni di anni.",
    ],
    esempio:
      "Quando fai bollire l'acqua, il vapore che sale è evaporazione. Se incontra una superficie fredda, si trasforma di nuovo in goccioline: è la condensazione.",
    puntiChiave: [
      "Il sole fa evaporare l'acqua, che sale come vapore.",
      "Il vapore si condensa e forma le nuvole.",
      "L'acqua ricade come pioggia e il ciclo ricomincia.",
    ],
    domandeVerifica: [
      {
        domanda: "Che cosa fa evaporare l'acqua dei mari e dei laghi?",
        rispostaCorretta: "Il calore del sole.",
        spiegazione:
          "Esatto: il sole riscalda l'acqua e la trasforma in vapore invisibile che sale nell'aria.",
      },
      {
        domanda: "Come si formano le nuvole?",
        rispostaCorretta: "Il vapore acqueo si raffredda e si condensa in goccioline.",
        spiegazione:
          "Giusto: in alto fa freddo, il vapore torna liquido in minuscole gocce e forma le nuvole.",
      },
      {
        domanda: "L'acqua della pioggia è acqua nuova o già esistente?",
        rispostaCorretta: "È la stessa acqua che circola da sempre.",
        spiegazione:
          "Bene: l'acqua non si crea dal nulla, si muove in un ciclo continuo tra terra, aria e mare.",
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// 3) Quiz — scelta multipla, tre opzioni, con spiegazione
// ---------------------------------------------------------------------------

export const domandeQuiz: DomandaQuiz[] = [
  {
    id: "quiz-pianeta-rosso",
    categoria: "Scienze",
    difficolta: "facile",
    domanda: "Quale pianeta è chiamato il pianeta rosso?",
    opzioni: ["Venere", "Marte", "Giove"],
    indiceRispostaCorretta: 1,
    spiegazione:
      "Marte appare rossastro per la polvere ricca di ferro che copre la sua superficie.",
  },
  {
    id: "quiz-capitale-francia",
    categoria: "Geografia",
    difficolta: "facile",
    domanda: "Qual è la capitale della Francia?",
    opzioni: ["Parigi", "Lione", "Marsiglia"],
    indiceRispostaCorretta: 0,
    spiegazione: "Parigi è la capitale della Francia e la sua città più popolosa.",
  },
  {
    id: "quiz-acqua",
    categoria: "Scienze",
    difficolta: "facile",
    domanda: "Da quali elementi è formata l'acqua?",
    opzioni: ["Idrogeno e ossigeno", "Carbonio e ossigeno", "Idrogeno e azoto"],
    indiceRispostaCorretta: 0,
    spiegazione:
      "Ogni molecola d'acqua è formata da due atomi di idrogeno e uno di ossigeno.",
  },
  {
    id: "quiz-moltiplicazione",
    categoria: "Matematica",
    difficolta: "facile",
    domanda: "Quanto fa 7 per 8?",
    opzioni: ["54", "56", "64"],
    indiceRispostaCorretta: 1,
    spiegazione: "7 per 8 fa 56: è una delle moltiplicazioni della tabellina del 7.",
  },
  {
    id: "quiz-cuore",
    categoria: "Corpo umano",
    difficolta: "facile",
    domanda: "Quale organo pompa il sangue in tutto il corpo?",
    opzioni: ["Il fegato", "Il polmone", "Il cuore"],
    indiceRispostaCorretta: 2,
    spiegazione:
      "Il cuore è un muscolo che, battendo, spinge il sangue nelle arterie e nelle vene.",
  },
  {
    id: "quiz-dante",
    categoria: "Letteratura",
    difficolta: "facile",
    domanda: "Chi ha scritto la Divina Commedia?",
    opzioni: ["Dante Alighieri", "Giovanni Boccaccio", "Francesco Petrarca"],
    indiceRispostaCorretta: 0,
    spiegazione:
      "La Divina Commedia è il poema di Dante Alighieri, scritto tra la fine del Duecento e l'inizio del Trecento.",
  },
  {
    id: "quiz-continente",
    categoria: "Geografia",
    difficolta: "media",
    domanda: "Qual è il continente più grande per superficie?",
    opzioni: ["Africa", "America", "Asia"],
    indiceRispostaCorretta: 2,
    spiegazione: "L'Asia è il continente più esteso e anche il più popoloso.",
  },
  {
    id: "quiz-piante-gas",
    categoria: "Natura",
    difficolta: "media",
    domanda: "Quale gas assorbono le piante dall'aria per la fotosintesi?",
    opzioni: ["Ossigeno", "Anidride carbonica", "Azoto"],
    indiceRispostaCorretta: 1,
    spiegazione:
      "Le piante assorbono anidride carbonica e liberano ossigeno durante la fotosintesi.",
  },
  {
    id: "quiz-triangolo",
    categoria: "Matematica",
    difficolta: "facile",
    domanda: "Quanti lati ha un triangolo?",
    opzioni: ["Tre", "Quattro", "Cinque"],
    indiceRispostaCorretta: 0,
    spiegazione: "Il triangolo ha tre lati e tre angoli, come dice il suo nome.",
  },
  {
    id: "quiz-fiume-italia",
    categoria: "Geografia",
    difficolta: "facile",
    domanda: "Qual è il fiume più lungo d'Italia?",
    opzioni: ["Tevere", "Arno", "Po"],
    indiceRispostaCorretta: 2,
    spiegazione:
      "Il Po attraversa la pianura Padana e sfocia nel mare Adriatico.",
  },
  {
    id: "quiz-colore-verde",
    categoria: "Arte",
    difficolta: "facile",
    domanda: "Mescolando i colori blu e giallo, che colore si ottiene?",
    opzioni: ["Viola", "Verde", "Arancione"],
    indiceRispostaCorretta: 1,
    spiegazione: "Blu e giallo, mescolati come pigmenti, danno il verde.",
  },
  {
    id: "quiz-lingua-brasile",
    categoria: "Lingue",
    difficolta: "media",
    domanda: "Quale lingua si parla in Brasile?",
    opzioni: ["Spagnolo", "Portoghese", "Francese"],
    indiceRispostaCorretta: 1,
    spiegazione:
      "In Brasile la lingua ufficiale è il portoghese, a differenza di molti paesi vicini dove si parla spagnolo.",
  },
  {
    id: "quiz-osso-lungo",
    categoria: "Corpo umano",
    difficolta: "media",
    domanda: "Qual è l'osso più lungo del corpo umano?",
    opzioni: ["Il femore", "La tibia", "L'omero"],
    indiceRispostaCorretta: 0,
    spiegazione:
      "Il femore, l'osso della coscia, è l'osso più lungo del corpo umano.",
  },
  {
    id: "quiz-monte-alto",
    categoria: "Geografia",
    difficolta: "facile",
    domanda: "Qual è la montagna più alta del mondo?",
    opzioni: ["Monte Bianco", "Everest", "Kilimangiaro"],
    indiceRispostaCorretta: 1,
    spiegazione:
      "L'Everest, nella catena dell'Himalaya, è la montagna più alta della Terra.",
  },
  {
    id: "quiz-luna",
    categoria: "Scienze",
    difficolta: "facile",
    domanda: "Che cos'è la Luna rispetto alla Terra?",
    opzioni: ["Un pianeta", "Una stella", "Un satellite naturale"],
    indiceRispostaCorretta: 2,
    spiegazione:
      "La Luna è il satellite naturale della Terra: gira intorno al nostro pianeta.",
  },
  {
    id: "quiz-termometro",
    categoria: "Scienze",
    difficolta: "facile",
    domanda: "Quale strumento si usa per misurare la temperatura?",
    opzioni: ["Barometro", "Termometro", "Altimetro"],
    indiceRispostaCorretta: 1,
    spiegazione:
      "Il termometro misura la temperatura; il barometro misura la pressione dell'aria.",
  },
  {
    id: "quiz-mammifero-mare",
    categoria: "Natura",
    difficolta: "media",
    domanda: "Quale di questi animali marini è un mammifero?",
    opzioni: ["Squalo", "Delfino", "Polpo"],
    indiceRispostaCorretta: 1,
    spiegazione:
      "Il delfino è un mammifero: respira aria con i polmoni e allatta i suoi piccoli.",
  },
  {
    id: "quiz-velocita-luce",
    categoria: "Scienze",
    difficolta: "media",
    domanda: "A che velocità viaggia circa la luce nel vuoto?",
    opzioni: [
      "Circa 300 chilometri al secondo",
      "Circa 3.000 chilometri al secondo",
      "Circa 300.000 chilometri al secondo",
    ],
    indiceRispostaCorretta: 2,
    spiegazione:
      "La luce viaggia a circa 300.000 chilometri al secondo: è la velocità più alta conosciuta in natura.",
  },
  {
    id: "quiz-numero-pari",
    categoria: "Matematica",
    difficolta: "facile",
    domanda: "Quale di questi numeri è pari?",
    opzioni: ["17", "24", "31"],
    indiceRispostaCorretta: 1,
    spiegazione: "24 è pari perché è divisibile per 2 senza resto.",
  },
  {
    id: "quiz-stagioni",
    categoria: "Scienze",
    difficolta: "media",
    domanda: "Perché sulla Terra si alternano le stagioni?",
    opzioni: [
      "Perché la Terra si avvicina e si allontana molto dal Sole",
      "Perché l'asse della Terra è inclinato rispetto alla sua orbita",
      "Perché il Sole cambia temperatura durante l'anno",
    ],
    indiceRispostaCorretta: 1,
    spiegazione:
      "L'asse terrestre è inclinato: durante l'anno, i due emisferi ricevono la luce del sole in modo diverso, e così cambiano le stagioni.",
  },
];

// ---------------------------------------------------------------------------
// 4) Parole e lingue — vocaboli italiano-inglese con frase di esempio
// ---------------------------------------------------------------------------

export const vocaboli: Vocabolo[] = [
  {
    id: "voc-casa",
    italiano: "casa",
    inglese: "house",
    fraseEsempioItaliano: "La mia casa è vicino al mare.",
    fraseEsempioInglese: "My house is near the sea.",
  },
  {
    id: "voc-libro",
    italiano: "libro",
    inglese: "book",
    fraseEsempioItaliano: "Sto leggendo un libro interessante.",
    fraseEsempioInglese: "I am reading an interesting book.",
  },
  {
    id: "voc-acqua",
    italiano: "acqua",
    inglese: "water",
    fraseEsempioItaliano: "Vorrei un bicchiere d'acqua, grazie.",
    fraseEsempioInglese: "I would like a glass of water, please.",
  },
  {
    id: "voc-sole",
    italiano: "sole",
    inglese: "sun",
    fraseEsempioItaliano: "Oggi il sole splende.",
    fraseEsempioInglese: "The sun is shining today.",
  },
  {
    id: "voc-amico",
    italiano: "amico",
    inglese: "friend",
    fraseEsempioItaliano: "Marco è un mio caro amico.",
    fraseEsempioInglese: "Marco is a dear friend of mine.",
  },
  {
    id: "voc-viaggio",
    italiano: "viaggio",
    inglese: "trip",
    fraseEsempioItaliano: "Facciamo un viaggio in treno.",
    fraseEsempioInglese: "We are taking a trip by train.",
  },
  {
    id: "voc-mangiare",
    italiano: "mangiare",
    inglese: "to eat",
    fraseEsempioItaliano: "A che ora mangiamo?",
    fraseEsempioInglese: "What time do we eat?",
  },
  {
    id: "voc-grazie",
    italiano: "grazie",
    inglese: "thank you",
    fraseEsempioItaliano: "Grazie per il tuo aiuto.",
    fraseEsempioInglese: "Thank you for your help.",
  },
  {
    id: "voc-mattina",
    italiano: "mattina",
    inglese: "morning",
    fraseEsempioItaliano: "La mattina bevo un caffè.",
    fraseEsempioInglese: "In the morning I drink a coffee.",
  },
  {
    id: "voc-notte",
    italiano: "notte",
    inglese: "night",
    fraseEsempioItaliano: "Di notte le stelle brillano.",
    fraseEsempioInglese: "At night the stars shine.",
  },
  {
    id: "voc-fiore",
    italiano: "fiore",
    inglese: "flower",
    fraseEsempioItaliano: "Questo fiore profuma di primavera.",
    fraseEsempioInglese: "This flower smells of spring.",
  },
  {
    id: "voc-albero",
    italiano: "albero",
    inglese: "tree",
    fraseEsempioItaliano: "L'albero in giardino è molto alto.",
    fraseEsempioInglese: "The tree in the garden is very tall.",
  },
  {
    id: "voc-cane",
    italiano: "cane",
    inglese: "dog",
    fraseEsempioItaliano: "Il cane corre nel parco.",
    fraseEsempioInglese: "The dog runs in the park.",
  },
  {
    id: "voc-gatto",
    italiano: "gatto",
    inglese: "cat",
    fraseEsempioItaliano: "Il gatto dorme sul divano.",
    fraseEsempioInglese: "The cat sleeps on the sofa.",
  },
  {
    id: "voc-felice",
    italiano: "felice",
    inglese: "happy",
    fraseEsempioItaliano: "Sono felice di vederti.",
    fraseEsempioInglese: "I am happy to see you.",
  },
  {
    id: "voc-grande",
    italiano: "grande",
    inglese: "big",
    fraseEsempioItaliano: "Questa città è molto grande.",
    fraseEsempioInglese: "This city is very big.",
  },
  {
    id: "voc-piccolo",
    italiano: "piccolo",
    inglese: "small",
    fraseEsempioItaliano: "Vivo in un piccolo paese.",
    fraseEsempioInglese: "I live in a small village.",
  },
  {
    id: "voc-tempo",
    italiano: "tempo",
    inglese: "time / weather",
    fraseEsempioItaliano: "Non ho tempo oggi, ma domani il tempo sarà bello.",
    fraseEsempioInglese: "I have no time today, but tomorrow the weather will be nice.",
  },
  {
    id: "voc-strada",
    italiano: "strada",
    inglese: "street / road",
    fraseEsempioItaliano: "La strada per il centro è questa.",
    fraseEsempioInglese: "The road to the centre is this way.",
  },
  {
    id: "voc-musica",
    italiano: "musica",
    inglese: "music",
    fraseEsempioItaliano: "Ascolto musica ogni sera.",
    fraseEsempioInglese: "I listen to music every evening.",
  },
  {
    id: "voc-imparare",
    italiano: "imparare",
    inglese: "to learn",
    fraseEsempioItaliano: "Voglio imparare l'inglese.",
    fraseEsempioInglese: "I want to learn English.",
  },
  {
    id: "voc-domani",
    italiano: "domani",
    inglese: "tomorrow",
    fraseEsempioItaliano: "Domani andiamo al mercato.",
    fraseEsempioInglese: "Tomorrow we are going to the market.",
  },
  {
    id: "voc-ieri",
    italiano: "ieri",
    inglese: "yesterday",
    fraseEsempioItaliano: "Ieri ha piovuto tutto il giorno.",
    fraseEsempioInglese: "Yesterday it rained all day.",
  },
  {
    id: "voc-insieme",
    italiano: "insieme",
    inglese: "together",
    fraseEsempioItaliano: "Studiamo insieme, è più divertente.",
    fraseEsempioInglese: "We study together, it is more fun.",
  },
];
