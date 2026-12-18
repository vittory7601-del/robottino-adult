#!/data/data/com.termux/files/usr/bin/bash
# Robottino IA — scorciatoia Termux:Widget per la Home di Betty.
# Installazione: copiare in ~/.shortcuts/robottino-ia.sh e renderlo eseguibile.
# Non apre porte sul router: llama-server ascolta solo su 127.0.0.1:8080.

set -u

MODEL="${ROBOTTINO_MODEL:-$HOME/llama.cpp/modello-small.gguf}"
HEALTH_URL="http://127.0.0.1:8080/health"
ROBOTTINO_URL="${ROBOTTINO_URL:-https://vittory7601-del.github.io/robottino-adult/?v=controllo-vocale}"

health_ok() {
  curl -fsS --max-time 2 "$HEALTH_URL" >/dev/null 2>&1
}

open_robottino() {
  # Apre l'anteprima nel browser predefinito del telefono.
  termux-open-url "$ROBOTTINO_URL" 2>/dev/null || am start -a android.intent.action.VIEW -d "$ROBOTTINO_URL" >/dev/null 2>&1 || true
}

if health_ok; then
  echo "IA locale già accesa: apro Robottino."
  open_robottino
  exit 0
fi

# Se Betty ha già il comando personale `robottino`, usalo: è la strada
# preferita perché contiene le sue scelte già provate.
if command -v robottino >/dev/null 2>&1; then
  echo "Avvio con il comando robottino…"
  robottino
  exit $?
fi

if [ ! -f "$MODEL" ]; then
  echo "Modello non trovato: $MODEL"
  echo "Controlla il percorso oppure imposta ROBOTTINO_MODEL nel comando robottino."
  echo "Premi Invio per chiudere."
  read -r _
  exit 1
fi

if ! command -v llama-server >/dev/null 2>&1; then
  echo "llama-server non trovato. In Termux: pkg install llama-cpp"
  echo "Premi Invio per chiudere."
  read -r _
  exit 1
fi

echo "Avvio IA locale su 127.0.0.1:8080…"
echo "Lascia Termux aperto. Per fermare il modello: CTRL + C."
llama-server \
  -m "$MODEL" \
  --host 127.0.0.1 \
  --port 8080 \
  --cors-origins "https://vittory7601-del.github.io" &
SERVER_PID=$!

for _ in $(seq 1 60); do
  if health_ok; then
    echo "IA locale pronta: apro Robottino."
    open_robottino
    break
  fi
  if ! kill -0 "$SERVER_PID" 2>/dev/null; then
    echo "llama-server si è fermato. Leggi l'errore qui sopra."
    exit 1
  fi
  sleep 1
done

# Resta in primo piano così CTRL + C ferma davvero il server.
wait "$SERVER_PID"
