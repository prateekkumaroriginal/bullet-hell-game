import {
  AUDIO_RENDER,
  DRUM_HIT_CHAR,
  DRUM_SOUNDS,
  MUSIC_GRID,
  MUSIC_NOTE,
  MUSIC_STEPS_PER_BAR,
  MUSIC_THEORY,
  type MusicChord,
  type MusicDrums,
  type MusicPadVoice,
  type MusicPatternVoice,
  type MusicTrackDefinition
} from "../config/audio-config";
import { createNoiseSource, normalizePeak } from "./sound-synth";

const STEREO_CHANNEL_COUNT = 2;

/** Bar and step lengths in seconds for one track's tempo. */
type MusicTiming = {
  stepS: number;
  barS: number;
};

const midiToHz = (midi: number): number =>
  MUSIC_THEORY.A4_HZ *
  2 ** ((midi - MUSIC_THEORY.A4_MIDI) / MUSIC_THEORY.SEMITONES_PER_OCTAVE);

/** Chord tone `toneIndex` in semitones above the root, wrapping up an octave. */
const getChordToneOffset = (chord: MusicChord, toneIndex: number): number => {
  const toneCount = chord.intervals.length;

  return (
    chord.intervals[toneIndex % toneCount] +
    Math.floor(toneIndex / toneCount) * MUSIC_THEORY.SEMITONES_PER_OCTAVE
  );
};

/** Every note of one voice passes through a shared low-pass filter and level. */
const createVoiceBus = (
  context: OfflineAudioContext,
  cutoffHz: number,
  gain: number
): AudioNode => {
  const filter = context.createBiquadFilter();
  const level = context.createGain();

  filter.type = "lowpass";
  filter.frequency.value = cutoffHz;
  level.gain.value = gain;
  filter.connect(level);
  level.connect(context.destination);

  return filter;
};

const schedulePatternVoice = (
  context: OfflineAudioContext,
  voice: MusicPatternVoice,
  chords: readonly MusicChord[],
  timing: MusicTiming
): void => {
  const bus = createVoiceBus(context, voice.cutoffHz, voice.gain);

  chords.forEach((chord, barIndex) => {
    voice.pattern.forEach((toneIndex, stepIndex) => {
      if (toneIndex === null) {
        return;
      }

      const startS = barIndex * timing.barS + stepIndex * timing.stepS;
      const gateEndS = startS + voice.gateSteps * timing.stepS;
      const endS = gateEndS + MUSIC_NOTE.RELEASE_S;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();

      oscillator.type = voice.wave;
      oscillator.frequency.value = midiToHz(
        chord.rootMidi +
          voice.transposeSemitones +
          getChordToneOffset(chord, toneIndex)
      );
      // Quick attack, a gentle fade while the note is held, then a short
      // release so the oscillator never stops mid-wave (which would click).
      envelope.gain.setValueAtTime(AUDIO_RENDER.ENVELOPE_FLOOR, startS);
      envelope.gain.linearRampToValueAtTime(1, startS + MUSIC_NOTE.ATTACK_S);
      envelope.gain.exponentialRampToValueAtTime(
        MUSIC_NOTE.SUSTAIN_LEVEL,
        gateEndS
      );
      envelope.gain.exponentialRampToValueAtTime(
        AUDIO_RENDER.ENVELOPE_FLOOR,
        endS
      );
      oscillator.connect(envelope);
      envelope.connect(bus);
      oscillator.start(startS);
      oscillator.stop(endS);
    });
  });
};

const schedulePad = (
  context: OfflineAudioContext,
  pad: MusicPadVoice,
  chords: readonly MusicChord[],
  timing: MusicTiming
): void => {
  const bus = createVoiceBus(context, pad.cutoffHz, pad.gain);
  // One slightly flat copy on the left and one slightly sharp on the right.
  const sides = [-1, 1].map((direction) => {
    const panner = context.createStereoPanner();

    panner.pan.value = direction * pad.stereoSpread;
    panner.connect(bus);

    return { detuneCents: direction * pad.detuneCents, panner };
  });

  chords.forEach((chord, barIndex) => {
    const startS = barIndex * timing.barS;
    const holdEndS = startS + timing.barS;
    const endS = holdEndS + pad.releaseS;

    for (const side of sides) {
      const envelope = context.createGain();

      // Swell in, hold, fade out under the next bar's swell.
      envelope.gain.setValueAtTime(0, startS);
      envelope.gain.linearRampToValueAtTime(1, startS + pad.attackS);
      envelope.gain.setValueAtTime(1, holdEndS);
      envelope.gain.linearRampToValueAtTime(0, endS);
      envelope.connect(side.panner);

      for (const interval of chord.intervals) {
        const oscillator = context.createOscillator();

        oscillator.type = pad.wave;
        oscillator.frequency.value = midiToHz(
          chord.rootMidi + pad.transposeSemitones + interval
        );
        oscillator.detune.value = side.detuneCents;
        oscillator.connect(envelope);
        oscillator.start(startS);
        oscillator.stop(endS);
      }
    }
  });
};

/** Runs `scheduleHit` at the time of every `x` in the pattern, for every bar. */
const forEachDrumHit = (
  pattern: string,
  barCount: number,
  timing: MusicTiming,
  scheduleHit: (startS: number) => void
): void => {
  for (let barIndex = 0; barIndex < barCount; barIndex += 1) {
    for (let stepIndex = 0; stepIndex < MUSIC_STEPS_PER_BAR; stepIndex += 1) {
      if (pattern[stepIndex] === DRUM_HIT_CHAR) {
        scheduleHit(barIndex * timing.barS + stepIndex * timing.stepS);
      }
    }
  }
};

