import { useEffect, useMemo, useState } from 'preact/hooks';
import type { ApiError, CorneApi } from '../lib/api';
import { setConfig } from '../lib/keymap';
import { convertPicture, pictureOf, readPicture, type Adjustments, type Picture } from '../lib/picture';
import type { Display, DisplayFont, DisplaySize, DisplayType, Keymap, OledConfig, ScreenPreview } from '../lib/types';
import { OledPreview } from './OledPreview';

interface Props {
  api: CorneApi;
  keymap: Keymap;
  onEdit: (keymap: Keymap) => void;
  onOpenFirmware: () => void;
}

const DEFAULT_OLED: OledConfig = { enabled: false, leftDisplay: { type: 'keys' }, rightDisplay: { type: 'layer' }, timeout: 60 };

/** `animation` is the same choice as `image`: which one it is depends on the file. */
const DISPLAY_TYPES: { type: DisplayType; label: string }[] = [
  { type: 'keys', label: 'La tecla que tocás' },
  { type: 'layer', label: 'La capa activa' },
  { type: 'wpm', label: 'La velocidad al escribir' },
  { type: 'image', label: 'Una imagen o un GIF' },
  { type: 'custom', label: 'Un texto fijo' },
  { type: 'status', label: 'Capa, velocidad y mayúsculas' },
  { type: 'keylog', label: 'Capa y última tecla' },
  { type: 'logo', label: 'Nombre del teclado' },
  { type: 'none', label: 'Nada, apagada' },
];
const FONTS: { font: DisplayFont; label: string }[] = [
  { font: 'condensed', label: 'Condensada' },
  { font: 'mono', label: 'De programación' },
  { font: 'pixel', label: 'Pixelada' },
];
const SIZES: { size: DisplaySize; label: string }[] = [
  { size: 16, label: 'Chica' },
  { size: 24, label: 'Mediana' },
  { size: 32, label: 'Grande' },
  { size: 48, label: 'Enorme' },
];
/** What corne-cli uses when the profile does not say; the others take the whole screen. */
const DEFAULT_SIZES: Partial<Record<DisplayType, DisplaySize>> = { wpm: 24, custom: 16 };
const SIZED: DisplayType[] = ['keys', 'layer', 'wpm', 'custom'];
const WITHOUT_TEXT: DisplayType[] = ['image', 'animation', 'none'];
const SHOW_KEYS: DisplayType[] = ['keys', 'keylog'];
const MAX_LINES = 4;
const PREVIEW_DELAY = 120;
const DEFAULT_ADJUSTMENTS: Adjustments = { fit: 'contain', threshold: 128, invert: false, dither: false };

type PreviewState = ScreenPreview | 'loading' | 'outdated' | { error: string };

function usePreview(api: CorneApi, display: Display, layerNames: readonly string[]): PreviewState {
  const [preview, setPreview] = useState<PreviewState>('loading');
  const request = JSON.stringify({ display, layerNames });
  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      api.previewScreen(display, layerNames).then(
        (result) => current && setPreview(result),
        ({ code, message }: ApiError) => current && setPreview(code === 'NOT_FOUND' ? 'outdated' : { error: message }),
      );
    }, PREVIEW_DELAY);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [api, request]);
  return preview;
}

