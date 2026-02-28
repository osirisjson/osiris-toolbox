/**
 * OSIRIS JSON ANSI color helpers with a global enable/disable toggle.
 *
 * When disabled (e.g. `--color never` or non-TTY), all color functions
 * become identity pass-throughs. No external dependencies.
 */
let enabled = true;

export function setColorEnabled(value: boolean): void {
  enabled = value;
}

export function isColorEnabled(): boolean {
  return enabled;
}

function wrap(code: string, reset: string): (text: string) => string {
  return (text: string) => (enabled ? `\x1b[${code}m${text}\x1b[${reset}m` : text);
}

export const red = wrap('31', '39');
export const green = wrap('32', '39');
export const yellow = wrap('33', '39');
export const cyan = wrap('36', '39');
export const bold = wrap('1', '22');
export const dim = wrap('2', '22');
