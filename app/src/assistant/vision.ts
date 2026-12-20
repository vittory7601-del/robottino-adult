// Fase 8 — visione locale e privacy.
// Nessuna foto viene salvata qui: questo modulo contiene solo analisi
// matematiche su pixel già in memoria e parsing dei comandi.

export interface DominantColor {
  name: string;
  hex: string;
  rgb: [number, number, number];
  percent: number;
}

export interface ImageAnalysis {
  width: number;
  height: number;
  orientation: 'orizzontale' | 'verticale' | 'quadrata';
  aspectRatio: number;
  megapixels: number;
  brightness: number; // 0..255
  brightnessPercent: number;
  brightnessLabel: string;
  contrast: number; // deviazione standard della luminanza
  contrastLabel: string;
  saturationPercent: number;
  saturationLabel: string;
  sharpness: number;
  sharpnessLabel: string;
  dominantColors: DominantColor[];
}

const PALETTE: { name: string; rgb: [number, number, number] }[] = [
  { name: 'nero', rgb: [18, 18, 20] },
  { name: 'bianco', rgb: [245, 245, 245] },
  { name: 'grigio', rgb: [128, 128, 128] },
  { name: 'rosso', rgb: [205, 45, 45] },
  { name: 'rosa', rgb: [242, 150, 180] },
  { name: 'arancione', rgb: [238, 135, 45] },
  { name: 'giallo', rgb: [242, 205, 55] },
  { name: 'verde', rgb: [65, 160, 80] },
  { name: 'azzurro', rgb: [90, 175, 235] },
  { name: 'blu', rgb: [45, 85, 200] },
  { name: 'viola', rgb: [135, 85, 190] },
  { name: 'marrone', rgb: [125, 82, 50] },
  { name: 'beige', rgb: [220, 195, 160] },
  { name: 'turchese', rgb: [45, 185, 180] },
];

export function nearestColorName(r: number, g: number, b: number): string {
  let best = PALETTE[0];
  let bestDistance = Infinity;
  for (const color of PALETTE) {
    const distance = (r - color.rgb[0]) ** 2
      + (g - color.rgb[1]) ** 2
      + (b - color.rgb[2]) ** 2;
    if (distance < bestDistance) {
      bestDistance = distance;
      best = color;
    }
  }
  return best.name;
}

