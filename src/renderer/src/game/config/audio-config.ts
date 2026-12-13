/**
 * Audio-only tuning. Nothing here changes gameplay outcomes.
 *
 * There are no audio files in this project yet: every sound effect and music
 * loop is described here as data and synthesized once at startup (see
 * `game/audio`). Changing how something sounds means editing numbers in this
 * file, not code.
 */

export const SFX_IDS = {
  WEAPON_FIRE: "weaponFire",
  ENEMY_HIT: "enemyHit",
  ENEMY_KILLED: "enemyKilled",
  ENEMY_FIRE: "enemyFire",
  BOSS_WARNING: "bossWarning",
  BOSS_PHASE: "bossPhase",
  BOSS_DEFEATED: "bossDefeated",
  PLAYER_DAMAGED: "playerDamaged",
  PLAYER_DASH: "playerDash",
  ENEMY_LUNGE: "enemyLunge",
  BOSS_PULL: "bossPull",
  PLAYER_DESTROYED: "playerDestroyed",
  EXPERIENCE_COLLECTED: "experienceCollected",
  HEALTH_COLLECTED: "healthCollected",
  CHAIN_ARC: "chainArc",
  LEVEL_UP: "levelUp",
  SKILL_PICKED: "skillPicked",
  WAVE_START: "waveStart",
  STAGE_CLEAR: "stageClear",
  PAUSE: "pause",
  RESUME: "resume",
  UI_FOCUS: "uiFocus",
  UI_CONFIRM: "uiConfirm",
  STAT_TICK: "statTick"
} as const;

export type SfxId = (typeof SFX_IDS)[keyof typeof SFX_IDS];

export const MUSIC_TRACK_IDS = {
  MENU: "menu",
  RUN: "run"
} as const;

export type MusicTrackId = (typeof MUSIC_TRACK_IDS)[keyof typeof MUSIC_TRACK_IDS];

/** Volume settings are stored as whole steps so they never drift (0.1 + 0.2...). */
export const AUDIO_VOLUME = {
  STEP_COUNT: 10,
  /**
   * Loudness is not linear to the ear. Squaring the 0-1 slider position makes
   * each step feel like an even change instead of bunching up near the top.
   */
  CURVE_EXPONENT: 2,
  /** Volume changes glide over roughly this long so they never click. */
  RAMP_TIME_CONSTANT_S: 0.03
} as const;

export const MUSIC_MIX = {
  CROSSFADE_S: 1.2,
  /** The run track drops out quickly when the ship is destroyed. */
  DEATH_FADE_S: 0.5,
  /** While the world is on hold the music sounds like it is in the next room. */
  MUFFLED_CUTOFF_HZ: 520,
  OPEN_CUTOFF_HZ: 20000,
  MUFFLED_GAIN: 0.6,
  MUFFLE_TIME_CONSTANT_S: 0.12
} as const;

export const AUDIO_RENDER = {
  /** Loudest sample of every rendered sound, leaving headroom below 1. */
  SFX_PEAK: 0.9,
  MUSIC_PEAK: 0.85,
  /** Envelopes decay to this level (-80 dB): inaudible, so stopping is silent. */
  ENVELOPE_FLOOR: 0.0001,
  /** Safety fade on the last moments of a sound effect. */
  SFX_END_FADE_S: 0.004,
  NOISE_BUFFER_S: 1,
  /** Extra time rendered after a music loop, then folded back onto its start. */
  MUSIC_TAIL_S: 1.5
} as const;

export const MUSIC_THEORY = {
  A4_MIDI: 69,
  A4_HZ: 440,
  SEMITONES_PER_OCTAVE: 12,
  SECONDS_PER_MINUTE: 60
} as const;

export const MUSIC_GRID = {
  BEATS_PER_BAR: 4,
  STEPS_PER_BEAT: 4
} as const;

export const MUSIC_STEPS_PER_BAR =
  MUSIC_GRID.BEATS_PER_BAR * MUSIC_GRID.STEPS_PER_BEAT;

/**
 * Playback rate of the tick while a result-screen number counts up: it starts
 * at START and reaches END as the number lands, so the count rises in pitch.
 */
export const STAT_TICK_RATE = { START: 1, END: 1.5 } as const;

/** Enemies at least this big get a deeper explosion (lower playback rate). */
export const LARGE_ENEMY_KILL_RATE = 0.65;

