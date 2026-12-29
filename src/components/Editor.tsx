import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { KeycodeIndex } from '../lib/action';
import type { ApiError, CorneApi } from '../lib/api';
import { record, redo, startHistory, undo } from '../lib/history';
import { keyAt, layersFromKeyboard, sameKeymap, setKey, swapKeys } from '../lib/keymap';
import type { Keymap, ProfileSummary, Validation } from '../lib/types';
import { useKeyboardStatus } from '../lib/useKeyboardStatus';
import { CombosPanel } from './CombosPanel';
import { FirmwarePanel } from './FirmwarePanel';
import { Keyboard } from './Keyboard';
import { KeyPicker } from './KeyPicker';
import { LayerTabs } from './LayerTabs';
import { MacrosPanel } from './MacrosPanel';
import { ScreensPanel } from './ScreensPanel';
import { SettingsPanel } from './SettingsPanel';

interface Props {
  api: CorneApi;
  index: KeycodeIndex;
  initial: Keymap;
  profiles: ProfileSummary[];
  onOpen: (name: string) => Promise<void>;
  onCreate: () => void;
  onDelete: (name: string) => Promise<void>;
}

const PANELS = [
  { id: 'key', label: 'Tecla' },
  { id: 'macros', label: 'Macros' },
  { id: 'combos', label: 'Combos' },
  { id: 'screens', label: 'Pantallas' },
  { id: 'settings', label: 'Ajustes' },
  { id: 'firmware', label: 'Firmware' },
] as const;
type PanelId = (typeof PANELS)[number]['id'];

const VALIDATION_DELAY = 300;

interface Notice {
  kind: 'ok' | 'error';
  text: string;
  details?: string[];
}

