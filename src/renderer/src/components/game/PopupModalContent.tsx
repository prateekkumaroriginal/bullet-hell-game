import type { ReactNode } from "react";
import { Keyboard, ShieldAlert } from "lucide-react";
import {
  ENEMY_TYPE_BY_POPUP_VISUAL,
  type PopupState,
  type PopupVisual
} from "@/game/config/popup-config";
import {
  ENEMY_DEFINITIONS,
  ENEMY_SPRITE_DEFINITIONS
} from "@/game/config/enemy-config";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { getEnemyIntelRows } from "./enemy-intel-rows";
import { IntelBlock } from "./IntelBlock";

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
      className="archive-enemy aspect-square w-[min(82%,17rem)] object-contain"
      data-enemy={enemyDefinition.id}
      draggable={false}
      role="img"
      src={enemySpriteDefinition.previewUrl}
    />
  );
};

const PopupVisualPanel = ({ visual }: { visual?: PopupVisual }) =>
  visual && isEnemyPopupVisual(visual) ? (
    <EnemyPreview visual={visual} />
  ) : (
    <div className="flex flex-col items-center gap-5 text-[var(--game-ink)]">
      <div className="grid size-32 place-items-center">
        <Keyboard className="size-14 stroke-[1.4]" />
      </div>
      <span className="text-xs font-bold uppercase tracking-[0.32em] text-zinc-500">
        Flight controls
      </span>
    </div>
  );

/**
 * A modal popup wears the same record card as the archive. The name and the
 * description are rendered through the dialog's own title and description
 * parts, which is how Radix tells screen readers what the dialog is about.
 */
export const PopupModalContent = ({ footer, popup }: PopupModalContentProps) => {
  const visual = popup.presentation?.visual;
  const enemy =
    visual && isEnemyPopupVisual(visual)
      ? ENEMY_DEFINITIONS[ENEMY_TYPE_BY_POPUP_VISUAL[visual]]
      : null;

  return (
    <IntelBlock
      description={popup.body}
      descriptionAs={DialogDescription}
      eyebrow={popup.eyebrow}
      footer={footer}
      name={popup.title}
      rows={enemy ? getEnemyIntelRows(enemy.intel) : undefined}
      titleAs={DialogTitle}
      visual={<PopupVisualPanel visual={visual} />}
    >
      {!enemy && (
        <div className="flex items-center gap-3 border-l-2 border-white/15 bg-white/[0.04] px-4 py-3 text-sm text-zinc-300">
          <ShieldAlert className="size-5 shrink-0 text-[var(--game-accent)]" />
          Stay mobile. The weapon system handles firing automatically.
        </div>
      )}
    </IntelBlock>
  );
};
