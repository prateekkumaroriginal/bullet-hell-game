import {
  AUDIO_VOLUME,
  MUSIC_MIX,
  MUSIC_TRACK_IDS,
  MUSIC_TRACKS,
  SFX_DEFINITIONS,
  SFX_IDS,
  XP_STREAK,
  type MusicTrackId,
  type SfxDefinition,
  type SfxId
} from "../config/audio-config";
import { renderMusicTrack } from "./music-synth";
import { createNoiseBuffer, renderSfx } from "./sound-synth";

const MS_PER_SECOND = 1000;
const ALL_SFX_IDS = Object.values(SFX_IDS);
const ALL_MUSIC_TRACK_IDS = Object.values(MUSIC_TRACK_IDS);
const GESTURE_EVENTS = ["pointerdown", "keydown"] as const;
// Widened so every definition exposes the same optional-free shape.
const SFX_DEFINITION_BY_ID: Record<SfxId, SfxDefinition> = SFX_DEFINITIONS;

export type AudioVolumes = {
  master: number;
  music: number;
  sfx: number;
};

/** The permanent part of the audio graph, built once. */
type AudioGraph = {
  context: AudioContext;
  master: GainNode;
  musicBus: GainNode;
  musicDuck: GainNode;
  musicFilter: BiquadFilterNode;
  sfxBus: GainNode;
  /** One fixed-level input per effect, so playing never creates a gain node. */
  sfxInputs: Record<SfxId, GainNode>;
};

type ActiveMusic = {
  source: AudioBufferSourceNode;
  gain: GainNode;
};

/**
 * All sound in the game goes through this one object.
 *
 * Why not Phaser's sound manager: this game puts Phaser's loop to sleep while
 * paused, and Phaser's looping music is re-armed from that loop, so music
 * would fall silent on the pause menu. The menus are also React, outside any
 * Phaser scene. Talking to the Web Audio API directly keeps audio independent
 * of the game loop; the browser's audio thread keeps time on its own.
 *
 * Web Audio concept: sound flows through a graph of nodes, like cables
 * between boxes. Ours is:
 *
 *   effect  -> its own level --------------------------> sfx bus --\
 *   music   -> fade -> low-pass filter -> duck -> music bus --------+-> master -> speakers
 *
 * The bus gains are the volume sliders. The filter and duck muffle the music
 * while the game is on hold.
 *
 * Everything is safe to call at any time: before the sounds have finished
 * rendering, or if audio could not start at all, calls simply do nothing.
 */
export class AudioEngine {
  private graph: AudioGraph | null = null;
  private readonly sfxBuffers = new Map<SfxId, AudioBuffer>();
  private readonly musicBuffers = new Map<MusicTrackId, AudioBuffer>();
  private xpStep = 0;
  private readonly lastPlayedAtS = new Map<SfxId, number>();
  private activeMusic: ActiveMusic | null = null;
  private desiredTrackId: MusicTrackId | null = null;

  /** Create the audio graph and start rendering sounds. Safe to call twice. */
  start(): void {
    if (this.graph) {
      return;
    }

    let context: AudioContext;

    try {
      context = new AudioContext({ latencyHint: "interactive" });
    } catch (error) {
      // No audio device, for example. The game stays fully playable, silently.
      console.warn("Audio is unavailable; continuing without sound.", error);
      return;
    }

    const master = context.createGain();
    const musicBus = context.createGain();
    const musicDuck = context.createGain();
    const musicFilter = context.createBiquadFilter();
    const sfxBus = context.createGain();
    const sfxInputs = {} as Record<SfxId, GainNode>;

    musicFilter.type = "lowpass";
    musicFilter.frequency.value = MUSIC_MIX.OPEN_CUTOFF_HZ;
    musicFilter.connect(musicDuck);
    musicDuck.connect(musicBus);
    musicBus.connect(master);
    sfxBus.connect(master);
    master.connect(context.destination);

    for (const sfxId of ALL_SFX_IDS) {
      const input = context.createGain();

      input.gain.value = SFX_DEFINITION_BY_ID[sfxId].volume;
      input.connect(sfxBus);
      sfxInputs[sfxId] = input;
    }

    this.graph = {
      context,
      master,
      musicBus,
      musicDuck,
      musicFilter,
      sfxBus,
      sfxInputs
    };

    document.addEventListener("visibilitychange", this.syncContextState);

    for (const eventName of GESTURE_EVENTS) {
      window.addEventListener(eventName, this.syncContextState);
    }

    this.syncContextState();
    void this.renderSounds(context);
  }

