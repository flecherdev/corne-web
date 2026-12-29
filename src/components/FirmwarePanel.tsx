import { useEffect, useRef, useState } from 'preact/hooks';
import type { ApiError, CorneApi } from '../lib/api';
import { setConfig } from '../lib/keymap';
import type { Build, FirmwareEnvironment, Keymap } from '../lib/types';

interface Props {
  api: CorneApi;
  keymap: Keymap;
  visible: boolean;
  onEdit: (keymap: Keymap) => void;
  onSave: () => Promise<void>;
}

const POLL_INTERVAL = 1000;
const BOOTLOADER_INTERVAL = 3000;

export function FirmwarePanel({ api, keymap, visible, onEdit, onSave }: Props) {
  const [environment, setEnvironment] = useState<FirmwareEnvironment | null>(null);
  const [build, setBuild] = useState<Build | null>(null);
  const [volume, setVolume] = useState<string | null>(null);
  const [copies, setCopies] = useState(0);
  const [copying, setCopying] = useState(false);
  const [error, setError] = useState('');
  const log = useRef<HTMLPreElement>(null);

  const running = build?.state === 'running';
  const ready = build?.state === 'succeeded';
  const viaEnabled = keymap.config?.via?.enabled === true;

  useEffect(() => {
    if (visible) api.firmware().then(setEnvironment, (failure: ApiError) => setError(failure.message));
  }, [api, visible]);

  useEffect(() => {
    if (!running || !build) return;
    const timer = setTimeout(async () => {
      try {
        const next = await api.build(build.id, build.nextLine);
        setBuild({ ...next, log: [...build.log, ...next.log] });
      } catch (failure) {
        setError((failure as ApiError).message);
        setBuild(null);
      }
    }, POLL_INTERVAL);
    return () => clearTimeout(timer);
  }, [api, build, running]);

  useEffect(() => {
    log.current?.scrollTo(0, log.current.scrollHeight);
  }, [build]);

  useEffect(() => {
    if (!ready || !visible) return;
    let active = true;
    const check = (): void => {
      api.bootloader().then((found) => active && setVolume(found.volume), () => active && setVolume(null));
    };
    check();
    const timer = setInterval(check, BOOTLOADER_INTERVAL);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [api, ready, visible]);

  const start = async (): Promise<void> => {
    setError('');
    setCopies(0);
    try {
      await onSave();
      setBuild(await api.startBuild(keymap.name));
    } catch (failure) {
      const { message, details = [] } = failure as ApiError;
      setError([message, ...details].join(' '));
    }
  };

  const copy = async (): Promise<void> => {
    if (!build) return;
    setError('');
    setCopying(true);
    try {
      await api.flash(build.id);
      setCopies((n) => n + 1);
      setVolume(null);
    } catch (failure) {
      setError((failure as ApiError).message);
    } finally {
      setCopying(false);
    }
  };

  return (
    <div class="columns">
      <section>
        <h2>Instalar en el teclado</h2>
        <p>Hace falta la primera vez, y cada vez que cambies macros, combos, pantallas o ajustes. Para cambiar teclas alcanza con Aplicar al teclado.</p>
        <label class="check">
          <input id="via" type="checkbox" checked={viaEnabled} onChange={(e) => onEdit(setConfig(keymap, { via: { enabled: e.currentTarget.checked } }))} />
          Incluir VIA, para cambiar teclas sin reinstalar
        </label>

        {!viaEnabled && <p class="hint">Sin VIA vas a tener que reinstalar el firmware por cada cambio de teclas.</p>}

        {environment && (!environment.qmkHome || !environment.qmkCli) && (
          <div class="notice warning">
            <p>{!environment.qmkCli ? 'No se encontró el comando qmk.' : 'No se encontró la carpeta qmk_firmware.'} Hace falta instalar <a href="https://docs.qmk.fm/newbs_getting_started">QMK</a>; en Windows, QMK MSYS.</p>
          </div>
        )}

        <button class="primary" onClick={start} disabled={running || copying}>{running ? 'Compilando…' : ready ? 'Volver a compilar' : 'Compilar firmware'}</button>
        {error && <p class="notice error" role="alert">{error}</p>}

        {ready && (
          <div class="flash">
            <h3>Copiarlo a cada mitad</h3>
            <ol>
              <li>Desconectá el cable que une las mitades y enchufá una por USB.</li>
              <li>Tocá dos veces RESET, o enchufala con BOOT apretado.</li>
              <li>Cuando aparezca acá, copiá el firmware. Después repetí con la otra.</li>
            </ol>
            <button class="primary" onClick={copy} disabled={!volume || copying}>
              {copying ? 'Copiando…' : volume ? `Copiar a ${volume}` : 'Esperando una mitad en modo bootloader…'}
            </button>
            {copies > 0 && <p class="notice ok">{copies === 1 ? 'Copiado a una mitad. Se reinicia sola.' : `Copiado ${copies} veces.`}</p>}
          </div>
        )}
      </section>
      {build && (
        <section>
          <h2>{running ? 'Compilando' : ready ? 'Firmware listo' : 'No compiló'}</h2>
          {running && <BuildTime key={build.id} />}
          {build.error && <p class="notice error">{build.error}</p>}
          <pre class="log" ref={log} tabIndex={0}>{build.log.join('\n')}</pre>
        </section>
      )}
    </div>
  );
}

/** QMK goes quiet for minutes, so something has to show that it is still working. */
function BuildTime() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div>
      <p>
        Van {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}. En Windows suele tardar entre 2 y 4 minutos.
      </p>
      <p class="hint">QMK puede avisar que promicro_rp2040 es "deprecated" y después no escribir nada por un rato. Es normal: dejá abiertas esta página y la ventana de corne-cli.</p>
    </div>
  );
}
