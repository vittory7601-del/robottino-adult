import { useCallback, useEffect, useRef, useState } from 'react';
import {
  analyzePixels,
  barcodeDetectorConstructor,
  CAMERA_FACING_STORAGE_KEY,
  cameraConstraints,
  cameraErrorMessage,
  cameraFacingLabel,
  describeAnalysis,
  describeSceneSimple,
  detectCodes,
  normalizeCameraFacing,
  type CameraFacing,
  type DetectedCode,
  type ImageAnalysis,
} from './vision';
import { askGeminiVision, geminiOnlineAllowed, loadGeminiSettings } from './geminiAi';
import PanelHeader from './PanelHeader';

export type CameraAvatarCue = 'look' | 'happy' | 'calm' | 'surprise' | 'ready' | 'denied';

interface SessionPhoto {
  url: string;
  width: number;
  height: number;
  source: 'fotocamera' | 'immagine locale';
  name: string;
}

interface Props {
  active: boolean;
  deleteNonce: number;
  analyzeNonce?: number;
  /** Scelta chiesta da comando testo/voce: imposta la preferenza, non attiva. */
  requestedFacing: CameraFacing | null;
  requestedFacingNonce: number;
  onPhotoPresence: (present: boolean) => void;
  onAvatarCue: (cue: CameraAvatarCue, comic?: string) => void;
  onClose: () => void;
}

function loadFacingPreference(): CameraFacing {
  try {
    return normalizeCameraFacing(window.localStorage.getItem(CAMERA_FACING_STORAGE_KEY));
  } catch {
    return 'environment';
  }
}

function saveFacingPreference(facing: CameraFacing) {
  try {
    window.localStorage.setItem(CAMERA_FACING_STORAGE_KEY, facing);
  } catch { /* scelta valida per la sessione anche senza archivio */ }
}

type CropMode = 'nessuno' | 'quadrato' | '16:9';

const AUTO_STOP_MS = 120_000;

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Immagine non leggibile.'));
    image.src = url;
  });
}

