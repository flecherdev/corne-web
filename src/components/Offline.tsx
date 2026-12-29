import { useEffect, useState } from 'preact/hooks';
import { CorneApi } from '../lib/api';
import { cliOriginFlag } from '../lib/origin';

const RETRY_INTERVAL = 3000;
/** Registered by `corne launcher install`, which only exists for Windows. */
const LAUNCH_URL = 'corne://serve';
const IS_WINDOWS = navigator.userAgent.includes('Windows');

export function Offline({ error, onRetry }: { error: string; onRetry: () => void }) {
  const [launched, setLaunched] = useState(false);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const check = async (): Promise<void> => {
      const found = document.hidden ? null : await CorneApi.connect();
      if (!active) return;
      if (found) onRetry();
      else timer = setTimeout(check, RETRY_INTERVAL);
    };
    timer = setTimeout(check, RETRY_INTERVAL);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [onRetry]);

  const flag = cliOriginFlag(window.location.origin);

  return (
    <main class="offline">
      <h1>Falta abrir corne-cli</h1>
      <p>Esta página le habla al teclado a través de corne-cli, que corre en tu PC. Se conecta sola apenas lo abrís.</p>
      {IS_WINDOWS && (
        <section>
          <button class="primary" onClick={() => {
            setLaunched(true);
            window.location.href = LAUNCH_URL;
          }}>Abrir corne-cli</button>
          <p class="hint" role="status">
            {launched ? 'Esperando a corne-cli. Si el navegador pregunta, aceptá abrirlo. Si no pasa nada, falta instalar el botón:' : 'La primera vez hay que instalar el botón, desde la carpeta donde tenés tus perfiles:'}
          </p>
          <pre>npm install -g corne-cli@latest{'\n'}corne launcher install{flag}</pre>
        </section>
      )}
      <section>
        <h2>{IS_WINDOWS ? 'O abrilo a mano' : 'Abrilo en una terminal'}</h2>
        <p>En la carpeta donde tenés tus perfiles:</p>
        <pre>{!IS_WINDOWS && 'npm install -g corne-cli@latest\n'}corne serve{flag}</pre>
        <button onClick={onRetry}>Reintentar</button>
      </section>
      {error && <p class="notice error" role="alert">{error}</p>}
      <p class="hint">Si ya está abierto, fijate que use el puerto 4242 y que el navegador no haya bloqueado el acceso a la red local. <a href="https://github.com/flecherdev/corne-web/blob/main/docs/USO.md#problemas-frecuentes">Más ayuda</a></p>
    </main>
  );
}