// ---------------------------------------------------------------------------
// Sound effects
// ---------------------------------------------------------------------------

/** A pitched oscillator that glides from `startHz` to `endHz` while fading out. */
export type SfxToneLayer = {
  kind: "tone";
  wave: OscillatorType;
  startHz: number;
  endHz: number;
  startS: number;
  durationS: number;
  attackS: number;
  gain: number;
};

/** Filtered white noise whose filter sweeps from `startHz` to `endHz`. */
export type SfxNoiseLayer = {
  kind: "noise";
  filter: BiquadFilterType;
  startHz: number;
  endHz: number;
  q: number;
  startS: number;
  durationS: number;
  attackS: number;
  gain: number;
};

/** Phase-locked sine harmonics with a sustained rise and a quadratic tail. */
export type SfxChirpLayer = Omit<SfxToneLayer, "kind" | "wave"> & {
  kind: "chirp";
  peak?: { hz: number; atS: number; gain: number };
  releaseS: number;
  releaseGain: number;
  harmonics: readonly (readonly [ratio: number, amplitude: number])[];
};

export type SfxLayer = SfxToneLayer | SfxNoiseLayer | SfxChirpLayer;

export type SfxDefinition = {
  durationS: number;
  /** Playback loudness, 0-1. Rendered sounds are all normalized to one peak. */
  volume: number;
  /** Requests arriving sooner than this after the last play are dropped. */
  minIntervalMs: number;
  /** Random pitch variation per play, as a fraction (0.1 = up to 10% either way). */
  rateJitter: number;
  layers: readonly SfxLayer[];
};

/** Pitches used by the effects. All sit in A minor so they agree with the music. */
const NOTE_HZ = {
  A2: 110,
  A3: 220,
  E4: 329.63,
  A4: 440,
  C5: 523.25,
  E5: 659.25,
  A5: 880,
  E6: 1318.51
} as const;

const CLICK_FREE_ATTACK_S = 0.002;
const CHIME_ATTACK_S = 0.006;

/** A steady bell-like note; the building block of the melodic effects. */
const chime = (
  hz: number,
  startS: number,
  durationS: number,
  gain: number
): SfxToneLayer => ({
  kind: "tone",
  wave: "triangle",
  startHz: hz,
  endHz: hz,
  startS,
  durationS,
  attackS: CHIME_ATTACK_S,
  gain
});

const DEWDROP_DURATION_S = 0.215;
const DEWDROP_PEAK_HZ = 1030;

// Keep the streak forgiving even after the short note ends.
export const XP_STREAK = {
  WINDOW_S: 0.346,
  MAX_STEPS: 4,
  STEP_RATE: 2 ** (1 / 24)
} as const;

const arcadeNote = (
  hz: number,
  startS: number,
  durationS: number,
  gain: number,
  wave: "square" | "triangle" = "square"
): SfxToneLayer => ({
  kind: "tone",
  wave,
  startHz: hz,
  endHz: hz,
  startS,
  durationS,
  attackS: 0.003,
  gain
});