export function ScreensPanel({ api, keymap, onEdit, onOpenFirmware }: Props) {
  const { oledConfig = DEFAULT_OLED } = keymap.config ?? {};
  const { enabled, leftDisplay, rightDisplay, timeout = 60, clearKeysAfter = 0 } = oledConfig;
  const layerNames = useMemo(() => keymap.layers.map(({ name }) => name), [keymap.layers]);
  const left = usePreview(api, leftDisplay, layerNames);
  const right = usePreview(api, rightDisplay, layerNames);
  const setOled = (changes: Partial<OledConfig>): void => onEdit(setConfig(keymap, { oledConfig: { ...oledConfig, ...changes } }));

  if (left === 'outdated') {
    return (
      <div class="screens">
        <h2>Pantallas</h2>
        <p>Para configurarlas hace falta corne-cli 0.11.0 o más nuevo. Actualizalo y volvé a abrirlo:</p>
        <pre class="log">npm install -g corne-cli@latest</pre>
      </div>
    );
  }

  return (
    <div class="screens">
      <label class="check">
        <input id="oled" type="checkbox" checked={enabled} onChange={(e) => setOled({ enabled: e.currentTarget.checked })} />
        Elegir qué muestran las pantallas
      </label>
      {enabled && (
        <>
          <div class="columns">
            <ScreenEditor id="left" title="Mitad conectada por USB" display={leftDisplay} preview={left} onChange={(display) => setOled({ leftDisplay: display })} />
            <ScreenEditor id="right" title="La otra mitad" display={rightDisplay} preview={right} onChange={(display) => setOled({ rightDisplay: display })} />
          </div>
          <div class="columns">
            <div>
              <NumberField id="oled-timeout" label="Apagarlas sin uso después de, en segundos (0 = nunca)" max={86400} value={timeout} onChange={(value) => setOled({ timeout: value })} />
            </div>
            {[leftDisplay, rightDisplay].some(({ type }) => SHOW_KEYS.includes(type)) && (
              <div>
                <NumberField id="oled-clear" label="Borrar las teclas después de, en segundos (0 = nunca)" max={3600} value={clearKeysAfter} onChange={(value) => setOled({ clearKeysAfter: value })} />
                <p class="hint">Las teclas se ven aunque estés escribiendo una contraseña.</p>
              </div>
            )}
          </div>
        </>
      )}
      <p class="hint">
        Las pantallas cambian al reinstalar el firmware en las dos mitades. <button class="link" onClick={onOpenFirmware}>Ir a Firmware</button>
      </p>
    </div>
  );
}

interface NumberFieldProps {
  id: string;
  label: string;
  max: number;
  value: number;
  onChange: (value: number) => void;
}

function NumberField({ id, label, max, value, onChange }: NumberFieldProps) {
  return (
    <label>
      {label}
      <input
        id={id}
        type="number"
        min={0}
        max={max}
        value={value}
        onChange={(e) => {
          if (e.currentTarget.checkValidity() && e.currentTarget.value !== '') onChange(Number(e.currentTarget.value));
          else e.currentTarget.reportValidity();
        }}
      />
    </label>
  );
}

interface ScreenEditorProps {
  id: string;
  title: string;
  display: Display;
  preview: PreviewState;
  onChange: (display: Display) => void;
}

