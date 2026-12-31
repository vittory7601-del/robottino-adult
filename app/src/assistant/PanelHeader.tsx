import type { ReactNode, Ref } from 'react';

interface Props {
  title: string;
  subtitle?: ReactNode;
  /** Elemento facoltativo a destra, prima di Chiudi (es. stato o icona). */
  extra?: ReactNode;
  /** Riferimento al titolo, per riportare il focus all'apertura (Dati). */
  titleRef?: Ref<HTMLHeadingElement>;
  onClose: () => void;
}

// Intestazione unica di tutte le finestre dell'app: stesso titolo, stesso
// pulsante Chiudi (44px), stesso comportamento. Chiudi riporta alla scena.
export default function PanelHeader({ title, subtitle, extra, titleRef, onClose }: Props) {
  return (
    <header className="panel-head">
      <div className="panel-head-text">
        <h2 className="panel-title" ref={titleRef} tabIndex={-1}>{title}</h2>
        {subtitle ? <p className="panel-subtitle">{subtitle}</p> : null}
      </div>
      {extra ? <div className="panel-head-extra">{extra}</div> : null}
      <button type="button" className="panel-close" aria-label={`Chiudi ${title}`} onClick={onClose}>Chiudi</button>
    </header>
  );
}