export const SFX_DEFINITIONS = {
  [SFX_IDS.WEAPON_FIRE]: {
    durationS: 0.16,
    volume: 0.3,
    minIntervalMs: 40,
    rateJitter: 0.05,
    layers: [
      {
        kind: "tone",
        wave: "square",
        startHz: 980,
        endHz: 210,
        startS: 0,
        durationS: 0.14,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.5
      },
      {
        kind: "tone",
        wave: "sine",
        startHz: 1900,
        endHz: 500,
        startS: 0,
        durationS: 0.07,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.35
      },
      {
        kind: "noise",
        filter: "highpass",
        startHz: 3000,
        endHz: 3000,
        q: 0.7,
        startS: 0,
        durationS: 0.03,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.3
      }
    ]
  },
  // A clean, pitched "tick": no noise, so rapid hits do not turn into static.
  [SFX_IDS.ENEMY_HIT]: {
    durationS: 0.07,
    volume: 0.2,
    minIntervalMs: 45,
    rateJitter: 0.1,
    layers: [
      {
        kind: "tone",
        wave: "sine",
        startHz: 1500,
        endHz: 700,
        startS: 0,
        durationS: 0.05,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.9
      },
      {
        kind: "tone",
        wave: "triangle",
        startHz: 3000,
        endHz: 1400,
        startS: 0,
        durationS: 0.02,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.3
      }
    ]
  },
  // An arcade "pop": a fast pitch drop with a soft low thump under it.
  [SFX_IDS.ENEMY_KILLED]: {
    durationS: 0.3,
    volume: 0.42,
    minIntervalMs: 55,
    rateJitter: 0.1,
    layers: [
      {
        kind: "tone",
        wave: "sine",
        startHz: 700,
        endHz: 70,
        startS: 0,
        durationS: 0.22,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 1
      },
      {
        kind: "tone",
        wave: "square",
        startHz: 1100,
        endHz: 180,
        startS: 0,
        durationS: 0.09,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.22
      },
      {
        kind: "noise",
        filter: "lowpass",
        startHz: 1400,
        endHz: 200,
        q: 0.7,
        startS: 0,
        durationS: 0.1,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.25
      }
    ]
  },
  // A heavy plasma cannon: a crack, a growl and a low punch. Two sawtooths a
  // few hertz apart beat against each other, which makes the growl; the player's
  // shot is a single clean, higher zap, so the two never blur together.
  // The throttle keeps a whole ring of bullets down to a single blast.
  [SFX_IDS.ENEMY_FIRE]: {
    durationS: 0.34,
    volume: 0.42,
    minIntervalMs: 90,
    rateJitter: 0.06,
    layers: [
      // Punch.
      {
        kind: "tone",
        wave: "sine",
        startHz: 300,
        endHz: 48,
        startS: 0,
        durationS: 0.26,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.9
      },
      // Growl.
      {
        kind: "tone",
        wave: "sawtooth",
        startHz: 880,
        endHz: 92,
        startS: 0,
        durationS: 0.24,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.38
      },
      {
        kind: "tone",
        wave: "sawtooth",
        startHz: 925,
        endHz: 99,
        startS: 0,
        durationS: 0.24,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.38
      },
      // Plasma sizzle trailing the shot.
      {
        kind: "noise",
        filter: "bandpass",
        startHz: 3600,
        endHz: 420,
        q: 1.6,
        startS: 0,
        durationS: 0.32,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.7
      },
      // Crack.
      {
        kind: "noise",
        filter: "highpass",
        startHz: 2500,
        endHz: 2500,
        q: 0.7,
        startS: 0,
        durationS: 0.025,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.6
      }
    ]
  },
  [SFX_IDS.PLAYER_DAMAGED]: {
    durationS: 0.45,
    volume: 0.6,
    minIntervalMs: 120,
    rateJitter: 0.04,
    layers: [
      {
        kind: "tone",
        wave: "sawtooth",
        startHz: 260,
        endHz: 55,
        startS: 0,
        durationS: 0.4,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.7
      },
      {
        kind: "noise",
        filter: "bandpass",
        startHz: 900,
        endHz: 300,
        q: 0.9,
        startS: 0,
        durationS: 0.25,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.7
      },
      {
        kind: "tone",
        wave: "square",
        startHz: 130,
        endHz: 65,
        startS: 0,
        durationS: 0.3,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.3
      }
    ]
  },
  // A long "power down": the pitch sinks away over a deep boom.
  [SFX_IDS.PLAYER_DESTROYED]: {
    durationS: 1.5,
    volume: 0.7,
    minIntervalMs: 500,
    rateJitter: 0,
    layers: [
      {
        kind: "tone",
        wave: "triangle",
        startHz: 520,
        endHz: 45,
        startS: 0,
        durationS: 1.3,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.8
      },
      {
        kind: "tone",
        wave: "sine",
        startHz: 130,
        endHz: 30,
        startS: 0,
        durationS: 1.4,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.9
      },
      {
        kind: "tone",
        wave: "square",
        startHz: 260,
        endHz: 40,
        startS: 0,
        durationS: 0.5,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.2
      },
      {
        kind: "noise",
        filter: "lowpass",
        startHz: 900,
        endHz: 90,
        q: 0.7,
        startS: 0,
        durationS: 0.45,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.3
      }
    ]
  },
  // A rising whoosh: filtered noise swept upward over a soft tone.
  // A soft, low thump on every pull ring: quiet enough to repeat all fight.
  [SFX_IDS.BOSS_PULL]: {
    durationS: 0.3,
    volume: 0.22,
    minIntervalMs: 300,
    rateJitter: 0,
    layers: [
      {
        kind: "tone",
        wave: "sine",
        startHz: 96,
        endHz: 48,
        startS: 0,
        durationS: 0.28,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.9
      }
    ]
  },
  // A heavier, lower cousin of the player's dash, so the two never blur.
  [SFX_IDS.ENEMY_LUNGE]: {
    durationS: 0.36,
    volume: 0.4,
    minIntervalMs: 200,
    rateJitter: 0.04,
    layers: [
      {
        kind: "noise",
        filter: "bandpass",
        startHz: 1800,
        endHz: 260,
        q: 0.9,
        startS: 0,
        durationS: 0.34,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.9
      },
      {
        kind: "tone",
        wave: "sawtooth",
        startHz: 420,
        endHz: 70,
        startS: 0,
        durationS: 0.3,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.4
      }
    ]
  },
  [SFX_IDS.PLAYER_DASH]: {
    durationS: 0.2,
    volume: 0.3,
    minIntervalMs: 120,
    rateJitter: 0.05,
    layers: [
      {
        kind: "noise",
        filter: "bandpass",
        startHz: 500,
        endHz: 2600,
        q: 1.2,
        startS: 0,
        durationS: 0.18,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.8
      },
      {
        kind: "tone",
        wave: "sine",
        startHz: 260,
        endHz: 620,
        startS: 0,
        durationS: 0.14,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.35
      }
    ]
  },
  [SFX_IDS.EXPERIENCE_COLLECTED]: {
    durationS: DEWDROP_DURATION_S,
    volume: 0.22,
    minIntervalMs: 35,
    rateJitter: 0,
    layers: [
      {
        kind: "chirp",
        startS: 0,
        durationS: DEWDROP_DURATION_S,
        startHz: 330,
        endHz: DEWDROP_PEAK_HZ * 0.994,
        attackS: 0.004,
        gain: 1,
        peak: { hz: DEWDROP_PEAK_HZ, atS: 0.044, gain: 0.81 },
        releaseS: DEWDROP_DURATION_S * 0.62,
        releaseGain: 0.33,
        harmonics: [[1, 1], [2, 0.22]]
      },
      {
        kind: "chirp",
        startS: 0.037,
        durationS: 0.172,
        startHz: 1545,
        endHz: 1545,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.42,
        releaseS: 0.172 * 0.35,
        releaseGain: 0.18,
        harmonics: [[1, 1], [2.005, 0.14], [3.012, 0.045]]
      }
    ]
  },
  // A dry electric snap: a falling square buzz under a burst of hiss.
  [SFX_IDS.CHAIN_ARC]: {
    durationS: 0.12,
    volume: 0.2,
    minIntervalMs: 60,
    rateJitter: 0.12,
    layers: [
      {
        kind: "tone",
        wave: "square",
        startHz: 1800,
        endHz: 420,
        startS: 0,
        durationS: 0.09,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.5
      },
      {
        kind: "noise",
        filter: "highpass",
        startHz: 2600,
        endHz: 2600,
        q: 0.7,
        startS: 0,
        durationS: 0.06,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.5
      }
    ]
  },
  [SFX_IDS.HEALTH_COLLECTED]: {
    durationS: 0.432,
    volume: 0.14,
    minIntervalMs: 120,
    rateJitter: 0,
    layers: [
      arcadeNote(330, 0, 0.09, 0.45),
      arcadeNote(415, 0.063, 0.095, 0.45),
      arcadeNote(494, 0.126, 0.1, 0.4),
      arcadeNote(660, 0.19, 0.23, 0.42),
      arcadeNote(165, 0.19, 0.22, 0.38, "triangle")
    ]
  },
  [SFX_IDS.LEVEL_UP]: {
    durationS: 0.95,
    volume: 0.5,
    minIntervalMs: 300,
    rateJitter: 0,
    layers: [
      chime(NOTE_HZ.A4, 0, 0.3, 0.7),
      chime(NOTE_HZ.C5, 0.08, 0.3, 0.7),
      chime(NOTE_HZ.E5, 0.16, 0.3, 0.7),
      chime(NOTE_HZ.A5, 0.24, 0.7, 0.8),
      chime(NOTE_HZ.E6, 0.24, 0.5, 0.25)
    ]
  },
  [SFX_IDS.SKILL_PICKED]: {
    durationS: 0.5,
    volume: 0.5,
    minIntervalMs: 200,
    rateJitter: 0,
    layers: [
      {
        kind: "tone",
        wave: "square",
        startHz: NOTE_HZ.A2,
        endHz: NOTE_HZ.A2 / 2,
        startS: 0,
        durationS: 0.18,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.5
      },
      chime(NOTE_HZ.E5, 0, 0.4, 0.6),
      chime(NOTE_HZ.A5, 0.03, 0.45, 0.6)
    ]
  },
  // A two-tone siren: the same pair of low notes, three times.
  [SFX_IDS.BOSS_WARNING]: {
    durationS: 1.5,
    volume: 0.5,
    minIntervalMs: 1000,
    rateJitter: 0,
    layers: [
      chime(NOTE_HZ.A3, 0, 0.22, 0.9),
      chime(NOTE_HZ.E4, 0.24, 0.22, 0.9),
      chime(NOTE_HZ.A3, 0.5, 0.22, 0.9),
      chime(NOTE_HZ.E4, 0.74, 0.22, 0.9),
      chime(NOTE_HZ.A3, 1, 0.22, 0.9),
      chime(NOTE_HZ.E4, 1.24, 0.24, 0.9)
    ]
  },
  // A power-up growl: a rising saw under a short burst of noise.
  [SFX_IDS.BOSS_PHASE]: {
    durationS: 0.7,
    volume: 0.5,
    minIntervalMs: 500,
    rateJitter: 0,
    layers: [
      {
        kind: "tone",
        wave: "sawtooth",
        startHz: 70,
        endHz: 300,
        startS: 0,
        durationS: 0.6,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.6
      },
      {
        kind: "noise",
        filter: "bandpass",
        startHz: 300,
        endHz: 1800,
        q: 0.9,
        startS: 0,
        durationS: 0.5,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.5
      }
    ]
  },
  // A long falling boom with a noisy crack on top.
  [SFX_IDS.BOSS_DEFEATED]: {
    durationS: 1.6,
    volume: 0.7,
    minIntervalMs: 800,
    rateJitter: 0,
    layers: [
      {
        kind: "tone",
        wave: "sine",
        startHz: 160,
        endHz: 28,
        startS: 0,
        durationS: 1.5,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.9
      },
      {
        kind: "tone",
        wave: "triangle",
        startHz: 420,
        endHz: 50,
        startS: 0,
        durationS: 0.9,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.5
      },
      {
        kind: "noise",
        filter: "lowpass",
        startHz: 2400,
        endHz: 120,
        q: 0.7,
        startS: 0,
        durationS: 1.1,
        attackS: CLICK_FREE_ATTACK_S,
        gain: 0.6
      }
    ]
  },
  [SFX_IDS.WAVE_START]: {
    durationS: 0.75,
    volume: 0.4,
    minIntervalMs: 500,
    rateJitter: 0,
    layers: [
      chime(NOTE_HZ.A3, 0, 0.25, 0.8),
      chime(NOTE_HZ.E4, 0.14, 0.25, 0.8),
      chime(NOTE_HZ.A4, 0.28, 0.45, 0.9)
    ]
  },
  [SFX_IDS.STAGE_CLEAR]: {
    durationS: 1.8,
    volume: 0.6,
    minIntervalMs: 1000,
    rateJitter: 0,
    layers: [
      chime(NOTE_HZ.A4, 0, 0.3, 0.7),
      chime(NOTE_HZ.E5, 0.12, 0.3, 0.7),
      chime(NOTE_HZ.A5, 0.24, 0.35, 0.7),
      // Root and fifth only (no third), so it fits over any chord in the key.
      chime(NOTE_HZ.A5, 0.42, 1.3, 0.8),
      chime(NOTE_HZ.E6, 0.42, 1.3, 0.5),
      chime(NOTE_HZ.A3, 0.42, 1.1, 0.5)
    ]
  },
  [SFX_IDS.PAUSE]: {
    durationS: 0.26,
    volume: 0.32,
    minIntervalMs: 100,
    rateJitter: 0,
    layers: [chime(NOTE_HZ.E5, 0, 0.1, 0.8), chime(NOTE_HZ.A4, 0.08, 0.17, 0.8)]
  },
  [SFX_IDS.RESUME]: {
    durationS: 0.26,
    volume: 0.32,
    minIntervalMs: 100,
    rateJitter: 0,
    layers: [chime(NOTE_HZ.A4, 0, 0.1, 0.8), chime(NOTE_HZ.E5, 0.08, 0.17, 0.8)]
  },
  [SFX_IDS.UI_FOCUS]: {
    durationS: 0.05,
    volume: 0.16,
    minIntervalMs: 30,
    rateJitter: 0,
    layers: [chime(NOTE_HZ.A5, 0, 0.04, 1)]
  },
  [SFX_IDS.UI_CONFIRM]: {
    durationS: 0.17,
    volume: 0.28,
    minIntervalMs: 60,
    rateJitter: 0,
    layers: [chime(NOTE_HZ.E5, 0, 0.07, 0.8), chime(NOTE_HZ.A5, 0.05, 0.11, 0.8)]
  },
  // The throttle sets the tick speed: a number can change every frame, but
  // it only ticks this often, and stats counting together share the ticks.
  [SFX_IDS.STAT_TICK]: {
    durationS: 0.045,
    volume: 0.14,
    minIntervalMs: 45,
    rateJitter: 0,
    layers: [chime(NOTE_HZ.E5, 0, 0.035, 1)]
  }
} as const satisfies Record<SfxId, SfxDefinition>;