function ScreenEditor({ id, title, display, preview, onChange }: ScreenEditorProps) {
  const [picture, setPicture] = useState<Picture | null>(null);
  const [adjustments, setAdjustments] = useState(DEFAULT_ADJUSTMENTS);
  const [error, setError] = useState<string | null>(null);
  const { type, orientation = 'horizontal', font = 'condensed', trail = false, flip = false } = display;
  const isPicture = type === 'image' || type === 'animation';
  const vertical = orientation === 'vertical';
  const largest = vertical ? 48 : 32;
  const size = Math.min(display.size ?? DEFAULT_SIZES[type] ?? largest, largest);

  const adjust = (changes: Partial<Adjustments>): void => {
    if (!picture) return;
    const next = { ...adjustments, ...changes };
    setAdjustments(next);
    onChange({ ...display, ...convertPicture(picture, orientation, next) });
  };

  const load = async (file: File): Promise<void> => {
    setError(null);
    try {
      const loaded = await readPicture(file);
      setPicture(loaded);
      onChange({ ...display, ...convertPicture(loaded, orientation, adjustments) });
    } catch {
      setError(`No se pudo leer "${file.name}". Probá con un PNG, JPG o GIF.`);
    }
  };

  const turn = async (next: 'horizontal' | 'vertical'): Promise<void> => {
    const turned = { ...display, orientation: next };
    if (!display.frames?.length) return onChange(turned);
    const converted = picture
      ? convertPicture(picture, next, adjustments)
      : convertPicture(await pictureOf(display), next, DEFAULT_ADJUSTMENTS);
    // Kept for when the screen shows something else and goes back to the picture.
    onChange({ ...turned, ...converted, type });
  };

  return (
    <section>
      <h2>{title}</h2>
      <div class="screen-frame">
        {typeof preview === 'object' && 'frames' in preview && <OledPreview preview={preview} label={`Vista previa: ${title}`} />}
        {typeof preview === 'object' && 'error' in preview && <p class="hint">{preview.error}</p>}
      </div>
      <label>
        Muestra
        <select
          id={`display-${id}`}
          value={type === 'animation' ? 'image' : type}
          onChange={(e) => {
            const next = e.currentTarget.value as DisplayType;
            onChange({ ...display, type: next === 'image' && (display.frames?.length ?? 0) > 1 ? 'animation' : next });
          }}
        >
          {DISPLAY_TYPES.map((option) => <option key={option.type} value={option.type}>{option.label}</option>)}
        </select>
      </label>

      {isPicture && (
        <>
          <label>
            {display.frames?.length ? 'Cambiar el archivo' : 'Archivo (PNG, JPG o GIF)'}
            <input
              id={`picture-${id}`}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.currentTarget.files?.[0];
                if (file) void load(file);
              }}
            />
          </label>
          {error && <p class="notice error" role="alert">{error}</p>}
          {picture && (
            <>
              <label>
                Tamaño
                <select id={`fit-${id}`} value={adjustments.fit} onChange={(e) => adjust({ fit: e.currentTarget.value as Adjustments['fit'] })}>
                  <option value="contain">Entera</option>
                  <option value="cover">Llenar la pantalla, recortando los bordes</option>
                </select>
              </label>
              <label>
                Cuánto se ilumina
                <input
                  id={`threshold-${id}`}
                  type="range"
                  min={1}
                  max={255}
                  value={256 - adjustments.threshold}
                  onChange={(e) => adjust({ threshold: 256 - Number(e.currentTarget.value) })}
                />
              </label>
              <Check id={`dither-${id}`} label="Hacer los grises con puntos (para fotos)" checked={adjustments.dither} onChange={(dither) => adjust({ dither })} />
              <Check id={`invert-${id}`} label="Invertir blanco y negro" checked={adjustments.invert} onChange={(invert) => adjust({ invert })} />
            </>
          )}
        </>
      )}

      {type === 'custom' && (
        <label>
          Texto, hasta {MAX_LINES} líneas
          <textarea id={`display-text-${id}`} rows={MAX_LINES} value={(display.text ?? []).join('\n')} onChange={(e) => onChange({ ...display, text: e.currentTarget.value.split('\n').slice(0, MAX_LINES) })} />
        </label>
      )}
      {type === 'keys' && (
        <Check id={`trail-${id}`} label="Mostrar lo que vas escribiendo, no solo la última" checked={trail} onChange={(next) => onChange({ ...display, trail: next })} />
      )}

      <div class="row fields">
        {!WITHOUT_TEXT.includes(type) && (
          <label>
            Letra
            <select id={`font-${id}`} value={font} onChange={(e) => onChange({ ...display, font: e.currentTarget.value as DisplayFont })}>
              {FONTS.map((option) => <option key={option.font} value={option.font}>{option.label}</option>)}
            </select>
          </label>
        )}
        {SIZED.includes(type) && (
          <label>
            Tamaño
            <select id={`size-${id}`} value={size} onChange={(e) => onChange({ ...display, size: Number(e.currentTarget.value) as DisplaySize })}>
              {SIZES.filter((option) => option.size <= largest).map((option) => (
                <option key={option.size} value={option.size}>{option.label} ({option.size} px)</option>
              ))}
            </select>
          </label>
        )}
        {type !== 'none' && (
          <label>
            Se lee
            <select id={`orientation-${id}`} value={orientation} onChange={(e) => void turn(e.currentTarget.value as 'horizontal' | 'vertical')}>
              <option value="horizontal">Acostada</option>
              <option value="vertical">Parada</option>
            </select>
          </label>
        )}
      </div>
      {type !== 'none' && (
        <Check id={`flip-${id}`} label="Darla vuelta, si en el teclado se ve al revés" checked={flip} onChange={(next) => onChange({ ...display, flip: next })} />
      )}
    </section>
  );
}

interface CheckProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function Check({ id, label, checked, onChange }: CheckProps) {
  return (
    <label class="check">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.currentTarget.checked)} />
      {label}
    </label>
  );
}
