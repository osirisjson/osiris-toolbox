import { describe, it, expect, beforeEach } from 'vitest';
import { setColorEnabled, isColorEnabled, red, yellow, cyan, bold, dim } from '../../src/color.js';

describe('color', () => {
  beforeEach(() => {
    setColorEnabled(true);
  });

  it('wraps text with ANSI codes when enabled', () => {
    expect(red('err')).toBe('\x1b[31merr\x1b[39m');
    expect(yellow('warn')).toBe('\x1b[33mwarn\x1b[39m');
    expect(cyan('info')).toBe('\x1b[36minfo\x1b[39m');
    expect(bold('title')).toBe('\x1b[1mtitle\x1b[22m');
    expect(dim('faded')).toBe('\x1b[2mfaded\x1b[22m');
  });

  it('returns plain text when disabled', () => {
    setColorEnabled(false);
    expect(red('err')).toBe('err');
    expect(yellow('warn')).toBe('warn');
    expect(cyan('info')).toBe('info');
    expect(bold('title')).toBe('title');
    expect(dim('faded')).toBe('faded');
  });

  it('reports enabled state', () => {
    expect(isColorEnabled()).toBe(true);
    setColorEnabled(false);
    expect(isColorEnabled()).toBe(false);
  });
});