const scheduleNoiseHit = (
  context: OfflineAudioContext,
  noise: AudioBuffer,
  destination: AudioNode,
  startS: number,
  decayS: number,
  gain: number
): void => {
  const source = createNoiseSource(context, noise);
  const envelope = context.createGain();
  const endS = startS + decayS;

  envelope.gain.setValueAtTime(gain, startS);
  envelope.gain.exponentialRampToValueAtTime(AUDIO_RENDER.ENVELOPE_FLOOR, endS);
  source.connect(envelope);
  envelope.connect(destination);
  source.start(startS, Math.random() * noise.duration);
  source.stop(endS);
};

const scheduleDrums = (
  context: OfflineAudioContext,
  drums: MusicDrums,
  barCount: number,
  timing: MusicTiming,
  noise: AudioBuffer
): void => {
  const snareFilter = context.createBiquadFilter();
  const hatFilter = context.createBiquadFilter();

  snareFilter.type = "highpass";
  snareFilter.frequency.value = DRUM_SOUNDS.SNARE.HIGHPASS_HZ;
  snareFilter.connect(context.destination);
  hatFilter.type = "highpass";
  hatFilter.frequency.value = DRUM_SOUNDS.HAT.HIGHPASS_HZ;
  hatFilter.connect(context.destination);

  /** A sine that fades out, optionally dropping in pitch (the kick's "thump"). */
  const scheduleDrumTone = (
    startS: number,
    startHz: number,
    endHz: number,
    pitchDropS: number,
    decayS: number,
    gain: number
  ): void => {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const endS = startS + decayS;

    oscillator.frequency.setValueAtTime(startHz, startS);
    oscillator.frequency.exponentialRampToValueAtTime(endHz, startS + pitchDropS);
    envelope.gain.setValueAtTime(gain, startS);
    envelope.gain.exponentialRampToValueAtTime(AUDIO_RENDER.ENVELOPE_FLOOR, endS);
    oscillator.connect(envelope);
    envelope.connect(context.destination);
    oscillator.start(startS);
    oscillator.stop(endS);
  };

  forEachDrumHit(drums.kick, barCount, timing, (startS) => {
    scheduleDrumTone(
      startS,
      DRUM_SOUNDS.KICK.START_HZ,
      DRUM_SOUNDS.KICK.END_HZ,
      DRUM_SOUNDS.KICK.PITCH_DROP_S,
      DRUM_SOUNDS.KICK.DECAY_S,
      drums.kickGain
    );
  });
  forEachDrumHit(drums.snare, barCount, timing, (startS) => {
    scheduleNoiseHit(
      context,
      noise,
      snareFilter,
      startS,
      DRUM_SOUNDS.SNARE.DECAY_S,
      drums.snareGain
    );
    scheduleDrumTone(
      startS,
      DRUM_SOUNDS.SNARE.BODY_HZ,
      DRUM_SOUNDS.SNARE.BODY_HZ,
      DRUM_SOUNDS.SNARE.BODY_DECAY_S,
      DRUM_SOUNDS.SNARE.BODY_DECAY_S,
      drums.snareGain * DRUM_SOUNDS.SNARE.BODY_GAIN
    );
  });
  forEachDrumHit(drums.hat, barCount, timing, (startS) => {
    scheduleNoiseHit(
      context,
      noise,
      hatFilter,
      startS,
      DRUM_SOUNDS.HAT.DECAY_S,
      drums.hatGain
    );
  });
};

/**
 * Render one seamless music loop.
 *
 * Notes near the end of the loop ring on past it. Cutting them off would
 * click every time the loop restarts, so we render a little extra (the
 * "tail") and mix it back onto the start of the loop. The end then flows into
 * the beginning exactly as if the music had been playing all along.
 */
export const renderMusicTrack = async (
  track: MusicTrackDefinition,
  sampleRate: number,
  noise: AudioBuffer
): Promise<AudioBuffer> => {
  const stepS =
    MUSIC_THEORY.SECONDS_PER_MINUTE / track.bpm / MUSIC_GRID.STEPS_PER_BEAT;
  const timing: MusicTiming = { stepS, barS: stepS * MUSIC_STEPS_PER_BAR };
  const barCount = track.chords.length;
  const loopFrameCount = Math.round(timing.barS * barCount * sampleRate);
  const tailFrameCount = Math.min(
    loopFrameCount,
    Math.round(AUDIO_RENDER.MUSIC_TAIL_S * sampleRate)
  );
  const context = new OfflineAudioContext(
    STEREO_CHANNEL_COUNT,
    loopFrameCount + tailFrameCount,
    sampleRate
  );

  if (track.pad) {
    schedulePad(context, track.pad, track.chords, timing);
  }

  if (track.bass) {
    schedulePatternVoice(context, track.bass, track.chords, timing);
  }

  if (track.arp) {
    schedulePatternVoice(context, track.arp, track.chords, timing);
  }

  if (track.drums) {
    scheduleDrums(context, track.drums, barCount, timing, noise);
  }

  const rendered = await context.startRendering();
  const loop = new AudioBuffer({
    length: loopFrameCount,
    numberOfChannels: STEREO_CHANNEL_COUNT,
    sampleRate
  });

  for (
    let channelIndex = 0;
    channelIndex < STEREO_CHANNEL_COUNT;
    channelIndex += 1
  ) {
    const renderedSamples = rendered.getChannelData(channelIndex);
    const loopSamples = loop.getChannelData(channelIndex);

    loopSamples.set(renderedSamples.subarray(0, loopFrameCount));

    for (let tailIndex = 0; tailIndex < tailFrameCount; tailIndex += 1) {
      loopSamples[tailIndex] += renderedSamples[loopFrameCount + tailIndex];
    }
  }

  normalizePeak(loop, AUDIO_RENDER.MUSIC_PEAK);

  return loop;
};
