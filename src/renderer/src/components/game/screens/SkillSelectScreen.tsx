import {
  type CSSProperties,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import {
  LEVEL_UP_DEFAULT_ORIGIN,
  LEVEL_UP_INTRO_MS
} from "@/game/config/level-up-config";
import {
  playSkillPickedSound,
  playUiFocusSound
} from "@/game/audio/game-audio";
import { SKILL_CARD_PICK_DELAY_MS } from "@/game/config/skill-card-config";
import { type SkillId } from "@/game/config/skill-config";
import {
  emitGameplayCommand,
  GAMEPLAY_COMMANDS
} from "@/game/events/gameplay-commands";
import { useGameUiStore } from "@/game/state/use-game-ui-store";
import { ScreenCenter, ScreenTitle } from "./ScreenPrimitives";
import { SkillCard } from "./SkillCard";

const SKILL_CARD_SELECTOR = "[data-skill-card='true']:not([aria-disabled='true'])";
const SKILL_NAVIGATION_KEYS = new Set([
  "ArrowRight",
  "d",
  "D",
  "ArrowLeft",
  "a",
  "A"
]);
const FORWARD_SKILL_NAVIGATION_KEYS = new Set(["ArrowRight", "d", "D"]);
const FIRST_SKILL_CARD_INDEX = 0;
const MISSING_SKILL_CARD_INDEX = -1;
const NEXT_SKILL_CARD_STEP = 1;
const FIRST_SHORTCUT_KEY = 1;
const REDUCED_MOTION_MEDIA_QUERY = "(prefers-reduced-motion: reduce)";

const SCREEN_ROOT_SELECTOR = "[data-screen-root='true']";
const SKILL_SLOT_SELECTOR = ".skill-slot";
const HALF = 0.5;
const PERCENT = 100;

const prefersReducedMotion = (): boolean =>
  window.matchMedia(REDUCED_MOTION_MEDIA_QUERY).matches;

type PickedSkill = {
  offeredAtLevel: number;
  skillId: SkillId;
};

export const SkillSelectScreen = () => {
  const skillSelection = useGameUiStore((state) => state.skillSelection);
  const [pickedSkill, setPickedSkill] = useState<PickedSkill | null>(null);
  const pickTimeoutRef = useRef<number | null>(null);
  // Level whose warp intro has finished; cards show only after that.
  const [introDoneLevel, setIntroDoneLevel] = useState<number | null>(null);
  const offeredAtLevel = skillSelection?.offeredAtLevel ?? null;

  useEffect(() => {
    if (offeredAtLevel === null) {
      return;
    }

    if (prefersReducedMotion()) {
      setIntroDoneLevel(offeredAtLevel);
      return;
    }

    const introTimeout = window.setTimeout(() => {
      setIntroDoneLevel(offeredAtLevel);
    }, LEVEL_UP_INTRO_MS);

    return () => {
      window.clearTimeout(introTimeout);
    };
  }, [offeredAtLevel]);

  const origin = skillSelection?.origin ?? LEVEL_UP_DEFAULT_ORIGIN;
  const isIntroDone = offeredAtLevel !== null && introDoneLevel === offeredAtLevel;
  const handRef = useRef<HTMLDivElement>(null);

  // Tell each card how far it is from the ship, so its deal-in animation can
  // start there. useLayoutEffect runs before the browser paints, so the cards
  // never flash at their final positions first. offsetLeft/offsetTop are used
  // because, unlike getBoundingClientRect, they ignore the running animation.
  useLayoutEffect(() => {
    const hand = handRef.current;
    const screenRoot = hand?.closest<HTMLElement>(SCREEN_ROOT_SELECTOR);

    if (!hand || !screenRoot) {
      return;
    }

    const rootBounds = screenRoot.getBoundingClientRect();
    const handBounds = hand.getBoundingClientRect();
    const originX = rootBounds.left + rootBounds.width * origin.xRatio;
    const originY = rootBounds.top + rootBounds.height * origin.yRatio;

    for (const slot of hand.querySelectorAll<HTMLElement>(SKILL_SLOT_SELECTOR)) {
      const centerX = handBounds.left + slot.offsetLeft + slot.offsetWidth * HALF;
      const centerY = handBounds.top + slot.offsetTop + slot.offsetHeight * HALF;

      slot.style.setProperty("--skill-from-x", `${originX - centerX}px`);
      slot.style.setProperty("--skill-from-y", `${originY - centerY}px`);
    }
  }, [isIntroDone, offeredAtLevel, origin.xRatio, origin.yRatio]);

  useEffect(
    () => () => {
      if (pickTimeoutRef.current !== null) {
        window.clearTimeout(pickTimeoutRef.current);
      }
    },
    []
  );

  if (!skillSelection) {
    return null;
  }

  const introStyle = {
    "--level-up-intro": `${LEVEL_UP_INTRO_MS}ms`,
    "--level-up-origin-x": `${origin.xRatio * PERCENT}%`,
    "--level-up-origin-y": `${origin.yRatio * PERCENT}%`
  } as CSSProperties;

  // A pick only counts for the offer it was made on. If two level-ups arrive
  // back to back, the second hand starts fresh without any reset effect.
  const pickedSkillId =
    pickedSkill?.offeredAtLevel === skillSelection.offeredAtLevel
      ? pickedSkill.skillId
      : null;
  const isLocked = pickedSkillId !== null;

  const selectSkill = (skillId: SkillId) => {
    if (isLocked) {
      return;
    }

    playSkillPickedSound();

    const confirmPick = () => {
      pickTimeoutRef.current = null;
      emitGameplayCommand(GAMEPLAY_COMMANDS.SELECT_SKILL, { skillId });
    };

    if (prefersReducedMotion()) {
      confirmPick();
      return;
    }

    // Let the stamp animation play, then hand the pick to the game.
    setPickedSkill({ offeredAtLevel: skillSelection.offeredAtLevel, skillId });
    pickTimeoutRef.current = window.setTimeout(
      confirmPick,
      SKILL_CARD_PICK_DELAY_MS
    );
  };

  return (
    <ScreenCenter>
      {isIntroDone ? null : (
        <div
          aria-hidden="true"
          className="level-up-warp"
          key={skillSelection.offeredAtLevel}
          style={introStyle}
        >
          <span className="level-up-warp__streaks" />
        </div>
      )}
      <div
        className="flex w-[min(58rem,calc(100vw-3rem))] flex-col items-center gap-12"
        style={introStyle}
        onKeyDown={(event) => {
          const cards = Array.from(
            event.currentTarget.querySelectorAll<HTMLButtonElement>(SKILL_CARD_SELECTOR)
          );

          if (cards.length === 0) {
            return;
          }

          // Number keys pick a card directly, matching the badge on each card.
          const shortcutCard = cards[Number(event.key) - FIRST_SHORTCUT_KEY];

          if (shortcutCard) {
            event.preventDefault();
            shortcutCard.click();
            return;
          }

          if (!SKILL_NAVIGATION_KEYS.has(event.key)) {
            return;
          }

          event.preventDefault();

          const focusedCardIndex = cards.indexOf(
            document.activeElement as HTMLButtonElement
          );
          const startingCardIndex =
            focusedCardIndex === MISSING_SKILL_CARD_INDEX
              ? FIRST_SKILL_CARD_INDEX
              : focusedCardIndex;
          const direction = FORWARD_SKILL_NAVIGATION_KEYS.has(event.key)
            ? NEXT_SKILL_CARD_STEP
            : -NEXT_SKILL_CARD_STEP;
          const nextCardIndex =
            (startingCardIndex + direction + cards.length) % cards.length;

          cards[nextCardIndex]?.focus();
          playUiFocusSound();
        }}
      >
        {/* The same title element plays the intro and then stays as the heading. */}
        <ScreenTitle
          className="level-up-title"
          key={`title-${skillSelection.offeredAtLevel}`}
        >
          LEVEL {skillSelection.offeredAtLevel}
        </ScreenTitle>

        <div
          className="skill-hand relative flex w-full items-center justify-center gap-11 max-md:flex-col"
          data-resolved={isLocked}
          key={skillSelection.offeredAtLevel}
          ref={handRef}
        >
          {(isIntroDone ? skillSelection.choices : []).map((choice, choiceIndex) => (
            <SkillCard
              autoFocus={choiceIndex === FIRST_SKILL_CARD_INDEX}
              choice={choice}
              index={choiceIndex}
              isLocked={isLocked}
              isPicked={choice.id === pickedSkillId}
              isTabStop={choiceIndex === FIRST_SKILL_CARD_INDEX}
              key={choice.id}
              shortcutKey={choiceIndex + FIRST_SHORTCUT_KEY}
              onSelect={selectSkill}
            />
          ))}
        </div>
      </div>
    </ScreenCenter>
  );
};
