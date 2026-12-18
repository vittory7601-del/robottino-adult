import type { Expression, Motion } from '../avatar/AvatarFrame';

export type BackgroundId =
  | 'studio-moderno' | 'salotto-moderno' | 'studio-domestico' | 'camera-letto' | 'giardino-parco'
  | 'spiaggia-tropicale' | 'montagna-natura' | 'paesaggio-invernale'
  | 'ambiente-spaziale' | 'aula-scolastica' | 'castello-fantasy'
  | 'caffetteria' | 'biblioteca-elegante';
export type PresetId = 'azzurro' | 'rosa' | 'notte' | 'verde' | 'tramonto';
export type RoomLight = 'giorno' | 'notte';
export type RoomVariant = 'azzurra' | 'rosa';
export type SceneSize = 'automatica' | 'grande' | 'media' | 'piccola';
export type EmotionSymbol =
  | 'nessuno' | 'felicita' | 'curiosita' | 'sorpresa' | 'pensiero'
  | 'affetto' | 'sonno' | 'ascolto' | 'comprensione' | 'tristezza';

export type AssistantAction =
  | { type: 'motion'; value: Motion }
  | { type: 'expression'; value: Expression }
  | { type: 'background'; value: BackgroundId }
  | { type: 'preset'; value: PresetId }
  | { type: 'original-background' }
  | { type: 'room' }
  | { type: 'room-light'; value: RoomLight }
  | { type: 'room-variant'; value: RoomVariant }
  | { type: 'scene-size'; value: SceneSize }
  | { type: 'emotion'; value: EmotionSymbol }
  | { type: 'comic'; value: 'show' | 'hide' | 'user-show' | 'user-hide' };

export interface AssistantResult {
  reply: string;
  actions: AssistantAction[];
  expression: Expression;
  /** True when the command needs the Personalizzazione sheet (backgrounds/comic). */
  needsPersonalisation: boolean;
}

export type { VoiceSettings } from './speech';

export interface ChatMessage {
  id: number;
  role: 'user' | 'robot';
  text: string;
  time: string;
}
