import { spawn } from 'node:child_process';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { APPLICATION_FILE_MIME_TYPES } from '@cio/utils/constants/application';
import type { DocumentAddressTextSource } from '@cio/utils/constants/application';
import { extractStreetAddresses } from '@cio/utils/functions/document-address';

const COMMAND_TIMEOUT_MS = 20_000;
const TEXT_LIMIT = 20_000;
const PDF_PAGES = 2;

const SUPPORTED = new Set<string>(APPLICATION_FILE_MIME_TYPES);

export type DocumentTextRead = {
  text: string;
  source: DocumentAddressTextSource;
  confidence: number | null;
};

/**
 * Reads a proof-of-address file with local poppler and Tesseract.
 * PDFs use the text layer first. Images, and PDFs with no text layer, are OCR'd once and then once more after a grayscale pass.
 */
export async function readDocumentText(filePath: string, contentType: string): Promise<DocumentTextRead> {
  if (!SUPPORTED.has(contentType)) return { text: '', source: 'ocr', confidence: null };

  if (contentType === 'application/pdf') {
    const layer = await pdfTextLayer(filePath);
    if (layer.trim().length >= 20) return { text: clip(layer), source: 'pdf_text', confidence: null };

    const dir = await mkdtemp(path.join(tmpdir(), 'cio-address-'));
    try {
      await runCommand('pdftoppm', [
        '-png',
        '-r',
        '200',
        '-f',
        '1',
        '-l',
        String(PDF_PAGES),
        filePath,
        path.join(dir, 'page')
      ]);
      const pages = (await readdir(dir)).filter((name) => name.endsWith('.png')).sort();
      const read = await ocrPages(pages.map((name) => path.join(dir, name)));

      return { text: clip(read.text), source: 'ocr', confidence: read.confidence };
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }

  const dir = await mkdtemp(path.join(tmpdir(), 'cio-address-'));
  try {
    const png = path.join(dir, 'page.png');
    await runCommand('ffmpeg', ['-y', '-i', filePath, '-frames:v', '1', png]);
    const read = await ocrPages([png]);

    return { text: clip(read.text), source: 'ocr', confidence: read.confidence };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function ocrPages(pages: string[]): Promise<{ text: string; confidence: number | null }> {
  const first = await recognizePages(pages);
  if (extractStreetAddresses(first.text).length > 0) return first;

  const processed = await Promise.all(pages.map((page) => preprocess(page)));
  const second = await recognizePages(processed);

  return second.text.trim() ? second : first;
}

async function recognizePages(pages: string[]): Promise<{ text: string; confidence: number | null }> {
  const parts: string[] = [];
  const scores: number[] = [];
  for (const page of pages) {
    const read = await recognize(page);
    if (read.text.trim()) parts.push(read.text);
    if (read.confidence !== null) scores.push(read.confidence);
  }

  const confidence =
    scores.length > 0 ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null;

  return { text: parts.join('\n'), confidence };
}

async function recognize(imagePath: string): Promise<{ text: string; confidence: number | null }> {
  const output = await runCommand('tesseract', [imagePath, 'stdout', '--psm', '6', 'tsv']);
  const words: string[] = [];
  const scores: number[] = [];
  let lineKey = '';
  let lineWords: string[] = [];

  for (const row of output.stdout.split('\n')) {
    const columns = row.split('\t');
    if (columns.length < 12 || columns[0] === 'level') continue;

    const confidence = Number(columns[10]);
    const word = columns.slice(11).join('\t').trim();
    if (!word || !Number.isFinite(confidence) || confidence < 0) continue;

    const key = columns.slice(1, 5).join(':');
    if (key !== lineKey) {
      if (lineWords.length > 0) words.push(lineWords.join(' '));
      lineWords = [];
      lineKey = key;
    }
    lineWords.push(word);
    scores.push(confidence);
  }
  if (lineWords.length > 0) words.push(lineWords.join(' '));

  const mean = scores.length > 0 ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : null;

  return { text: words.join('\n'), confidence: mean };
}

async function preprocess(imagePath: string): Promise<string> {
  const output = imagePath.replace(/\.png$/, '.prep.png');
  await runCommand('ffmpeg', [
    '-y',
    '-i',
    imagePath,
    '-vf',
    'format=gray,scale=iw*2:ih*2:flags=lanczos,geq=lum=if(gt(lum(X\\,Y)\\,140)\\,255\\,0)',
    '-frames:v',
    '1',
    output
  ]);

  return output;
}

async function pdfTextLayer(filePath: string): Promise<string> {
  const output = await runCommand('pdftotext', [
    '-layout',
    '-enc',
    'UTF-8',
    '-f',
    '1',
    '-l',
    String(PDF_PAGES),
    filePath,
    '-'
  ]);

  return output.stdout;
}

function clip(value: string): string {
  return value.slice(0, TEXT_LIMIT);
}

function runCommand(command: string, args: string[]): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error(`${command} timed out`));
    }, COMMAND_TIMEOUT_MS);

    child.stdout.on('data', (chunk: Buffer) => {
      stdout.push(chunk);
    });
    child.stderr.on('data', (chunk: Buffer) => {
      if (stderr.length < 20) stderr.push(chunk);
    });
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        reject(new Error(`${command} exited ${code ?? 'unknown'}`));
        return;
      }

      resolve({ stdout: Buffer.concat(stdout).toString('utf8'), stderr: Buffer.concat(stderr).toString('utf8') });
    });
  });
}