  /** Close the audio device. Used when the module is hot-reloaded in dev. */
  dispose(): void {
    const graph = this.graph;

    if (!graph) {
      return;
    }

    document.removeEventListener("visibilitychange", this.syncContextState);

    for (const eventName of GESTURE_EVENTS) {
      window.removeEventListener(eventName, this.syncContextState);
    }

    this.graph = null;
    this.activeMusic = null;
    this.desiredTrackId = null;
    this.sfxBuffers.clear();
    this.musicBuffers.clear();
    this.lastPlayedAtS.clear();
    void graph.context.close().catch(() => undefined);
  }

  /**
   * Play a one-shot effect. `rate` changes speed and pitch together
   * (0.5 = an octave lower and twice as long).
   *
   * This runs on hot paths (every bullet hit), so it does the minimum: one
   * throttle check and one source node. A source node is the one thing Web
   * Audio requires per play; it is built for that and frees itself when done.
   */
  playSfx(sfxId: SfxId, rate = 1): void {
    const graph = this.graph;
    const buffer = this.sfxBuffers.get(sfxId);

    // Not "running" means hidden or not yet unlocked: skip rather than queue,
    // or every skipped sound would burst out at once later.
    if (!graph || !buffer || graph.context.state !== "running") {
      return;
    }

    const definition = SFX_DEFINITION_BY_ID[sfxId];
    const nowS = graph.context.currentTime;
    const lastPlayedAtS = this.lastPlayedAtS.get(sfxId);

    // The throttle also caps how many copies can overlap: a wave of enemies
    // dying on one frame makes one explosion sound, not fifty.
    if (
      lastPlayedAtS !== undefined &&
      (nowS - lastPlayedAtS) * MS_PER_SECOND < definition.minIntervalMs
    ) {
      return;
    }

    if (sfxId === SFX_IDS.EXPERIENCE_COLLECTED) {
      this.xpStep =
        lastPlayedAtS !== undefined && nowS - lastPlayedAtS <= XP_STREAK.WINDOW_S
          ? Math.min(this.xpStep + 1, XP_STREAK.MAX_STEPS)
          : 0;
      rate *= XP_STREAK.STEP_RATE ** this.xpStep;
    }
    this.lastPlayedAtS.set(sfxId, nowS);

    const source = graph.context.createBufferSource();

    source.buffer = buffer;
    source.playbackRate.value =
      rate * (1 + (Math.random() * 2 - 1) * definition.rateJitter);
    source.connect(graph.sfxInputs[sfxId]);
    source.start();
  }

  /** Crossfade to a music track, or to silence with `null`. */
  setMusicTrack(
    trackId: MusicTrackId | null,
    fadeS: number = MUSIC_MIX.CROSSFADE_S
  ): void {
    if (trackId === this.desiredTrackId) {
      return;
    }

    this.desiredTrackId = trackId;
    this.fadeOutActiveMusic(fadeS);

    if (trackId) {
      this.startTrack(trackId, fadeS);
    }
  }

  /** Muffle and quieten the music while the game is on hold. */
  setMusicMuffled(isMuffled: boolean): void {
    const graph = this.graph;

    if (!graph) {
      return;
    }

    const nowS = graph.context.currentTime;

    graph.musicFilter.frequency.setTargetAtTime(
      isMuffled ? MUSIC_MIX.MUFFLED_CUTOFF_HZ : MUSIC_MIX.OPEN_CUTOFF_HZ,
      nowS,
      MUSIC_MIX.MUFFLE_TIME_CONSTANT_S
    );
    graph.musicDuck.gain.setTargetAtTime(
      isMuffled ? MUSIC_MIX.MUFFLED_GAIN : 1,
      nowS,
      MUSIC_MIX.MUFFLE_TIME_CONSTANT_S
    );
  }

