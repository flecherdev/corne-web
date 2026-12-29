# Arquitectura

```
Navegador ── corne-web (sitio estático)
    │ HTTP, 127.0.0.1:4242
    ▼
corne-cli serve ── perfiles JSON
    ├── USB, protocolo VIA ──► teclado
    └── qmk compile ──► UF2 ──► RPI-RP2
```

La web no toca el USB ni los archivos: todo pasa por la API de corne-cli. Así hay una sola tabla de teclas, un solo generador de firmware y las mismas validaciones que en la terminal. El contrato está en [API_LOCAL.md](https://github.com/flecherdev/corne-cli/blob/main/docs/tecnica/API_LOCAL.md).

La llamada sale del navegador, no del servidor que aloja la página. Por eso funciona con la web en una Raspberry Pi y el teclado en tu PC.

## Código

Astro genera una página estática con una sola isla de Preact, `App.tsx`.

- `src/lib/`: lógica sin interfaz, la que cubren los tests.
  - `api.ts`: cliente de la API. Usa `127.0.0.1:4242`; si la página está en esta PC, prueba antes su propia dirección.
  - `keymap.ts`: cambios sobre un perfil. Cada función devuelve uno nuevo.
  - `history.ts`: deshacer y rehacer, como lista de versiones.
  - `action.ts`: traduce entre un keycode y lo que muestra el editor (tecla, capa, atajo, macro).
  - `origin.ts`: si la dirección de la página necesita `--origin`.
  - `geometry.ts`: posición de las 42 teclas.
  - `types.ts`: los tipos que comparte con la API. Si cambia el contrato, se cambia acá.
- `src/components/`: `App` conecta y elige perfil; `Editor` tiene el estado y las solapas; el resto es un componente por panel.

## Decisiones

- **El botón Abrir corne-cli** usa un enlace `corne://` que registra `corne launcher install`. El navegador no avisa si el enlace existe, así que la pantalla muestra siempre cómo instalarlo y consulta la API cada 3 segundos.
- **`Editor` guarda el perfil entero** y los paneles reciben `keymap` y `onEdit`. Deshacer funciona en todos sin código propio.
- **La validación es de corne-cli.** La web la pide con cada cambio y muestra el resultado, sin repetir reglas.
- **`FirmwarePanel` queda montado** al cambiar de solapa, para no perder una compilación en curso.
- **Lo que la web no conoce se conserva.** Al editar `config` se mezcla con lo que había, así un perfil hecho con un corne-cli más nuevo no pierde opciones.

## Probar

```bash
npm test         # src/lib
npm run check    # tipos
npm run build
```

Con `npm run dev` hace falta `corne serve` en otra terminal. corne-cli ya permite el puerto 4321; para otro, usá `--origin`. `PUBLIC_CORNE_API` apunta la web a otra dirección de la API al compilar.