// ---------------------------------------------------------------------------
// Music
// ---------------------------------------------------------------------------

/** One bar's harmony: a root note (MIDI number) and the notes stacked on it. */
export type MusicChord = {
  rootMidi: number;
  /** Semitones above the root, lowest first. */
  intervals: readonly number[];
};

/**
 * One slot per 16th note in a bar. A number picks a chord tone (0 = root,
 * 1 = next tone up...); numbers past the end of the chord wrap around an
 * octave higher. `null` is a rest.
 */
export type MusicStepPattern = readonly (number | null)[];

/** A plucked voice that plays one note per pattern slot. */
export type MusicPatternVoice = {
  wave: OscillatorType;
  gain: number;
  /** Low-pass filter cutoff; lower is darker and softer. */
  cutoffHz: number;
  transposeSemitones: number;
  /** How long each note rings, in 16th-note steps. */
  gateSteps: number;
  pattern: MusicStepPattern;
};

/** A sustained chord that holds for the whole bar. */
export type MusicPadVoice = {
  wave: OscillatorType;
  gain: number;
  cutoffHz: number;
  transposeSemitones: number;
  /** Each note is doubled slightly out of tune, left and right, for width. */
  detuneCents: number;
  stereoSpread: number;
  attackS: number;
  releaseS: number;
};

