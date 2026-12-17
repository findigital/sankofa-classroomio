import { spawn } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  chooseDocumentAddress,
  extractStreetAddresses,
  statusForMatchedAddress
} from '@cio/utils/functions/document-address';

import { readDocumentText } from './document-text';

const FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf';
const TYPED = '4800 Nannie Helen Burroughs Ave NE, Washington, DC 20019';

type SampleResult = {
  name: string;
  status: string;
  source: string;
  address: string;
  confidence: number | null;
};

describe('real OCR on synthetic proof documents', () => {
  it('reads generated bills and leases', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'cio-ocr-samples-'));
    const results: SampleResult[] = [];

    results.push(
      await readSample(
        'utility-png',
        path.join(dir, 'utility.png'),
        'image/png',
        TYPED,
        'eligible',
        await renderPng(path.join(dir, 'utility.png'), [
          'East River Power',
          'avery.example@example.com',
          'Account 100200300',
          'Service address',
          '4800 Nannie Helen Burroughs Ave NE',
          'Washington DC 20019'
        ])
      )
    );
    results.push(
      await readSample(
        'lease-png',
        path.join(dir, 'lease.png'),
        'image/png',
        TYPED,
        'eligible',
        await renderPng(path.join(dir, 'lease.png'), [
          'Residential lease',
          'Lessee jordan.example@example.com',
          '4800 Nannie Helen Burroughs Avenue NE Apt 4',
          'Washington DC 20019'
        ])
      )
    );
    results.push(
      await readSample(
        'quadrant-png',
        path.join(dir, 'quadrant.png'),
        'image/png',
        TYPED,
        'outside',
        await renderPng(path.join(dir, 'quadrant.png'), ['4800 Nannie Helen Burroughs Ave NW', 'Washington DC 20019'])
      )
    );
    const textPdf = path.join(dir, 'bill.pdf');
    await writeFile(
      textPdf,
      textLayerPdf([
        'Billing office',
        '1600 Pennsylvania Ave NW',
        'Service location',
        '4800 Nannie Helen Burroughs Ave NE',
        'avery.example@example.com'
      ])
    );
    results.push(await readSample('text-pdf', textPdf, 'application/pdf', TYPED, 'eligible'));

    const typoPdf = path.join(dir, 'typo.pdf');
    await writeFile(typoPdf, textLayerPdf(['4800 Nannie Helen Burrough Ave NE', 'Washington DC 20019']));
    results.push(await readSample('typo-pdf', typoPdf, 'application/pdf', TYPED, 'eligible'));

    const blurPath = path.join(dir, 'blur.png');
    await renderPng(path.join(dir, 'blur-source.png'), ['4800 Nannie Helen Burroughs Ave NE']);
    await run('ffmpeg', [
      '-y',
      '-i',
      path.join(dir, 'blur-source.png'),
      '-vf',
      'boxblur=24:4,scale=280:80',
      '-frames:v',
      '1',
      blurPath
    ]);
    results.push(await readSample('blurry-png', blurPath, 'image/png', TYPED, 'eligible'));

    for (const result of results) {
      console.info(
        `ocr sample ${result.name}: status=${result.status} source=${result.source} address=${result.address} confidence=${result.confidence ?? 'none'}`
      );
    }

    expect(results.find((result) => result.name === 'utility-png')).toMatchObject({
      status: 'match',
      source: 'ocr',
      address: '4800 Nannie Helen Burroughs Avenue NE'
    });
    expect(results.find((result) => result.name === 'lease-png')).toMatchObject({
      status: 'match',
      source: 'ocr'
    });
    expect(results.find((result) => result.name === 'quadrant-png')).toMatchObject({
      status: 'different',
      source: 'ocr'
    });
    expect(results.find((result) => result.name === 'text-pdf')).toMatchObject({
      status: 'match',
      source: 'pdf_text',
      confidence: null,
      address: '4800 Nannie Helen Burroughs Avenue NE'
    });
    expect(results.find((result) => result.name === 'typo-pdf')).toMatchObject({
      status: 'match',
      source: 'pdf_text'
    });
    expect(results.find((result) => result.name === 'blurry-png')?.status).toBe('unreadable');
    expect(results.every((result) => !result.address.includes('@'))).toBe(true);
  }, 60_000);
});

async function readSample(
  name: string,
  filePath: string,
  contentType: string,
  typedAddress: string,
  wardStatus: 'eligible' | 'outside',
  ready?: Promise<void>
): Promise<SampleResult> {
  await ready;
  const read = await readDocumentText(filePath, contentType);
  const addresses = extractStreetAddresses(read.text).map((address) => address.display);
  const extracted = chooseDocumentAddress({
    textFound: read.text.trim().length > 0,
    extracted: addresses,
    typedAddress
  });
  const status =
    extracted.kind === 'unreadable'
      ? 'unreadable'
      : extracted.kind === 'different'
        ? 'different'
        : statusForMatchedAddress(wardStatus);

  return {
    name,
    status,
    source: read.source,
    address: extracted.kind === 'unreadable' ? '' : extracted.address,
    confidence: read.confidence
  };
}

async function renderPng(filePath: string, lines: string[]): Promise<void> {
  const filters = lines
    .map((line, index) => {
      const text = line.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/,/g, '\\,');
      return `drawtext=fontfile=${FONT}:text='${text}':fontsize=42:fontcolor=black:x=48:y=${70 + index * 64}`;
    })
    .join(',');
  await run('ffmpeg', [
    '-y',
    '-f',
    'lavfi',
    '-i',
    'color=c=white:s=1600x900',
    '-vf',
    filters,
    '-frames:v',
    '1',
    filePath
  ]);
}

function textLayerPdf(lines: string[]): Buffer {
  const commands = lines
    .map((line, index) => `BT /F1 18 Tf 72 ${740 - index * 28} Td (${escapePdf(line)}) Tj ET`)
    .join('\n');
  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    `3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj`,
    `4 0 obj << /Length ${commands.length} >> stream\n${commands}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj'
  ];
  let body = '%PDF-1.4\n';
  const offsets = [0];
  for (const object of objects) {
    offsets.push(body.length);
    body += `${object}\n`;
  }
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n`;
  body += '0000000000 65535 f \n';
  for (const offset of offsets.slice(1)) {
    body += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  body += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;

  return Buffer.from(body);
}

function escapePdf(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function run(command: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    const errors: Buffer[] = [];
    child.stderr.on('data', (chunk: Buffer) => {
      if (errors.length < 10) errors.push(chunk);
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`${command} exited ${code ?? 'unknown'}`));
    });
  });
}
