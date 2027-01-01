// Finestre coerenti 29 dic: stessa intestazione, stesso Chiudi, stessa barra.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (p) => readFileSync(join(process.cwd(), p), 'utf8');
const page = read('app/src/assistant/PanelHeader.tsx');
const app = read('app/src/App.tsx');
const css = read('app/src/styles.css');
const panels = ['AssistantPanel', 'CameraPanel', 'DataPanel', 'OrganizerPanel', 'WellbeingPanel', 'StudioPanel'];

test('intestazione unica: titolo, eventuale stato, Chiudi da 44px', () => {
  assert.match(page, /className="panel-head"/);
  assert.match(page, /className="panel-title"/);
  assert.match(page, /className="panel-close"/);
  assert.match(page, /aria-label=\{`Chiudi \$\{title\}`\}/);
  assert.match(css, /\.panel-close\{[^}]*min-height:44px/);
  assert.match(css, /\.panel-close\{[^}]*min-width:44px/);
  assert.match(css, /\.panel-head\{[^}]*min-height:44px/);
});

test('tutte le finestre usano la stessa intestazione e lo stesso Chiudi', () => {
  for (const name of panels) {
    const src = read(`app/src/assistant/${name}.tsx`);
    assert.match(src, /import PanelHeader from '\.\/PanelHeader'/, `${name}: importa PanelHeader`);
    assert.match(src, /<PanelHeader[\s\S]{0,500}onClose=\{onClose\}/, `${name}: usa PanelHeader con onClose`);
    assert.match(src, /onClose: \(\) => void;/, `${name}: prop onClose`);
  }
  // Anche Personaggi, Movimenti e Altro (dentro App) hanno la stessa intestazione.
  for (const title of ['Personaggi', 'Movimenti', 'Altro']) {
    assert.match(app, new RegExp(`<PanelHeader[^>]*title="${title}"[\\s\\S]{0,400}onClose=\\{closePanel\\}`), `${title}: intestazione unica`);
  }
});

test('Chiudi riporta alla scena e ferma voce/ascolto come la barra in basso', () => {
  assert.match(app, /const closePanel = \(\) => \{/);
  assert.match(app, /const closePanel = \(\) => \{[\s\S]{0,400}setPanel\(null\);/);
  for (const name of ['AssistantPanel', 'CameraPanel', 'DataPanel', 'OrganizerPanel', 'WellbeingPanel', 'StudioPanel']) {
    assert.match(app, new RegExp(`<${name}\\s+onClose=\\{closePanel\\}`), `${name}: riceve closePanel`);
  }
});

test('barra in basso senza etichette tagliate: Aspetto al posto di Personalizza', () => {
  assert.match(app, /onClick=\{\(\) => toggleSheet\('personalizzazione'\)\}>Aspetto<\/button>/);
  assert.doesNotMatch(app, />Personalizza<\/button>/);
  assert.match(css, /@media \(max-width:699px\)\{[\s\S]{0,300}\.bottom-bar button\{[^}]*white-space:nowrap/);
});

test('telefono in orizzontale: finestre laterali e Robottino visibile a sinistra', () => {
  assert.match(css, /@media \(orientation:landscape\) and \(max-height:540px\)\{[\s\S]{0,500}\.app\.panel-open \.panel:not\(\.studio-panel-stanze\)\{[\s\S]{0,300}width:min\(430px,44vw\)/);
  // L'anteprima fotocamera non copre il pulsante Chiudi del pannello laterale.
  assert.match(css, /@media \(orientation:landscape\) and \(max-height:540px\)\{[\s\S]{0,500}\.camera-peek\{[\s\S]{0,200}left:10px;right:auto/);
});

test('schede e pulsanti principali almeno 44px, righe scorrevoli con sfumatura', () => {
  assert.match(css, /\.studio-panel \.studio-tabs button\{min-height:44px!important\}/);
  assert.match(css, /\.studio-panel-stanze \.studio-rooms button\{min-height:44px\}/);
  assert.match(css, /\.studio-panel \.studio-grid button\{min-height:44px\}/);
  assert.match(css, /@media \(max-width:699px\)\{[\s\S]{0,400}\.studio-tabs,\.studio-rooms,\.organizer-filters\{[\s\S]{0,300}mask-image:linear-gradient\(to right/);
  assert.match(css, /\.chat-panel \.chat-quick button\{min-height:44px\}/);
  assert.match(css, /\.chat-panel \.memory-actions \.connection-dot\{[^}]*width:44px!important;height:44px!important;min-height:44px!important\}/);
  assert.match(css, /@media \(max-width:699px\)\{[\s\S]{0,400}\.chat-panel \.chat-quick\{[\s\S]{0,200}grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test('Ambienti e Dati: contenuti raggiungibili senza perdersi', () => {
  const studio = read('app/src/assistant/StudioPanel.tsx');
  const data = read('app/src/assistant/DataPanel.tsx');
  assert.match(studio, /className="studio-grid studio-environments"/);
  assert.match(css, /@media \(max-width:699px\)\{[\s\S]{0,400}\.studio-environments\{[\s\S]{0,300}display:flex;gap:6px;overflow-x:auto/);
  assert.match(data, /className="data-jump"/);
  for (const id of ['data-inventario', 'data-backup', 'data-permessi', 'data-cancella']) {
    assert.match(data, new RegExp(`id="${id}"`), `sezione ${id}`);
  }
  assert.match(css, /\.data-jump a\{[\s\S]{0,220}min-height:44px/);
});

test('Chat: etichette IA locale distinte e nota in Altro per la modalità Adulti', () => {
  const chat = read('app/src/assistant/AssistantPanel.tsx');
  assert.match(chat, /aria-label="Riprova connessione IA locale"/);
  assert.match(chat, /aria-label="Verifica connessione IA locale"/);
  const studio = read('app/src/assistant/StudioPanel.tsx');
  assert.match(studio, /Incolla prima un testo qui sopra: Leggi, Parte successiva e Riassumi si attivano\./);
  assert.doesNotMatch(chat, /aria-label="Controlla connessione IA locale"/);
  assert.match(app, /Organizza, Benessere, Fotocamera e Dati si aprono in modalità Adulti\./);
});
