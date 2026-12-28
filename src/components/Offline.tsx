/** corne-cli only trusts the dev server and itself; a page hosted elsewhere has to be allowed by name. */
const TRUSTED_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1):/;

function serveCommand(origin: string): string {
  return TRUSTED_ORIGIN.test(origin) ? 'corne serve' : `corne serve --origin ${origin}`;
}

export function Offline({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <main class="offline">
      <h1>Falta abrir corne-cli</h1>
      <p>Esta página le habla al teclado a través de corne-cli, que corre en tu PC. Abrí una terminal en la carpeta donde tenés tus perfiles y ejecutá:</p>
      <pre>{serveCommand(window.location.origin)}</pre>
      <button class="primary" onClick={onRetry}>Reintentar</button>
      {error && <p class="notice error" role="alert">{error}</p>}
      <p class="hint">Si ya está abierto, fijate que use el puerto 4242 y que el navegador no haya bloqueado el acceso a la red local.</p>
    </main>
  );
}
