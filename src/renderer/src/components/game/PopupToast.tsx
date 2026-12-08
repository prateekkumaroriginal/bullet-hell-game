import type { CSSProperties } from "react";
import { Info, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SkillArt } from "@/components/game/screens/SkillArt";
import { SKILL_ACCENT_BY_ID } from "@/components/game/screens/SkillCard";
import {
  POPUP_TOAST_DURATION_MS,
  type PopupState
} from "@/game/config/popup-config";

type PopupToastProps = {
  popup: PopupState;
  onDismiss: () => void;
};

/**
 * Print-style toast that matches the pause-menu skill chips: paper frame,
 * ink body, accent icon block. The bar along the bottom drains over the
 * toast's lifetime so the player can see it will leave on its own.
 */
export const PopupToast = ({ popup, onDismiss }: PopupToastProps) => {
  const style = {
    "--popup-toast-duration": `${POPUP_TOAST_DURATION_MS}ms`
  } as CSSProperties;

  return (
    <div
      className="popup-toast tutorial-popup-toast-enter pointer-events-auto"
      data-skill-accent={
        popup.skillId === undefined ? undefined : SKILL_ACCENT_BY_ID[popup.skillId]
      }
      role="status"
      style={style}
    >
      <span aria-hidden="true" className="popup-toast__icon">
        {popup.skillId === undefined ? (
          <Info />
        ) : (
          <SkillArt skillId={popup.skillId} />
        )}
      </span>
      <div className="popup-toast__content">
        <div className="popup-toast__header">
          <div className="popup-toast__heading">
            <span className="popup-toast__eyebrow">{popup.eyebrow}</span>
            <h3 className="popup-toast__title">{popup.title}</h3>
          </div>
          <Button
            aria-label={`Dismiss ${popup.title}`}
            className="popup-toast__close size-6 shrink-0 rounded-none p-0"
            onClick={onDismiss}
            size="icon"
            type="button"
            variant="ghost"
          >
            <X className="size-3.5" />
          </Button>
        </div>
        <p className="popup-toast__body">{popup.body}</p>
      </div>
      <span aria-hidden="true" className="popup-toast__timer" />
    </div>
  );
};