/** Drum patterns are 16 characters per bar; `x` is a hit, anything else a rest. */
export type MusicDrums = {
  kick: string;
  snare: string;
  hat: string;
  kickGain: number;
  snareGain: number;
  hatGain: number;
};

export type MusicTrackDefinition = {
  bpm: number;
  /** Playback loudness, 0-1. */
  volume: number;
  /** One chord per bar; the loop is as long as this list. */
  chords: readonly MusicChord[];
  pad: MusicPadVoice | null;
  bass: MusicPatternVoice | null;
  arp: MusicPatternVoice | null;
  drums: MusicDrums | null;
};

export const DRUM_HIT_CHAR = "x";

/** Shape of every bass and arpeggio note. */
export const MUSIC_NOTE = {
  ATTACK_S: 0.005,
  /** Level the note has faded to (from 1) by the end of its gate. */
  SUSTAIN_LEVEL: 0.35,
  /** Fade to silence after the gate, short enough not to smear the rhythm. */
  RELEASE_S: 0.06
} as const;

export const DRUM_SOUNDS = {
  KICK: {
    START_HZ: 150,
    END_HZ: 45,
    PITCH_DROP_S: 0.1,
    DECAY_S: 0.28
  },
  SNARE: {
    HIGHPASS_HZ: 1400,
    DECAY_S: 0.16,
    BODY_HZ: 190,
    BODY_DECAY_S: 0.09,
    BODY_GAIN: 0.5
  },
  HAT: {
    HIGHPASS_HZ: 7000,
    DECAY_S: 0.04
  }
} as const;

