/**
 * Input resolution and file reading for the OSIRIS JSON CLI.
 *
 * Handles three input modes: individual file paths, non-recursive
 * directory expansion (`.json` files only), and stdin (`-`).
 * All paths are normalized to forward slashes for deterministic output.
 */
import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { OperationalError } from './types.js';

/** Normalize path separators to forward slashes for deterministic output. */
export function normalizePath(p: string): string {
  return p.replace(/\\/g, '/');
}

export interface InputEntry {
  file: string;
}

/**
 * Expand input patterns to a sorted list of file paths.
 * Directories are expanded non-recursively to .json files.
 */
export async function resolveInputs(inputs: string[]): Promise<InputEntry[]> {
  const entries: InputEntry[] = [];

  for (const input of inputs) {
    if (input === '-') {
      entries.push({ file: '-' });
      continue;
    }

    try {
      const s = await stat(input);
      if (s.isDirectory()) {
        const children = await readdir(input);
        const jsonFiles = children
          .filter((f) => f.endsWith('.json'))
          .sort();
        for (const child of jsonFiles) {
          entries.push({ file: normalizePath(join(input, child)) });
        }
      } else {
        entries.push({ file: normalizePath(input) });
      }
    } catch {
      // file/dir not found - still add it so the runner can produce an operational error
      entries.push({ file: normalizePath(input) });
    }
  }

  // Sort non-stdin entries lexicographically, keep stdin entries in place
  const stdinEntries = entries.filter((e) => e.file === '-');
  const fileEntries = entries.filter((e) => e.file !== '-');
  fileEntries.sort((a, b) => a.file.localeCompare(b.file));

  return [...fileEntries, ...stdinEntries];
}

// Read file content, returning either the text or an operational error
export async function readFileContent(
  filePath: string,
): Promise<{ content: string } | { error: OperationalError }> {
  try {
    const content = await readFile(filePath, 'utf-8');
    return { content };
  } catch (err: unknown) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === 'ENOENT') {
      return {
        error: {
          kind: 'file_not_found',
          message: `File not found: ${filePath}`,
        },
      };
    }
    return {
      error: {
        kind: 'read_error',
        message: `Cannot read file: ${filePath} (${code ?? 'unknown error'})`,
      },
    };
  }
}

// Read all of stdin into a string
export async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks).toString('utf-8');
}
