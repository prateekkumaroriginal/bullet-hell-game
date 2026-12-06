import type { ReactNode } from "react";
import {
  ChevronsRight,
  Crosshair,
  Keyboard,
  Orbit,
  ShieldAlert,
  Skull
} from "lucide-react";
import {
  ENEMY_TYPE_BY_POPUP_VISUAL,
  POPUP_METADATA_ICONS,
  type PopupMetadata,
  type PopupState,
  type PopupVisual
} from "@/game/config/popup-config";
import {
  ENEMY_DEFINITIONS,
  ENEMY_SPRITE_DEFINITIONS
} from "@/game/config/enemy-config";
import {
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";

const METADATA_TONE_CLASSES = {
  cyan: "text-cyan-300",
  violet: "text-violet-300",
  rose: "text-rose-400"
} as const;

const METADATA_ICON_BY_TYPE = {
  [POPUP_METADATA_ICONS.SPEED]: ChevronsRight,
  [POPUP_METADATA_ICONS.BEHAVIOR]: Orbit,
  [POPUP_METADATA_ICONS.THREAT]: Skull
} as const;

type PopupModalContentProps = {
  footer: ReactNode;
  popup: PopupState;
};

const isEnemyPopupVisual = (
  visual: PopupVisual
): visual is keyof typeof ENEMY_TYPE_BY_POPUP_VISUAL =>
  visual in ENEMY_TYPE_BY_POPUP_VISUAL;

const EnemyPreview = ({
  visual
}: {
  visual: keyof typeof ENEMY_TYPE_BY_POPUP_VISUAL;
}) => {
  const enemyDefinition = ENEMY_DEFINITIONS[ENEMY_TYPE_BY_POPUP_VISUAL[visual]];
  const enemySpriteDefinition = ENEMY_SPRITE_DEFINITIONS[enemyDefinition.id];

  return (
    <img
      aria-label={`${enemyDefinition.id} enemy`}
      className="h-full w-full object-contain"
      draggable={false}
      role="img"
      src={enemySpriteDefinition.previewUrl}
    />
  );
};

const PopupVisualPanel = ({ visual }: { visual?: PopupVisual }) => (
  <div className="popup-intel-visual relative grid min-h-0 flex-[0.8] place-items-center overflow-hidden max-md:min-h-64 max-md:flex-none">
    {visual && isEnemyPopupVisual(visual) ? (
      <div className="relative aspect-square w-[min(82%,17rem)]">
        <EnemyPreview visual={visual} />
      </div>
    ) : (
      <div className="relative flex flex-col items-center gap-5 text-[var(--game-ink)]">
        <div className="relative grid size-32 place-items-center">
          <Keyboard className="size-14 stroke-[1.4]" />
        </div>
        <span className="text-xs font-bold uppercase tracking-[0.32em] text-zinc-500">Flight controls</span>
      </div>
    )}
  </div>
);

const MetadataRow = ({ item }: { item: PopupMetadata }) => {
  const Icon = METADATA_ICON_BY_TYPE[item.icon];
  const toneClassName = METADATA_TONE_CLASSES[item.tone];

  return (
    <div className="flex min-h-11 items-center gap-3 border-l-2 border-white/15 bg-white/[0.04] px-4 py-2">
      <Icon className={`size-5 shrink-0 ${toneClassName}`} />
      <span className={`text-xs font-bold uppercase tracking-[0.18em] ${toneClassName}`}>
        {item.label}
      </span>
      <span className="min-w-0 flex-1 text-right text-xs font-bold uppercase tracking-[0.06em] text-zinc-100">
        {item.value}
      </span>
    </div>
  );
};

export const PopupModalContent = ({ footer, popup }: PopupModalContentProps) => (
  <div className="flex min-h-0 flex-1 gap-9 max-md:flex-col max-md:gap-5">
    <PopupVisualPanel visual={popup.presentation?.visual} />
    <div className="flex min-w-0 flex-[1.1] flex-col gap-8 max-md:gap-5">
      <div className="flex flex-col gap-6 max-md:gap-4">
        <DialogHeader className="min-w-0 gap-4 text-left">
          <div className="flex items-center gap-3 text-sm font-bold uppercase tracking-[0.28em] text-[var(--game-accent)]">
            <Crosshair className="size-5 stroke-[1.8]" />
            {popup.eyebrow}
          </div>
          <DialogTitle className="text-6xl font-bold uppercase italic leading-none tracking-[0.03em] text-[var(--game-ink)] max-lg:text-5xl max-md:text-4xl">
            {popup.title}
          </DialogTitle>
          <span className="h-1.5 w-24 -skew-x-12 bg-[var(--game-accent)]" />
          <DialogDescription className="text-lg leading-7 text-zinc-300 max-md:text-base">
            {popup.body}
          </DialogDescription>
        </DialogHeader>

        {popup.presentation?.metadata && (
          <div className="flex flex-col gap-2">
            {popup.presentation.metadata.map((item) => (
              <MetadataRow item={item} key={item.label} />
            ))}
          </div>
        )}

        {!popup.presentation?.metadata && (
          <div className="flex items-center gap-3 border-l-2 border-white/15 bg-white/[0.04] px-4 py-3 text-sm text-zinc-300">
            <ShieldAlert className="size-5 shrink-0 text-[var(--game-accent)]" />
            Stay mobile. The weapon system handles firing automatically.
          </div>
        )}
      </div>
      {footer}
    </div>
  </div>
);