const MIDI = {
  E2: 40,
  F2: 41,
  G2: 43,
  A2: 45,
  C3: 48
} as const;

const MINOR_TRIAD = [0, 3, 7] as const;
const MAJOR_TRIAD = [0, 4, 7] as const;
const MINOR_SEVENTH = [0, 3, 7, 10] as const;
const MAJOR_SEVENTH = [0, 4, 7, 11] as const;

const OCTAVE = MUSIC_THEORY.SEMITONES_PER_OCTAVE;

export const MUSIC_TRACKS = {
  /** Slow and spacious: pad, a long bass note and a few high plucks. */
  [MUSIC_TRACK_IDS.MENU]: {
    bpm: 84,
    volume: 0.5,
    chords: [
      { rootMidi: MIDI.A2, intervals: MINOR_SEVENTH },
      { rootMidi: MIDI.A2, intervals: MINOR_SEVENTH },
      { rootMidi: MIDI.F2, intervals: MAJOR_SEVENTH },
      { rootMidi: MIDI.F2, intervals: MAJOR_SEVENTH },
      { rootMidi: MIDI.C3, intervals: MAJOR_SEVENTH },
      { rootMidi: MIDI.C3, intervals: MAJOR_SEVENTH },
      { rootMidi: MIDI.E2, intervals: MINOR_SEVENTH },
      { rootMidi: MIDI.E2, intervals: MINOR_SEVENTH }
    ],
    pad: {
      wave: "sawtooth",
      gain: 0.16,
      cutoffHz: 750,
      transposeSemitones: OCTAVE,
      detuneCents: 9,
      stereoSpread: 0.6,
      attackS: 0.9,
      releaseS: 1.2
    },
    bass: {
      wave: "triangle",
      gain: 0.5,
      cutoffHz: 400,
      transposeSemitones: 0,
      gateSteps: 15,
      pattern: [
        0, null, null, null, null, null, null, null,
        null, null, null, null, null, null, null, null
      ]
    },
    arp: {
      wave: "triangle",
      gain: 0.22,
      cutoffHz: 2400,
      transposeSemitones: OCTAVE * 2,
      gateSteps: 6,
      pattern: [
        0, null, null, 2, null, null, 1, null,
        null, 3, null, null, 2, null, null, null
      ]
    },
    drums: null
  },
  /** Driving: four-on-the-floor kick, eighth-note bass and a running arpeggio. */
  [MUSIC_TRACK_IDS.RUN]: {
    bpm: 138,
    volume: 0.5,
    chords: [
      { rootMidi: MIDI.A2, intervals: MINOR_TRIAD },
      { rootMidi: MIDI.A2, intervals: MINOR_TRIAD },
      { rootMidi: MIDI.F2, intervals: MAJOR_TRIAD },
      { rootMidi: MIDI.F2, intervals: MAJOR_TRIAD },
      { rootMidi: MIDI.C3, intervals: MAJOR_TRIAD },
      { rootMidi: MIDI.C3, intervals: MAJOR_TRIAD },
      { rootMidi: MIDI.G2, intervals: MAJOR_TRIAD },
      { rootMidi: MIDI.G2, intervals: MAJOR_TRIAD }
    ],
    pad: {
      wave: "sawtooth",
      gain: 0.07,
      cutoffHz: 1100,
      transposeSemitones: OCTAVE,
      detuneCents: 8,
      stereoSpread: 0.5,
      attackS: 0.3,
      releaseS: 0.5
    },
    bass: {
      wave: "sawtooth",
      gain: 0.42,
      cutoffHz: 520,
      transposeSemitones: 0,
      gateSteps: 2,
      pattern: [
        0, null, 0, null, 0, null, 0, 3,
        0, null, 0, null, 0, null, 3, null
      ]
    },
    arp: {
      wave: "square",
      gain: 0.1,
      cutoffHz: 2600,
      transposeSemitones: OCTAVE * 2,
      gateSteps: 2,
      pattern: [
        0, 1, 2, 3, 2, 1, 0, 1,
        2, 3, 4, 3, 2, 1, 2, null
      ]
    },
    drums: {
      kick: "x...x...x...x...",
      snare: "....x.......x...",
      hat: "..x...x...x...xx",
      kickGain: 0.6,
      snareGain: 0.3,
      hatGain: 0.12
    }
  }
} as const satisfies Record<MusicTrackId, MusicTrackDefinition>;