export function Editor({ api, index, initial, profiles, onOpen, onCreate, onDelete }: Props) {
  const [history, setHistory] = useState(() => startHistory(initial));
  const [saved, setSaved] = useState(initial);
  const [activeLayer, setActiveLayer] = useState(0);
  const [selected, setSelected] = useState(0);
  const [panel, setPanel] = useState<PanelId>('key');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [busy, setBusy] = useState(false);
  const [validation, setValidation] = useState<Validation | null>(null);
  const keyboard = useKeyboardStatus(api);

  const keymap = history.present;
  const dirty = keymap !== saved;
  // Undo can bring back a version with fewer layers than the one being shown.
  const layerIndex = Math.min(activeLayer, keymap.layers.length - 1);
  const layer = keymap.layers[layerIndex]!;
  const layerNames = useMemo(() => keymap.layers.map(({ name }) => name), [keymap]);

  const edit = (next: Keymap): void => {
    setNotice(null);
    setHistory((current) => record(current, next));
  };

  const attempt = async (action: () => Promise<string>): Promise<boolean> => {
    setBusy(true);
    setNotice(null);
    try {
      setNotice({ kind: 'ok', text: await action() });
      return true;
    } catch (failure) {
      const { message, details } = failure as ApiError;
      setNotice({ kind: 'error', text: message, ...(details ? { details } : {}) });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const showFromDisk = (latest: Keymap): void => {
    setHistory(startHistory(latest));
    setSaved(latest);
  };

  /** The file can change without this page: another tab, corne-cli or a text editor. */
  const save = async (): Promise<void> => {
    const latest = await api.profile(keymap.name);
    if (!sameKeymap(latest, saved)) {
      if (!dirty) {
        showFromDisk(latest);
        throw new Error('El perfil había cambiado fuera de esta página. Ahora ves la última versión: revisala y probá de nuevo.');
      }
      const replace = window.confirm(`"${keymap.name}" cambió fuera de esta página después de que lo abriste. ¿Reemplazarlo por lo que ves acá?`);
      if (!replace) throw new Error('No se guardó. Para ver la otra versión, recargá la página: se pierden los cambios de acá.');
    }
    if (dirty) await api.save(keymap);
    setSaved(keymap);
  };

  const untouched = useRef<Keymap | null>(null);
  untouched.current = dirty || busy ? null : keymap;
  useEffect(() => {
    const refresh = async (): Promise<void> => {
      const shown = untouched.current;
      if (document.hidden || !shown) return;
      const latest = await api.profile(shown.name).catch(() => null);
      if (!latest || untouched.current !== shown || sameKeymap(latest, shown)) return;
      showFromDisk(latest);
      setNotice({ kind: 'ok', text: 'El perfil cambió fuera de esta página. Ahora ves la última versión.' });
    };
    const onReturn = (): void => void refresh();
    window.addEventListener('focus', onReturn);
    document.addEventListener('visibilitychange', onReturn);
    return () => {
      window.removeEventListener('focus', onReturn);
      document.removeEventListener('visibilitychange', onReturn);
    };
  }, [api]);

  const handleSave = () => attempt(async () => {
    await save();
    return 'Perfil guardado.';
  });

  const handleApply = () => attempt(async () => {
    await save();
    const { written } = await api.writeKeyboard(keymap);
    if (written === 0) return 'El teclado ya tenía estas teclas.';
    return written === 1 ? 'Listo: 1 tecla cambiada en el teclado.' : `Listo: ${written} teclas cambiadas en el teclado.`;
  });

  const handleImport = () => attempt(async () => {
    const read = await api.readKeyboard(profiles.some(({ name }) => name === keymap.name) ? keymap.name : undefined);
    edit({ ...keymap, layers: layersFromKeyboard(read, layerNames, Math.min(keymap.layers.length, read.length)) });
    return 'Traje las teclas del teclado. Guardá si querés conservarlas.';
  });

  const leave = (action: () => void): void => {
    if (!dirty || window.confirm(`Los cambios de "${keymap.name}" no están guardados. ¿Descartarlos?`)) action();
  };

  const handleDelete = (): void => {
    if (window.confirm(`¿Borrar el perfil "${keymap.name}"? No se puede deshacer.`)) {
      onDelete(keymap.name).catch((failure: ApiError) => setNotice({ kind: 'error', text: failure.message }));
    }
  };

  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      api.validate(keymap).then((result) => current && setValidation(result), () => undefined);
    }, VALIDATION_DELAY);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [api, keymap]);

  // Layout effect: Ctrl+S right after an edit must save that edit, not the previous render's.
  useLayoutEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (!(event.ctrlKey || event.metaKey) || document.querySelector('dialog[open]')) return;
      const key = event.key.toLowerCase();
      if (key === 's') {
        event.preventDefault();
        if (!busy) void handleSave();
        return;
      }
      // Text fields have their own undo.
      if ((event.target as HTMLElement).matches('input, textarea')) return;
      if (key === 'z' || key === 'y') {
        event.preventDefault();
        setHistory(key === 'y' || event.shiftKey ? redo : undo);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent): void => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const problems = validation ? [...validation.errors, ...validation.warnings] : [];

  return (
    <>
      <header>
        <h1>Configurador Corne</h1>
        <div class="profile">
          <label class="visually-hidden" for="profile">Perfil</label>
          <select
            id="profile"
            value={keymap.name}
            onChange={(event) => {
              const select = event.currentTarget;
              const name = select.value;
              select.value = keymap.name;
              leave(() => void onOpen(name));
            }}
          >
            {profiles.map(({ name }) => <option key={name}>{name}</option>)}
          </select>
          <button onClick={() => leave(onCreate)}>Nuevo</button>
          <button onClick={handleDelete}>Borrar</button>
        </div>
        <div class="main-actions">
          <button onClick={() => setHistory(undo)} disabled={history.past.length === 0}>Deshacer</button>
          <button onClick={() => setHistory(redo)} disabled={history.future.length === 0}>Rehacer</button>
          <button onClick={handleSave} disabled={busy || !dirty}>{dirty ? 'Guardar' : 'Guardado'}</button>
          <button class="primary" onClick={handleApply} disabled={busy || !keyboard?.via}>Aplicar al teclado</button>
        </div>
      </header>

      <section class="board" aria-label="Teclado">
        <div class="connection">
          <span class={`dot ${keyboard?.via ? 'on' : keyboard?.connected ? 'partial' : ''}`} />
          <ConnectionText status={keyboard} />
          {keyboard?.via && <button class="link" onClick={handleImport} disabled={busy}>Traer sus teclas</button>}
          {keyboard?.connected && !keyboard.via && (
            <button class="link" onClick={() => setPanel('firmware')}>Instalar firmware con VIA</button>
          )}
        </div>
        <LayerTabs keymap={keymap} active={layerIndex} onSelect={setActiveLayer} onEdit={edit} />
        <Keyboard
          layer={layer}
          layerNames={layerNames}
          index={index}
          selected={selected}
          onSelect={(position) => {
            setSelected(position);
            setPanel('key');
          }}
          onSwap={(from, to) => edit(swapKeys(keymap, layerIndex, from, to))}
        />
      </section>

      <div class="messages" aria-live="polite">
        {notice && (
          <div class={`notice ${notice.kind}`}>
            <p>{notice.text}</p>
            {notice.details && notice.details.length > 0 && <ul>{notice.details.map((d) => <li key={d}>{d}</li>)}</ul>}
            <button class="link" onClick={() => setNotice(null)}>Cerrar</button>
          </div>
        )}
        {problems.length > 0 && (
          <div class="notice warning">
            <p>Para revisar en este perfil:</p>
            <ul>{problems.map((problem) => <li key={problem}>{problem}</li>)}</ul>
          </div>
        )}
      </div>

      <main>
        <div class="tabs" role="tablist" aria-label="Secciones">
          {PANELS.map(({ id, label }) => (
            <button key={id} role="tab" id={`tab-${id}`} aria-selected={panel === id} aria-controls="panel" onClick={() => setPanel(id)}>
              {label}
            </button>
          ))}
        </div>
        <div id="panel" role="tabpanel" aria-labelledby={`tab-${panel}`}>
          {panel === 'key' && (
            <KeyPicker
              index={index}
              code={keyAt(layer, selected)}
              layerIndex={layerIndex}
              layerNames={layerNames}
              macros={keymap.macros ?? []}
              onChange={(code) => edit(setKey(keymap, layerIndex, selected, code))}
            />
          )}
          {panel === 'macros' && <MacrosPanel keymap={keymap} onEdit={edit} />}
          {panel === 'combos' && <CombosPanel keymap={keymap} index={index} onEdit={edit} />}
          {panel === 'screens' && <ScreensPanel api={api} keymap={keymap} onEdit={edit} onOpenFirmware={() => setPanel('firmware')} />}
          {panel === 'settings' && <SettingsPanel keymap={keymap} onEdit={edit} />}
          {/* Stays mounted so a running build is not lost when changing tabs. */}
          <div hidden={panel !== 'firmware'}>
            <FirmwarePanel api={api} keymap={keymap} visible={panel === 'firmware'} onEdit={edit} onSave={save} />
          </div>
        </div>
      </main>
    </>
  );
}

function ConnectionText({ status }: { status: ReturnType<typeof useKeyboardStatus> }) {
  if (!status) return <span>Buscando el teclado…</span>;
  if (status.via) return <span>{status.product ?? 'Corne'} conectado, listo para cambios en vivo</span>;
  if (status.connected) return <span>{status.product ?? 'Corne'} conectado. {status.reason}</span>;
  return <span>No se detecta un Corne con VIA. Podés editar y guardar igual.</span>;
}