  /** Apply volume levels, each 0-1. */
  setVolumes(volumes: AudioVolumes): void {
    const graph = this.graph;

    if (!graph) {
      return;
    }

    const nowS = graph.context.currentTime;

    // `setTargetAtTime` glides to the new level instead of jumping, which
    // would be heard as a click.
    graph.master.gain.setTargetAtTime(
      volumes.master,
      nowS,
      AUDIO_VOLUME.RAMP_TIME_CONSTANT_S
    );
    graph.musicBus.gain.setTargetAtTime(
      volumes.music,
      nowS,
      AUDIO_VOLUME.RAMP_TIME_CONSTANT_S
    );
    graph.sfxBus.gain.setTargetAtTime(
      volumes.sfx,
      nowS,
      AUDIO_VOLUME.RAMP_TIME_CONSTANT_S
    );
  }

  /**
   * Silence everything while the window is hidden, and wake the audio device
   * when it is visible. Also runs on the first click or key press, in case the
   * browser refused to start audio before any input.
   */
  private readonly syncContextState = (): void => {
    const context = this.graph?.context;

    if (!context || context.state === "closed") {
      return;
    }

    if (document.hidden) {
      if (context.state === "running") {
        void context.suspend().catch(() => undefined);
      }

      return;
    }

    if (context.state !== "running") {
      void context.resume().catch(() => undefined);
    }
  };

  private async renderSounds(context: AudioContext): Promise<void> {
    try {
      const noise = createNoiseBuffer(context.sampleRate);

      // Effects first: they are tiny and the first click may need one.
      await Promise.all(
        ALL_SFX_IDS.map(async (sfxId) => {
          const buffer = await renderSfx(
            SFX_DEFINITION_BY_ID[sfxId],
            context.sampleRate,
            noise
          );

          if (this.graph?.context === context) {
            this.sfxBuffers.set(sfxId, buffer);
          }
        })
      );

      // The wanted track renders first so music starts as early as possible.
      const trackIds = [...ALL_MUSIC_TRACK_IDS].sort(
        (first, second) =>
          Number(second === this.desiredTrackId) -
          Number(first === this.desiredTrackId)
      );

      for (const trackId of trackIds) {
        const buffer = await renderMusicTrack(
          MUSIC_TRACKS[trackId],
          context.sampleRate,
          noise
        );

        // Disposed while rendering (dev hot reload): drop the result.
        if (this.graph?.context !== context) {
          return;
        }

        this.musicBuffers.set(trackId, buffer);

        if (this.desiredTrackId === trackId && !this.activeMusic) {
          this.startTrack(trackId, MUSIC_MIX.CROSSFADE_S);
        }
      }
    } catch (error) {
      console.warn("Some sounds failed to render and will stay silent.", error);
    }
  }

  private startTrack(trackId: MusicTrackId, fadeS: number): void {
    const graph = this.graph;
    const buffer = this.musicBuffers.get(trackId);

    // Buffer not rendered yet: `renderSounds` starts the track when it lands.
    if (!graph || !buffer) {
      return;
    }

    const nowS = graph.context.currentTime;
    const source = graph.context.createBufferSource();
    const gain = graph.context.createGain();

    source.buffer = buffer;
    // The browser loops the buffer itself, sample-accurately, with no help
    // from the game loop.
    source.loop = true;
    gain.gain.setValueAtTime(0, nowS);
    gain.gain.linearRampToValueAtTime(MUSIC_TRACKS[trackId].volume, nowS + fadeS);
    source.connect(gain);
    gain.connect(graph.musicFilter);
    source.start();
    this.activeMusic = { source, gain };
  }

  private fadeOutActiveMusic(fadeS: number): void {
    const graph = this.graph;
    const music = this.activeMusic;

    if (!graph || !music) {
      return;
    }

    const nowS = graph.context.currentTime;

    this.activeMusic = null;
    // Freeze any fade-in still in progress, then fade down from there.
    music.gain.gain.cancelAndHoldAtTime(nowS);
    music.gain.gain.linearRampToValueAtTime(0, nowS + fadeS);
    music.source.stop(nowS + fadeS);
    music.source.onended = () => {
      music.gain.disconnect();
    };
  }
}

export const audioEngine = new AudioEngine();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    audioEngine.dispose();
  });
}
