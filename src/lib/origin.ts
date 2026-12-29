/** Origins corne-cli lets in by default. Any other one has to be allowed by name. */
const TRUSTED_ORIGIN = /^(https:\/\/flecherdev\.github\.io|http:\/\/(localhost|127\.0\.0\.1):\d+)$/;

/** What to add to `corne serve` or `corne launcher install` when this page is hosted at `origin`. */
export function cliOriginFlag(origin: string): string {
  return TRUSTED_ORIGIN.test(origin) ? '' : ` --origin ${origin}`;
}