function hex(rgb: [number, number, number]): string {
  return `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v)))
    .toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}

function brightnessLabel(percent: number): string {
  if (percent < 18) return 'molto scura';
  if (percent < 38) return 'scura';
  if (percent < 62) return 'equilibrata';
  if (percent < 82) return 'luminosa';
  return 'molto luminosa';
}

function contrastLabel(contrast: number): string {
  if (contrast < 22) return 'basso';
  if (contrast < 48) return 'medio';
  if (contrast < 78) return 'buono';
  return 'alto';
}

function saturationLabel(percent: number): string {
  if (percent < 8) return 'quasi bianco e nero';
  if (percent < 25) return 'colori delicati';
  if (percent < 52) return 'colori naturali';
  return 'colori vivaci';
}

function sharpnessLabel(value: number): string {
  if (value < 4) return 'molto morbida o uniforme';
  if (value < 12) return 'morbida';
  if (value < 28) return 'discreta';
  return 'ricca di dettagli';
}

/**
 * Analizza pixel RGBA. Campiona al massimo circa 60.000 pixel per restare
 * veloce sul telefono. Non riconosce persone, volti o oggetti.
 */
export function analyzePixels(
  data: Uint8ClampedArray | number[],
  width: number,
  height: number,
): ImageAnalysis {
  const totalPixels = Math.max(0, Math.min(width * height, Math.floor(data.length / 4)));
  if (!width || !height || totalPixels === 0) {
    throw new Error('Immagine vuota o non leggibile.');
  }
  const step = Math.max(1, Math.floor(totalPixels / 60_000));
  let sampled = 0;
  let luminanceSum = 0;
  let luminanceSquareSum = 0;
  let saturationSum = 0;
  const buckets = new Map<string, {
    count: number; r: number; g: number; b: number;
  }>();

  for (let pixel = 0; pixel < totalPixels; pixel += step) {
    const i = pixel * 4;
    const alpha = data[i + 3] / 255;
    if (alpha < 0.05) continue;
    // Composite over white so transparent PNGs have a declared behaviour.
    const r = data[i] * alpha + 255 * (1 - alpha);
    const g = data[i + 1] * alpha + 255 * (1 - alpha);
    const b = data[i + 2] * alpha + 255 * (1 - alpha);
    const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    luminanceSum += luminance;
    luminanceSquareSum += luminance * luminance;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    saturationSum += max === 0 ? 0 : (max - min) / max;

    // 4 bit per channel: stable dominant-colour buckets without clustering libs.
    const key = `${Math.round(r / 32)}-${Math.round(g / 32)}-${Math.round(b / 32)}`;
    const bucket = buckets.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };
    bucket.count += 1;
    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    buckets.set(key, bucket);
    sampled += 1;
  }
  if (!sampled) throw new Error('Immagine trasparente o non leggibile.');

  const brightness = luminanceSum / sampled;
  const variance = Math.max(0, luminanceSquareSum / sampled - brightness ** 2);
  const contrast = Math.sqrt(variance);
  const saturationPercent = (saturationSum / sampled) * 100;

  // Simple local-detail estimate from neighbouring sampled luminance.
  let edgeSum = 0;
  let edgeCount = 0;
  const edgeStep = Math.max(1, Math.floor(Math.min(width, height) / 180));
  for (let y = 0; y < height - edgeStep; y += edgeStep) {
    for (let x = 0; x < width - edgeStep; x += edgeStep) {
      const i = (y * width + x) * 4;
      const j = (y * width + x + edgeStep) * 4;
      const k = ((y + edgeStep) * width + x) * 4;
      if (j + 2 >= data.length || k + 2 >= data.length) continue;
      const lum = (idx: number) => 0.2126 * data[idx] + 0.7152 * data[idx + 1] + 0.0722 * data[idx + 2];
      edgeSum += Math.abs(lum(i) - lum(j)) + Math.abs(lum(i) - lum(k));
      edgeCount += 1;
    }
  }
  const sharpness = edgeCount ? edgeSum / edgeCount / 2 : 0;

  const dominantColors = [...buckets.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((bucket) => {
      const rgb: [number, number, number] = [
        bucket.r / bucket.count,
        bucket.g / bucket.count,
        bucket.b / bucket.count,
      ];
      return {
        name: nearestColorName(rgb[0], rgb[1], rgb[2]),
        hex: hex(rgb),
        rgb,
        percent: (bucket.count / sampled) * 100,
      };
    });

  const orientation = width === height
    ? 'quadrata'
    : width > height ? 'orizzontale' : 'verticale';
  const brightnessPercent = (brightness / 255) * 100;
  return {
    width,
    height,
    orientation,
    aspectRatio: width / height,
    megapixels: (width * height) / 1_000_000,
    brightness,
    brightnessPercent,
    brightnessLabel: brightnessLabel(brightnessPercent),
    contrast,
    contrastLabel: contrastLabel(contrast),
    saturationPercent,
    saturationLabel: saturationLabel(saturationPercent),
    sharpness,
    sharpnessLabel: sharpnessLabel(sharpness),
    dominantColors,
  };
}

export function describeAnalysis(analysis: ImageAnalysis): string {
  const colors = analysis.dominantColors
    .slice(0, 3)
    .map((color) => `${color.name} (${color.percent.toFixed(0)}%)`)
    .join(', ');
  return `Vedo un’immagine ${analysis.orientation}, ${analysis.brightnessLabel}, `
    + `con contrasto ${analysis.contrastLabel} e colori ${analysis.saturationLabel}. `
    + `Prevalgono: ${colors}. `
    + 'Per ora non so ancora riconoscere oggetti o persone.';
}

/**
 * Frase breve e naturale per "Cosa vedi?" senza numeri, percentuali o hex.
 * Resta onesta: descrive solo luce, colori e nitidezza.
 */
export function describeSceneSimple(analysis: ImageAnalysis): string {
  const topColors = analysis.dominantColors
    .map((color) => color.name)
    .filter((name, index, list) => list.indexOf(name) === index)
    .slice(0, 2);
  const colorHint = topColors.length === 0
    ? ''
    : topColors.length === 1
      ? `, con tanto ${topColors[0]}`
      : `, con ${topColors[0]} e ${topColors[1]}`;
  const detailHint = analysis.sharpnessLabel === 'ricca di dettagli'
    ? ' e tanti dettagli'
    : analysis.sharpnessLabel === 'discreta'
      ? ' e contorni chiari'
      : ' dall’aspetto morbido';
  return `Vedo una luce ${analysis.brightnessLabel}, ${analysis.saturationLabel}${colorHint}${detailHint}. `
    + 'Per ora posso dirti solo luce, colori e nitidezza, non oggetti o persone.';
}

export type CameraFacing = 'user' | 'environment';

export const CAMERA_FACING_STORAGE_KEY = 'robottino-adult-camera-facing-v1';

export function cameraFacingLabel(facing: CameraFacing): string {
  return facing === 'user' ? 'davanti' : 'dietro';
}

export function normalizeCameraFacing(value: unknown): CameraFacing {
  return value === 'user' ? 'user' : 'environment';
}

/** Vincoli esatti: la scelta davanti/dietro non deve cambiare in silenzio. */
export function cameraConstraints(
  facing: CameraFacing,
  withResolution = true,
): MediaStreamConstraints {
  return {
    audio: false,
    video: withResolution
      ? {
        facingMode: { exact: facing },
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      }
      : { facingMode: { exact: facing } },
  };
}

export type VisionCommand =
  | { type: 'facing'; facing: CameraFacing }
  | { type: 'open' }
  | { type: 'capture-request' }
  | { type: 'analyze' }
  | { type: 'codes' }
  | { type: 'delete' }
  | { type: 'download-request' };

function normalizeVisionText(text: string): string {
  return text.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[’']/g, ' ')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * I comandi vocali/testuali possono solo aprire il pannello o chiedere
 * azioni sulla foto già in memoria. Non attivano mai la fotocamera.
 */
export function parseVisionCommand(raw: string): VisionCommand | null {
  const text = normalizeVisionText(raw);
  if (!text) return null;
  if (/^(cancella|elimina|rimuovi) (la )?(foto|immagine)$/.test(text)
    || text === 'cancella foto') return { type: 'delete' };
  if (/^(scarica|salva) (la )?(foto|immagine)( modificata)?$/.test(text)) {
    return { type: 'download-request' };
  }
  if (/(leggi|cerca|analizza|riconosci).*(qr|codice|codici|barcode)/.test(text)
    || text === 'codice qr' || text === 'leggi qr') return { type: 'codes' };
  if (/^(analizza|descrivi|controlla) (la )?(foto|immagine)$/.test(text)
    || /^(?:dimmi )?(?:che cosa|cosa|che) vedi(?: qui| ora)?$/.test(text)
    || /^(?:dimmi )?cosa c e(?: qui| ora)?$/.test(text)
    || text === 'analisi foto' || text === 'guarda') return { type: 'analyze' };
  if (/^(scatta|fai|prendi) (una |la )?foto$/.test(text)
    || text === 'fotografami' || text === 'scatta') return { type: 'capture-request' };
  // Scelta davanti/dietro: imposta solo la preferenza e apre il pannello.
  // Non attiva mai la fotocamera (serve sempre il tocco sul pulsante).
  const facingMatch = text.match(
    /^(?:apri |mostra |usa |imposta |scegli |metti )?(?:la )?(?:fotocamera|camera) (davanti|dietro|frontale|posteriore|anteriore)$/,
  ) || text.match(/^(?:fotocamera|camera) (davanti|dietro|frontale|posteriore|anteriore)$/);
  if (facingMatch) {
    const word = facingMatch[1];
    return {
      type: 'facing',
      facing: word === 'davanti' || word === 'frontale' || word === 'anteriore'
        ? 'user'
        : 'environment',
    };
  }
  if (/^(apri )?(la )?(fotocamera|camera|visione)$/.test(text)
    || /^(mostra|apri) (la )?(fotocamera|camera|visione)$/.test(text)
    || text === 'foto' || text === 'immagine') return { type: 'open' };
  return null;
}

export function cameraErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Permesso fotocamera negato. Puoi riprovare dal pulsante oppure scegliere un’immagine locale. Robottino non ha visto nulla.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'Nessuna fotocamera trovata su questo dispositivo. Puoi scegliere un’immagine locale.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'La fotocamera è occupata o non leggibile. Chiudi altre app che la usano e riprova.';
  }
  if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
    return 'Questa fotocamera non supporta le impostazioni richieste. Riprova: userò impostazioni più semplici.';
  }
  if (name === 'SecurityError') {
    return 'Il browser blocca la fotocamera in questo contesto. Serve una pagina sicura HTTPS e il tuo permesso.';
  }
  if (name === 'AbortError') return 'Avvio fotocamera interrotto. Puoi riprovare quando vuoi.';
  return 'Non riesco ad avviare la fotocamera. Puoi riprovare o scegliere un’immagine locale.';
}

export interface DetectedCode {
  format: string;
  rawValue: string;
}

interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<{ format?: string; rawValue?: string }[]>;
}

type BarcodeDetectorConstructor = {
  new(options?: { formats?: string[] }): BarcodeDetectorLike;
  getSupportedFormats?: () => Promise<string[]>;
};

export function barcodeDetectorConstructor(): BarcodeDetectorConstructor | null {
  const candidate = (globalThis as unknown as {
    BarcodeDetector?: BarcodeDetectorConstructor;
  }).BarcodeDetector;
  return typeof candidate === 'function' ? candidate : null;
}

export async function detectCodes(source: CanvasImageSource): Promise<DetectedCode[]> {
  const Detector = barcodeDetectorConstructor();
  if (!Detector) {
    throw new Error('BarcodeDetector non è supportato da questo browser: non posso leggere QR o codici qui, e non li invento.');
  }
  let formats: string[] | undefined;
  try {
    const supported = await Detector.getSupportedFormats?.();
    const wanted = ['qr_code', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'data_matrix', 'aztec', 'pdf417'];
    formats = supported?.filter((format) => wanted.includes(format));
    if (supported && formats && formats.length === 0) formats = undefined;
  } catch { formats = undefined; }
  const detector = new Detector(formats?.length ? { formats } : undefined);
  const found = await detector.detect(source);
  return found
    .filter((code) => typeof code.rawValue === 'string' && code.rawValue.length > 0)
    .slice(0, 10)
    .map((code) => ({
      format: code.format || 'codice',
      rawValue: String(code.rawValue).slice(0, 2000),
    }));
}
