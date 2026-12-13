import {
  AUDIO_RENDER,
  type SfxDefinition,
  type SfxChirpLayer,
  type SfxLayer
} from "../config/audio-config";

/**
 * Web Audio concept: an OfflineAudioContext is an audio graph that renders to
 * memory as fast as the machine allows instead of playing through speakers.
 * We build each sound out of oscillators and filtered noise, render it once
 * into an AudioBuffer (raw samples), and from then on playing it is as cheap
 * as playing a loaded file. The rendering runs on the browser's audio thread,
 * so it does not block the game.
 */

/** White noise shared by every render. AudioBuffers are not tied to a context. */
export const createNoiseBuffer = (sampleRate: number): AudioBuffer => {
  const buffer = new AudioBuffer({
    length: Math.ceil(AUDIO_RENDER.NOISE_BUFFER_S * sampleRate),
    numberOfChannels: 1,
    sampleRate
  });
  const samples = buffer.getChannelData(0);

  for (let sampleIndex = 0; sampleIndex < samples.length; sampleIndex += 1) {
    samples[sampleIndex] = Math.random() * 2 - 1;
  }

  return buffer;
};

/** A looping noise source starting at a random point, so hits do not sound identical. */
export const createNoiseSource = (
  context: BaseAudioContext,
  noise: AudioBuffer
): AudioBufferSourceNode => {
  const source = context.createBufferSource();

  source.buffer = noise;
  source.loop = true;
  source.loopStart = 0;
  source.loopEnd = noise.duration;

  return source;
};

/**
 * Quick rise to `peak`, then a smooth decay to silence at `endS`. This one
 * shape covers blips, plucks and explosions.
 */
export const applyPluckEnvelope = (
  gain: AudioParam,
  startS: number,
  attackS: number,
  endS: number,
  peak: number
): void => {
  gain.setValueAtTime(AUDIO_RENDER.ENVELOPE_FLOOR, startS);
  gain.linearRampToValueAtTime(peak, startS + attackS);
  gain.exponentialRampToValueAtTime(AUDIO_RENDER.ENVELOPE_FLOOR, endS);
};

/** Scale the whole buffer so its loudest sample sits exactly at `targetPeak`. */
export const normalizePeak = (buffer: AudioBuffer, targetPeak: number): void => {
  let peak = 0;

  for (
    let channelIndex = 0;
    channelIndex < buffer.numberOfChannels;
    channelIndex += 1
  ) {
    const samples = buffer.getChannelData(channelIndex);

    for (let sampleIndex = 0; sampleIndex < samples.length; sampleIndex += 1) {
      peak = Math.max(peak, Math.abs(samples[sampleIndex]));
    }
  }

  if (peak <= AUDIO_RENDER.ENVELOPE_FLOOR) {
    return;
  }

  const scale = targetPeak / peak;

  for (
    let channelIndex = 0;
    channelIndex < buffer.numberOfChannels;
    channelIndex += 1
  ) {
    const samples = buffer.getChannelData(channelIndex);

    for (let sampleIndex = 0; sampleIndex < samples.length; sampleIndex += 1) {
      samples[sampleIndex] *= scale;
    }
  }
};

// Bake once at startup. Integrating the pitch per sample keeps the bright
// overtones aligned with the fundamental throughout the short upward slide.
function createChirp(context: OfflineAudioContext, layer: SfxChirpLayer): AudioBuffer {
  const rate = context.sampleRate;
  const buffer = context.createBuffer(1, Math.ceil(layer.durationS * rate), rate);
  const samples = buffer.getChannelData(0);
  const { peak, attackS, releaseS, releaseGain, durationS } = layer;
  const decayStart = peak?.atS ?? attackS;
  const decayGain = peak?.gain ?? 1;
  let phase = 0;

  for (let i = 0; i < samples.length; i += 1) {
    const t = i / rate;
    let hz = layer.startHz;
    if (peak && t < peak.atS) {
      hz *= (peak.hz / layer.startHz) ** (t / peak.atS);
    } else if (peak) {
      const progress = (t - peak.atS) / (durationS - peak.atS);
      hz = peak.hz * (layer.endHz / peak.hz) ** progress;
    }
    phase += (Math.PI * 2 * hz) / rate;

    let level: number;
    if (t < attackS) {
      level = t / attackS;
    } else if (t < decayStart) {
      level = 1 + (decayGain - 1) * ((t - attackS) / (decayStart - attackS));
    } else if (t < releaseS) {
      level = decayGain + (releaseGain - decayGain) * ((t - decayStart) / (releaseS - decayStart));
    } else {
      level = releaseGain * ((durationS - t) / (durationS - releaseS)) ** 2;
    }

    let value = 0;
    for (const [ratio, amplitude] of layer.harmonics) {
      value += Math.sin(phase * ratio) * amplitude;
    }
    samples[i] = value * level * layer.gain;
  }
  return buffer;
}

const scheduleLayer = (
  context: OfflineAudioContext,
  layer: SfxLayer,
  noise: AudioBuffer
): void => {
  if (layer.kind === "chirp") {
    const source = context.createBufferSource();
    source.buffer = createChirp(context, layer);
    source.connect(context.destination);
    source.start(layer.startS);
    return;
  }

  const endS = layer.startS + layer.durationS;
  const envelope = context.createGain();

  applyPluckEnvelope(envelope.gain, layer.startS, layer.attackS, endS, layer.gain);
  envelope.connect(context.destination);

  if (layer.kind === "tone") {
    const oscillator = context.createOscillator();

    oscillator.type = layer.wave;
    oscillator.frequency.setValueAtTime(layer.startHz, layer.startS);
    oscillator.frequency.exponentialRampToValueAtTime(layer.endHz, endS);
    oscillator.connect(envelope);
    oscillator.start(layer.startS);
    oscillator.stop(endS);
    return;
  }

  const source = createNoiseSource(context, noise);
  const filter = context.createBiquadFilter();

  filter.type = layer.filter;
  filter.Q.value = layer.q;
  filter.frequency.setValueAtTime(layer.startHz, layer.startS);
  filter.frequency.exponentialRampToValueAtTime(layer.endHz, endS);
  source.connect(filter);
  filter.connect(envelope);
  source.start(layer.startS, Math.random() * noise.duration);
  source.stop(endS);
};

/** Guarantees the last sample is silent even if a layer runs past the end. */
const fadeOutEnd = (buffer: AudioBuffer): void => {
  const samples = buffer.getChannelData(0);
  const fadeLength = Math.min(
    samples.length,
    Math.ceil(AUDIO_RENDER.SFX_END_FADE_S * buffer.sampleRate)
  );
  const fadeStart = samples.length - fadeLength;

  for (let fadeIndex = 0; fadeIndex < fadeLength; fadeIndex += 1) {
    samples[fadeStart + fadeIndex] *= 1 - (fadeIndex + 1) / fadeLength;
  }
};

export const renderSfx = async (
  definition: SfxDefinition,
  sampleRate: number,
  noise: AudioBuffer
): Promise<AudioBuffer> => {
  const context = new OfflineAudioContext(
    1,
    Math.ceil(definition.durationS * sampleRate),
    sampleRate
  );

  for (const layer of definition.layers) {
    scheduleLayer(context, layer, noise);
  }

  const buffer = await context.startRendering();

  normalizePeak(buffer, AUDIO_RENDER.SFX_PEAK);
  fadeOutEnd(buffer);

  return buffer;
};
