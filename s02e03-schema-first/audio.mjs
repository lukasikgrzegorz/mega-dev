import { spawn } from 'node:child_process';
import { resolve4 } from 'node:dns/promises';
import { readFile } from 'node:fs/promises';
import { get } from 'node:https';
import { BlockList, isIP } from 'node:net';
import { uploadedFile } from './tools.mjs';

const sampleRate = 16_000;
const maxDuration = 180;
const maxAudioBytes = 10 * 1024 * 1024;
const blocked = new BlockList();
for (const [address, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24],
  ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 3],
]) blocked.addSubnet(address, bits);

async function downloadAudio(url, redirects = 3) {
  if (url.protocol !== 'https:' || url.username || url.password ||
      url.port || isIP(url.hostname) || url.hostname.startsWith('[')) {
    throw new Error('Audio requires a public HTTPS hostname on port 443.');
  }
  const addresses = await resolve4(url.hostname);
  if (addresses.length === 0 || addresses.some(address => blocked.check(address))) {
    throw new Error('Audio URL must resolve to a public address.');
  }
  const response = await new Promise((resolve, reject) => {
    const request = get(url, {
      family: 4, autoSelectFamily: false, agent: false,
      lookup: (_host, _options, callback) => callback(null, addresses[0], 4),
      signal: AbortSignal.timeout(15_000),
    }, resolve);
    request.on('error', reject);
  });
  if ([301, 302, 303, 307, 308].includes(response.statusCode) && response.headers.location) {
    response.destroy();
    if (redirects === 0) throw new Error('Audio URL redirects too many times.');
    return downloadAudio(new URL(response.headers.location, url), redirects - 1);
  }
  if (response.statusCode !== 200) {
    response.destroy();
    throw new Error(`The audio server returned HTTP ${response.statusCode}.`);
  }
  const type = String(response.headers['content-type'] ?? '').split(';')[0].trim();
  if (type.startsWith('text/') || ['application/json', 'application/xhtml+xml'].includes(type)) {
    response.destroy();
    throw new Error(`The response is ${type}. Provide a direct link to an audio file.`);
  }
  if (Number(response.headers['content-length']) > maxAudioBytes) {
    response.destroy();
    throw new Error('Audio exceeds 10 MiB.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of response) {
    size += chunk.length;
    if (size > maxAudioBytes) throw new Error('Audio exceeds 10 MiB.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function decodeAudio(binary, audio) {
  return new Promise((resolve, reject) => {
    const decoder = spawn(binary, [
      '-v', 'error', '-protocol_whitelist', 'pipe', '-i', 'pipe:0', '-vn',
      '-t', String(maxDuration + 1), '-ac', '1', '-ar', String(sampleRate),
      '-f', 'f32le', 'pipe:1',
    ], { windowsHide: true, signal: AbortSignal.timeout(20_000) });
    const chunks = [];
    decoder.stdout.on('data', chunk => chunks.push(chunk));
    decoder.stderr.resume();
    decoder.stdin.on('error', error => {
      if (error.code !== 'EPIPE') reject(error);
    });
    decoder.on('error', reject);
    decoder.on('close', code => {
      if (code !== 0) return reject(new Error('The response could not be decoded as audio. Provide a direct link to a supported audio file.'));
      const pcm = Buffer.concat(chunks);
      if (pcm.length > maxDuration * sampleRate * 4) {
        return reject(new Error('Audio exceeds three minutes.'));
      }
      if (pcm.length === 0) return reject(new Error('Audio contains no samples.'));
      const samples = new Float32Array(pcm.length / 4);
      for (let i = 0; i < samples.length; i++) samples[i] = pcm.readFloatLE(i * 4);
      resolve(samples);
    });
    decoder.stdin.end(audio);
  });
}

function formatClockTimes(text) {
  // Only interpret compact digits as time when the surrounding words indicate a schedule.
  return text.replace(
    /(\b(?:opens?|closes?|starts?|ends?|begins?|leaves?|arrives?) at |\b(?:scheduled for|(?:the )?time is) )([01]?\d|2[0-3])([0-5]\d)(?=\s*(?:[.,!?;]|$|[ap]\.?m\.?\b))/gi,
    (_match, prefix, hour, minute) => `${prefix}${hour}:${minute}`,
  );
}

export function createTranscriber({ origin, files, modelPath }) {
  let pipeline;
  let busy = false;
  return async url => {
    let audio;
    if (url.origin === origin && url.pathname.startsWith('/files/')) {
      const file = await uploadedFile(files, url.pathname.slice('/files/'.length));
      if (!file) throw new Error('Uploaded file not found.');
      audio = await readFile(file.path);
    } else {
      audio = await downloadAudio(url);
    }
    if (busy) throw new Error('Another transcription is in progress.');
    busy = true;
    try {
      const { default: ffmpeg } = await import('ffmpeg-static');
      const samples = await decodeAudio(ffmpeg, audio);
      if (!pipeline) {
        const { env, pipeline: load } = await import('@huggingface/transformers');
        env.cacheDir = modelPath;
        pipeline = await load('automatic-speech-recognition', 'onnx-community/whisper-base', {
          dtype: 'q8',
        });
      }
      const output = await pipeline(samples, { return_timestamps: true, chunk_length_s: 25, language: 'en' });
      return output.chunks.map(({ text, timestamp }) => ({
        start: timestamp[0],
        end: timestamp[1] ?? samples.length / sampleRate,
        text: formatClockTimes(text.trim()),
      })).filter(segment => segment.text);
    } finally {
      busy = false;
    }
  };
}