export default function CameraPanel({
  active, deleteNonce, analyzeNonce = 0, requestedFacing, requestedFacingNonce,
  onPhotoPresence, onAvatarCue, onClose,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const autoStopRef = useRef<number | null>(null);
  const photoRef = useRef<SessionPhoto | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [starting, setStarting] = useState(false);
  // facing = scelta selezionata/ricordata; activeFacing = lente davvero aperta.
  const [facing, setFacing] = useState<CameraFacing>(loadFacingPreference);
  const [activeFacing, setActiveFacing] = useState<CameraFacing | null>(null);
  const [fallbackFacing, setFallbackFacing] = useState<CameraFacing | null>(null);
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [mirrorPreview, setMirrorPreview] = useState(false);
  const [photo, setPhoto] = useState<SessionPhoto | null>(null);
  const [analysis, setAnalysis] = useState<ImageAnalysis | null>(null);
  const [simpleDescription, setSimpleDescription] = useState<string | null>(null);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [codes, setCodes] = useState<DetectedCode[] | null>(null);
  const [status, setStatus] = useState(
    'Fotocamera spenta. Si accende solo se tocchi “Attiva fotocamera”. La foto resta solo nella memoria di questa sessione.',
  );
  const [rotation, setRotation] = useState(0);
  const [mirrorPhoto, setMirrorPhoto] = useState(false);
  const [crop, setCrop] = useState<CropMode>('nessuno');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [grayscale, setGrayscale] = useState(false);
  const barcodeSupported = Boolean(barcodeDetectorConstructor());

  const stopCamera = useCallback((message?: string) => {
    if (autoStopRef.current) {
      window.clearTimeout(autoStopRef.current);
      autoStopRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
    setActiveFacing(null);
    setStarting(false);
    setTorchOn(false);
    setTorchSupported(false);
    if (message) setStatus(message);
  }, []);

  const deletePhoto = useCallback((announce = true) => {
    if (photoRef.current) URL.revokeObjectURL(photoRef.current.url);
    photoRef.current = null;
    setPhoto(null);
    setAnalysis(null);
    setSimpleDescription(null);
    setCodes(null);
    setRotation(0);
    setMirrorPhoto(false);
    setCrop('nessuno');
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setGrayscale(false);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      canvas.width = 1;
      canvas.height = 1;
    }
    onPhotoPresence(false);
    if (announce) {
      setStatus('Foto cancellata dalla memoria della sessione. Non era stata salvata né caricata.');
      onAvatarCue('calm', 'Foto cancellata. Non ho salvato nulla.');
    }
  }, [onAvatarCue, onPhotoPresence]);

  // Closing the panel (or hiding the page) always stops the camera.
  useEffect(() => {
    if (!active && streamRef.current) {
      stopCamera('Fotocamera spenta perché hai chiuso il pannello.');
    }
  }, [active, stopCamera]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && streamRef.current) {
        stopCamera('Fotocamera spenta automaticamente perché la pagina non è più visibile.');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [stopCamera]);

  useEffect(() => () => {
    stopCamera();
    if (photoRef.current) URL.revokeObjectURL(photoRef.current.url);
  }, [stopCamera]);

  // Comando “fotocamera davanti/dietro”: aggiorna solo scelta e memoria locale.
  // Se una lente è già aperta non la cambia da solo: serve un tocco nel pannello.
  const requestedFacingSeen = useRef(requestedFacingNonce);
  useEffect(() => {
    if (requestedFacingNonce === requestedFacingSeen.current) return;
    requestedFacingSeen.current = requestedFacingNonce;
    if (!requestedFacing) return;
    setFacing(requestedFacing);
    saveFacingPreference(requestedFacing);
    setFallbackFacing(null);
    setStatus(streamRef.current
      ? `Scelta salvata: fotocamera ${cameraFacingLabel(requestedFacing)}. `
        + 'La lente aperta non cambia da sola: tocca la scelta nel pannello per applicarla.'
      : `Scelta salvata: fotocamera ${cameraFacingLabel(requestedFacing)}. `
        + 'È ancora spenta: tocca “Attiva fotocamera” quando vuoi.');
  }, [requestedFacing, requestedFacingNonce]);

  const deleteNonceSeen = useRef(deleteNonce);
  useEffect(() => {
    if (deleteNonce !== deleteNonceSeen.current) {
      deleteNonceSeen.current = deleteNonce;
      if (photoRef.current) deletePhoto();
      else setStatus('Non c’è nessuna foto in memoria da cancellare.');
    }
  }, [deleteNonce, deletePhoto]);

  const drawEdited = useCallback(async () => {
    const current = photoRef.current;
    const canvas = canvasRef.current;
    if (!current || !canvas) return null;
    const image = await loadImage(current.url);
    const rotated = rotation % 180 !== 0;
    let sourceW = image.naturalWidth;
    let sourceH = image.naturalHeight;
    let sourceX = 0;
    let sourceY = 0;
    if (crop === 'quadrato') {
      const side = Math.min(sourceW, sourceH);
      sourceX = (sourceW - side) / 2;
      sourceY = (sourceH - side) / 2;
      sourceW = side;
      sourceH = side;
    } else if (crop === '16:9') {
      const target = 16 / 9;
      if (sourceW / sourceH > target) {
        const width = sourceH * target;
        sourceX = (sourceW - width) / 2;
        sourceW = width;
      } else {
        const height = sourceW / target;
        sourceY = (sourceH - height) / 2;
        sourceH = height;
      }
    }
    const maxSide = 1920;
    const scale = Math.min(1, maxSide / Math.max(sourceW, sourceH));
    const drawW = Math.max(1, Math.round(sourceW * scale));
    const drawH = Math.max(1, Math.round(sourceH * scale));
    canvas.width = rotated ? drawH : drawW;
    canvas.height = rotated ? drawW : drawH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas non disponibile.');
    ctx.save();
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) `
      + `saturate(${grayscale ? 0 : saturation}%) grayscale(${grayscale ? 100 : 0}%)`;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(mirrorPhoto ? -1 : 1, 1);
    ctx.drawImage(
      image,
      sourceX, sourceY, sourceW, sourceH,
      -drawW / 2, -drawH / 2, drawW, drawH,
    );
    ctx.restore();
    return canvas;
  }, [brightness, contrast, crop, grayscale, mirrorPhoto, rotation, saturation]);

  useEffect(() => {
    if (photo) {
      drawEdited().catch(() => setStatus('Non riesco a mostrare la versione modificata della foto.'));
    }
  }, [drawEdited, photo]);

  const analyzeCanvas = useCallback(async (announce = true, useGemini = false) => {
    const canvas = await drawEdited();
    if (!canvas) {
      setStatus('Prima scatta una foto o scegli un’immagine locale.');
      return;
    }
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas non disponibile.');
    // Analyze a bounded copy; dimensions reported are the edited canvas size.
    const sample = document.createElement('canvas');
    const scale = Math.min(1, 640 / Math.max(canvas.width, canvas.height));
    sample.width = Math.max(1, Math.round(canvas.width * scale));
    sample.height = Math.max(1, Math.round(canvas.height * scale));
    const sampleCtx = sample.getContext('2d', { willReadFrequently: true });
    if (!sampleCtx) throw new Error('Canvas non disponibile.');
    sampleCtx.drawImage(canvas, 0, 0, sample.width, sample.height);
    const pixels = sampleCtx.getImageData(0, 0, sample.width, sample.height);
    const result = analyzePixels(pixels.data, canvas.width, canvas.height);
    setAnalysis(result);
    if (announce) {
      const simple = describeSceneSimple(result);
      const gemini = loadGeminiSettings();
      if (useGemini && gemini.enabled && gemini.apiKey && geminiOnlineAllowed()) {
        setStatus('Chiedo a Gemini 2.5 Flash-Lite cosa vede…');
        const dataUrl = sample.toDataURL('image/jpeg', 0.8);
        const base64 = dataUrl.split(',')[1] ?? '';
        const reply = await askGeminiVision(base64, gemini);
        if (reply.ok) {
          setSimpleDescription(reply.text);
          setStatus('Descrizione ricevuta da Gemini 2.5 Flash-Lite.');
          onAvatarCue('look', reply.text);
          return;
        }
        setSimpleDescription(simple);
        setStatus(`${reply.message} Mostro analisi locale.`);
        onAvatarCue('look', simple);
        return;
      }
      setSimpleDescription(simple);
      setStatus('Analisi locale completata sul dispositivo. Nessun riconoscimento di oggetti o persone.');
      onAvatarCue('look', simple);
    }
  }, [drawEdited, onAvatarCue]);

  const analyzeLiveFrame = useCallback(async (useGemini = false) => {
    const video = videoRef.current;
    if (!cameraOn || !video || !video.videoWidth || !video.videoHeight) {
      setStatus('Apri “Modifica” per attivare la fotocamera o scegliere un’immagine locale.');
      return;
    }
    const sample = document.createElement('canvas');
    const scale = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
    sample.width = Math.max(1, Math.round(video.videoWidth * scale));
    sample.height = Math.max(1, Math.round(video.videoHeight * scale));
    const sampleCtx = sample.getContext('2d', { willReadFrequently: true });
    if (!sampleCtx) throw new Error('Canvas non disponibile.');
    sampleCtx.drawImage(video, 0, 0, sample.width, sample.height);
    const pixels = sampleCtx.getImageData(0, 0, sample.width, sample.height);
    const result = analyzePixels(pixels.data, video.videoWidth, video.videoHeight);
    setAnalysis(result);
    const simple = describeSceneSimple(result);
    const gemini = loadGeminiSettings();
    if (useGemini && gemini.enabled && gemini.apiKey && geminiOnlineAllowed()) {
      setStatus('Chiedo a Gemini 2.5 Flash-Lite cosa vede…');
      const dataUrl = sample.toDataURL('image/jpeg', 0.8);
      const base64 = dataUrl.split(',')[1] ?? '';
      const reply = await askGeminiVision(base64, gemini);
      if (reply.ok) {
        setSimpleDescription(reply.text);
        setStatus('Descrizione ricevuta da Gemini 2.5 Flash-Lite.');
        onAvatarCue('look', reply.text);
        return;
      }
      setSimpleDescription(simple);
      setStatus(`${reply.message} Mostro analisi locale.`);
      onAvatarCue('look', simple);
      return;
    }
    setSimpleDescription(simple);
    setStatus('Analisi locale completata dal fotogramma corrente (non salvato).');
    onAvatarCue('look', simple);
  }, [cameraOn, onAvatarCue]);

  const whatDoYouSee = useCallback((useGemini = false) => {
    if (photoRef.current) {
      void analyzeCanvas(true, useGemini);
    } else if (cameraOn) {
      void analyzeLiveFrame(useGemini);
    } else {
      setStatus('Apri “Modifica” per attivare la fotocamera o scegliere un’immagine locale.');
    }
  }, [analyzeCanvas, analyzeLiveFrame, cameraOn]);

  const analyzeNonceSeen = useRef(analyzeNonce);
  useEffect(() => {
    if (analyzeNonce === analyzeNonceSeen.current) return;
    analyzeNonceSeen.current = analyzeNonce;
    if (photoRef.current || cameraOn) whatDoYouSee();
  }, [analyzeNonce, cameraOn, whatDoYouSee]);

  const acceptPhoto = useCallback(async (
    blob: Blob,
    source: SessionPhoto['source'],
    name: string,
  ) => {
    if (photoRef.current) URL.revokeObjectURL(photoRef.current.url);
    const url = URL.createObjectURL(blob);
    const image = await loadImage(url);
    const next: SessionPhoto = {
      url,
      width: image.naturalWidth,
      height: image.naturalHeight,
      source,
      name,
    };
    photoRef.current = next;
    setPhoto(next);
    setCodes(null);
    setRotation(0);
    setMirrorPhoto(false);
    setCrop('nessuno');
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setGrayscale(false);
    onPhotoPresence(true);
    setStatus(source === 'fotocamera'
      ? 'Foto scattata e fotocamera spenta. È solo nella memoria di questa sessione: non è salvata né caricata.'
      : 'Immagine locale aperta solo in memoria di sessione: non è copiata in archivio né caricata.');
    onAvatarCue('surprise', 'Foto in memoria di sessione. Posso analizzare luce e colori, senza riconoscere persone o oggetti.');
    window.setTimeout(() => {
      analyzeCanvas(false).catch(() => undefined);
    }, 80);
  }, [analyzeCanvas, onAvatarCue, onPhotoPresence]);

  const startCamera = async (nextFacing: CameraFacing = facing, allowFallback = false) => {
    if (starting) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('Questo browser non espone la fotocamera alla pagina. Puoi scegliere un’immagine locale.');
      onAvatarCue('calm', 'Fotocamera non disponibile qui. Puoi scegliere un’immagine locale.');
      return;
    }
    stopCamera();
    setFallbackFacing(null);
    setStarting(true);
    setStatus(`Chiedo il permesso per la fotocamera ${cameraFacingLabel(nextFacing)}…`);
    try {
      let stream: MediaStream;
      let usedFallback = false;
      try {
        // Scelta esatta: il browser non deve aprire l'altra lente in silenzio.
        stream = await navigator.mediaDevices.getUserMedia(cameraConstraints(nextFacing));
      } catch (error) {
        if (!(error instanceof DOMException) || error.name !== 'OverconstrainedError') throw error;
        try {
          // La risoluzione ideale potrebbe essere il vincolo impossibile:
          // riprova con la stessa lente esatta, senza dimensioni richieste.
          stream = await navigator.mediaDevices.getUserMedia(cameraConstraints(nextFacing, false));
        } catch (retryError) {
          if (!(retryError instanceof DOMException)
            || retryError.name !== 'OverconstrainedError') throw retryError;
          if (!allowFallback) {
            // Nessun cambio silenzioso: Betty decide se usare la lente disponibile.
            setFallbackFacing(nextFacing);
            const other = nextFacing === 'user' ? 'dietro' : 'davanti';
            setStatus(
              `La fotocamera ${cameraFacingLabel(nextFacing)} non risulta disponibile `
              + `su questo dispositivo/browser. Non ho aperto l'altra lente: `
              + `scegli “${other}” oppure tocca “Usa fotocamera disponibile”.`,
            );
            onAvatarCue('calm', `Fotocamera ${cameraFacingLabel(nextFacing)} non disponibile. Scegli tu come continuare.`);
            return;
          }
          usedFallback = true;
          stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true });
        }
      }
      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) throw new Error('Anteprima non disponibile.');
      video.srcObject = stream;
      await video.play();
      const track = stream.getVideoTracks()[0];
      const reported = track?.getSettings?.().facingMode;
      const actualFacing: CameraFacing | null = reported === 'user' || reported === 'environment'
        ? reported
        : usedFallback ? null : nextFacing;
      const effectiveFacing = actualFacing ?? nextFacing;
      const capabilities = track?.getCapabilities?.() as MediaTrackCapabilities & {
        torch?: boolean;
      } | undefined;
      // Torcia solo con lente dietro confermata e supporto dichiarato.
      setTorchSupported(Boolean(capabilities?.torch) && actualFacing === 'environment');
      setTorchOn(false);
      setFacing(effectiveFacing);
      saveFacingPreference(effectiveFacing);
      setActiveFacing(actualFacing);
      // Specchio automatico solo nell'anteprima davanti; la foto resta normale.
      setMirrorPreview(actualFacing === 'user');
      setCameraOn(true);
      if (usedFallback) {
        setStatus(actualFacing
          ? `Fallback dichiarato: ho aperto la fotocamera ${cameraFacingLabel(actualFacing)} disponibile, `
            + 'come hai confermato. Si spegne dopo lo scatto, chiudendo il pannello o dopo 2 minuti.'
          : 'Fallback dichiarato: ho aperto la fotocamera disponibile, ma il browser '
            + 'non dichiara se è davanti o dietro. Si spegne dopo lo scatto, chiudendo il pannello o dopo 2 minuti.');
      } else {
        setStatus(
          `Fotocamera ${cameraFacingLabel(nextFacing)} attiva. Indicatore acceso: `
          + 'si spegne dopo lo scatto, chiudendo il pannello o dopo 2 minuti.',
        );
      }
      onAvatarCue('ready', `Fotocamera ${cameraFacingLabel(effectiveFacing)} attiva solo per l’anteprima. Tocca Scatta quando sei pronta.`);
      autoStopRef.current = window.setTimeout(() => {
        stopCamera('Fotocamera spenta automaticamente dopo 2 minuti.');
        onAvatarCue('calm', 'Ho spento la fotocamera per privacy.');
      }, AUTO_STOP_MS);
      track?.addEventListener('ended', () => {
        if (streamRef.current === stream) {
          stopCamera('Fotocamera terminata dal sistema o permesso revocato.');
        }
      });
    } catch (error) {
      const denied = error instanceof DOMException
        && ['NotAllowedError', 'PermissionDeniedError', 'SecurityError'].includes(error.name);
      stopCamera(cameraErrorMessage(error));
      onAvatarCue(denied ? 'denied' : 'calm', cameraErrorMessage(error));
    } finally {
      setStarting(false);
    }
  };

  const chooseFacing = (nextFacing: CameraFacing) => {
    setFacing(nextFacing);
    saveFacingPreference(nextFacing);
    setFallbackFacing(null);
    if (cameraOn) {
      // Durante l'anteprima il selettore cambia davvero lente e resta sincronizzato.
      if (nextFacing !== activeFacing) void startCamera(nextFacing);
    } else {
      setStatus(
        `Hai scelto la fotocamera ${cameraFacingLabel(nextFacing)}. È ancora spenta: `
        + 'tocca “Attiva fotocamera” quando vuoi. La scelta è ricordata su questo dispositivo.',
      );
    }
  };

  const capture = async () => {
    const video = videoRef.current;
    if (!cameraOn || !video || !video.videoWidth || !video.videoHeight) {
      setStatus('Prima attiva la fotocamera con il pulsante, poi tocca Scatta.');
      return;
    }
    const sourceW = video.videoWidth / zoom;
    const sourceH = video.videoHeight / zoom;
    const sourceX = (video.videoWidth - sourceW) / 2;
    const sourceY = (video.videoHeight - sourceH) / 2;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(sourceW);
    canvas.height = Math.round(sourceH);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setStatus('Canvas non disponibile: non riesco a scattare.');
      return;
    }
    // L'anteprima davanti può essere specchiata, la foto no: lo specchio
    // della foto resta una scelta successiva con "Specchia foto".
    ctx.drawImage(video, sourceX, sourceY, sourceW, sourceH, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', 0.92);
    });
    stopCamera();
    if (!blob) {
      setStatus('Scatto non riuscito. La fotocamera è comunque spenta.');
      return;
    }
    await acceptPhoto(blob, 'fotocamera', 'foto-robottino.jpg');
  };

  const chooseFile = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatus('Scegli un file immagine.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      setStatus('Immagine troppo grande: massimo 20 MB per restare leggeri sul telefono.');
      return;
    }
    stopCamera();
    try {
      await acceptPhoto(file, 'immagine locale', file.name || 'immagine-locale');
    } catch {
      setStatus('Non riesco a leggere questa immagine locale.');
    }
  };

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track || !torchSupported || activeFacing !== 'environment') return;
    try {
      const next = !torchOn;
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet & { torch: boolean }],
      });
      setTorchOn(next);
      setStatus(next ? 'Torcia accesa.' : 'Torcia spenta.');
    } catch {
      setTorchSupported(false);
      setStatus('La torcia non è controllabile su questo dispositivo/browser.');
    }
  };

  const scanCodes = async () => {
    try {
      let source: CanvasImageSource | null = null;
      if (cameraOn && videoRef.current?.videoWidth) {
        source = videoRef.current;
      } else if (photoRef.current) {
        source = await drawEdited();
      }
      if (!source) {
        setStatus('Attiva la fotocamera oppure apri una foto, poi tocca “Leggi QR/codici”.');
        return;
      }
      const found = await detectCodes(source);
      setCodes(found);
      setStatus(found.length
        ? `Codici letti localmente: ${found.length}. Controlla il contenuto prima di aprirlo o usarlo.`
        : 'Nessun QR/codice leggibile in questa immagine.');
      onAvatarCue(found.length ? 'surprise' : 'look',
        found.length ? `Ho letto ${found.length} codic${found.length === 1 ? 'e' : 'i'} sul dispositivo.` : 'Nessun codice leggibile qui.');
    } catch (error) {
      setCodes(null);
      setStatus(error instanceof Error ? error.message : 'Lettura codici non riuscita.');
      onAvatarCue('calm', 'Lettura codici non disponibile in questo browser.');
    }
  };

  const downloadEdited = async () => {
    const canvas = await drawEdited();
    if (!canvas || !photoRef.current) {
      setStatus('Nessuna foto da salvare.');
      return;
    }
    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/png');
    });
    if (!blob) {
      setStatus('Non riesco a preparare la copia da salvare.');
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'robottino-foto-modificata.png';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('Copia modificata salvata solo perché hai toccato “Salva copia”. L’originale resta in memoria di sessione.');
    onAvatarCue('happy', 'Copia salvata su tua richiesta.');
  };

  const resetEdits = () => {
    setRotation(0);
    setMirrorPhoto(false);
    setCrop('nessuno');
    setBrightness(100);
    setContrast(100);
    setSaturation(100);
    setGrayscale(false);
    setStatus('Modifiche azzerate. La foto originale in memoria non è cambiata.');
  };

  return (
    <>
      {/* Anteprima compatta accanto al Robottino: stessa pagina, nessuna
          finestra nuova. Video e canvas restano in memoria di sessione. */}
      <div
        className="camera-peek"
        role="group"
        aria-label="Anteprima fotocamera accanto al Robottino"
        hidden={!active}
      >
        <video
          ref={videoRef}
          className="camera-preview"
          playsInline
          muted
          aria-label="Anteprima fotocamera ridotta"
          style={{
            display: cameraOn ? 'block' : 'none',
            transform: `${mirrorPreview ? 'scaleX(-1) ' : ''}scale(${zoom})`,
          }}
        />
        {!cameraOn && !photo && (
          <div className="camera-empty">
            <strong>Anteprima spenta</strong>
            <span>Attiva la fotocamera o scegli un’immagine.</span>
          </div>
        )}
        <canvas
          ref={canvasRef}
          className="camera-photo"
          aria-label="Foto in memoria di sessione"
          style={{ display: !cameraOn && photo ? 'block' : 'none' }}
        />
        {(cameraOn || photo) && (
          <span className="camera-peek-tag">{cameraOn ? 'Anteprima' : 'Foto in memoria'}</span>
        )}
      </div>

    <section
      className="panel camera-panel"
      aria-label="Fotocamera e visione locale"
      hidden={!active}
    >
      <PanelHeader
        title="Fotocamera"
        extra={(
          <span className={cameraOn ? 'camera-live on' : 'camera-live'}>
            {cameraOn ? '● Fotocamera attiva' : '○ Fotocamera spenta'}
          </span>
        )}
        onClose={onClose}
      />
      <p className="organizer-privacy">
        Il Robottino resta protagonista: si accende solo con il tuo tocco e la foto
        resta solo in memoria di sessione. “Cosa vedi? (locale)” non invia nulla; solo “Descrivi con Gemini” invia la foto a Google, su tuo tocco esplicito.
      </p>

      <div className="organizer-actions">
        {(photo || cameraOn) && (
          <>
            <button type="button" className="on" onClick={() => whatDoYouSee(false)}>
              Cosa vedi? (locale)
            </button>
            {geminiOnlineAllowed() && loadGeminiSettings().enabled && loadGeminiSettings().apiKey && (
              <button type="button" onClick={() => whatDoYouSee(true)}>
                Descrivi con Gemini (invia la foto a Google)
              </button>
            )}
          </>
        )}
        <button
          type="button"
          className={toolsOpen ? 'on' : ''}
          aria-expanded={toolsOpen}
          aria-controls="camera-tools-drawer"
          onClick={() => setToolsOpen((value) => !value)}
        >
          {toolsOpen ? 'Chiudi Modifica' : 'Modifica'}
        </button>
      </div>

      {simpleDescription && (
        <p className="camera-simple-reply" aria-live="polite">{simpleDescription}</p>
      )}

      <p className="organizer-status" role="status">{status}</p>

      <div id="camera-tools-drawer" className="camera-drawer" hidden={!toolsOpen}>
      <div className="camera-facing" role="group" aria-label="Scegli fotocamera davanti o dietro">
        <span>Quale fotocamera?</span>
        <div className="camera-facing-options">
          <button
            type="button"
            className={facing === 'user' ? 'on' : ''}
            aria-pressed={facing === 'user'}
            disabled={starting}
            onClick={() => chooseFacing('user')}
          >
            Davanti
          </button>
          <button
            type="button"
            className={facing === 'environment' ? 'on' : ''}
            aria-pressed={facing === 'environment'}
            disabled={starting}
            onClick={() => chooseFacing('environment')}
          >
            Dietro
          </button>
        </div>
        <small>
          {cameraOn
            ? `Aperta ora: ${activeFacing ? cameraFacingLabel(activeFacing) : 'lente non dichiarata dal browser'}. Tocca l'altra per cambiare.`
            : `Scelta ricordata: ${cameraFacingLabel(facing)}. La fotocamera resta spenta finché non la attivi.`}
        </small>
      </div>

      <div className="organizer-actions">
        {!cameraOn ? (
          <>
            <button type="button" className="on" disabled={starting} onClick={() => void startCamera()}>
              {starting ? 'Avvio…' : `Attiva fotocamera ${cameraFacingLabel(facing)}`}
            </button>
            {fallbackFacing && (
              <button
                type="button"
                disabled={starting}
                onClick={() => void startCamera(fallbackFacing, true)}
              >
                Usa fotocamera disponibile
              </button>
            )}
          </>
        ) : (
          <>
            <button type="button" className="on" onClick={() => void capture()}>Scatta foto</button>
            <button type="button" onClick={() => stopCamera('Fotocamera spenta.')}>Spegni fotocamera</button>
          </>
        )}
        <label className="wellbeing-import">
          Scegli immagine locale
          <input
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              void chooseFile(event.target.files?.[0]);
              event.target.value = '';
            }}
          />
        </label>
        {photo && (
          <button type="button" className="danger" onClick={() => deletePhoto()}>
            Cancella foto
          </button>
        )}
      </div>

      {cameraOn && (
        <div className="camera-controls">
          <label>
            Lente / zoom anteprima {zoom.toFixed(1)}×
            <input
              type="range" min="1" max="3" step="0.1" value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
            />
          </label>
          <div className="organizer-actions">
            <button
              type="button"
              disabled={starting}
              onClick={() => chooseFacing(
                (activeFacing ?? facing) === 'environment' ? 'user' : 'environment',
              )}
            >
              Cambia in {(activeFacing ?? facing) === 'environment' ? 'davanti' : 'dietro'}
            </button>
            <button type="button" aria-pressed={mirrorPreview} onClick={() => setMirrorPreview((v) => !v)}>
              Specchia anteprima
            </button>
            <button type="button" disabled={!torchSupported} aria-pressed={torchOn} onClick={() => void toggleTorch()}>
              {torchSupported
                ? (torchOn ? 'Spegni torcia' : 'Accendi torcia')
                : activeFacing === 'environment'
                  ? 'Torcia non supportata'
                  : 'Torcia solo dietro'}
            </button>
            <button type="button" onClick={() => void scanCodes()}>Leggi QR/codici</button>
          </div>
        </div>
      )}

      {photo && (
        <div className="camera-tools">
          <p className="wellbeing-note">
            {photo.source}: {photo.width}×{photo.height}. Originale solo in memoria;
            le modifiche valgono per anteprima, analisi e copia salvata su richiesta.
          </p>
          <div className="organizer-actions">
            <button type="button" onClick={() => void analyzeCanvas(false)}>Aggiorna analisi</button>
            <button type="button" onClick={() => void scanCodes()}>Leggi QR/codici</button>
            <button type="button" onClick={() => setRotation((value) => (value + 90) % 360)}>
              Ruota 90°
            </button>
            <button type="button" aria-pressed={mirrorPhoto} onClick={() => setMirrorPhoto((v) => !v)}>
              Specchia foto
            </button>
            <button type="button" className="on" onClick={() => void downloadEdited()}>
              Salva copia
            </button>
            <button type="button" onClick={resetEdits}>Azzera modifiche</button>
          </div>
          <div className="organizer-filters" aria-label="Ritaglio">
            {(['nessuno', 'quadrato', '16:9'] as CropMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                className={crop === mode ? 'on' : ''}
                aria-pressed={crop === mode}
                onClick={() => setCrop(mode)}
              >
                {mode === 'nessuno' ? 'Intera' : mode === 'quadrato' ? 'Quadrata' : '16:9'}
              </button>
            ))}
            <button
              type="button"
              className={grayscale ? 'on' : ''}
              aria-pressed={grayscale}
              onClick={() => setGrayscale((v) => !v)}
            >
              Bianco e nero
            </button>
          </div>
          <div className="camera-sliders">
            <label>
              Luminosità {brightness}%
              <input type="range" min="40" max="170" value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))} />
            </label>
            <label>
              Contrasto {contrast}%
              <input type="range" min="40" max="180" value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))} />
            </label>
            <label>
              Saturazione {saturation}%
              <input type="range" min="0" max="200" value={saturation}
                onChange={(e) => setSaturation(Number(e.target.value))} />
            </label>
          </div>
        </div>
      )}

      {analysis && (
        <div className="camera-analysis" aria-live="polite">
          <strong>Analisi locale onesta</strong>
          <p>{describeAnalysis(analysis)}</p>
          <ul>
            <li>Dimensioni: {analysis.width}×{analysis.height} ({analysis.megapixels.toFixed(2)} MP), {analysis.orientation}, rapporto {analysis.aspectRatio.toFixed(2)}:1</li>
            <li>Luminosità: {analysis.brightnessPercent.toFixed(0)}% — {analysis.brightnessLabel}</li>
            <li>Contrasto: {analysis.contrastLabel}; saturazione {analysis.saturationPercent.toFixed(0)}% — {analysis.saturationLabel}</li>
            <li>Dettaglio locale stimato: {analysis.sharpnessLabel}</li>
          </ul>
          <div className="camera-colors">
            {analysis.dominantColors.map((color) => (
              <span key={`${color.hex}-${color.percent}`}>
                <i style={{ background: color.hex }} />
                {color.name} {color.hex} · {color.percent.toFixed(0)}%
              </span>
            ))}
          </div>
        </div>
      )}

      {codes && (
        <div className="camera-codes" aria-live="polite">
          <strong>QR/codici letti localmente</strong>
          {codes.length === 0
            ? <p>Nessun codice leggibile.</p>
            : codes.map((code, index) => (
              <div key={`${code.format}-${index}`}>
                <small>{code.format}</small>
                <code>{code.rawValue}</code>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(code.rawValue)
                      .then(() => setStatus('Contenuto codice copiato. Non l’ho aperto.'))
                      .catch(() => setStatus('Copia non riuscita: puoi selezionare il testo manualmente.'));
                  }}
                >
                  Copia testo
                </button>
              </div>
            ))}
          <p>Non apro link o contenuti automaticamente.</p>
        </div>
      )}

      {!barcodeSupported && (
        <p className="wellbeing-note">
          QR/codici: BarcodeDetector non è supportato da questo browser; il pulsante
          lo dichiarerà senza inventare risultati.
        </p>
      )}
      </div>
    </section>
    </>
  );
}
