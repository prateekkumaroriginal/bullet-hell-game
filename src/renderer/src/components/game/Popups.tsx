import { useEffect, useRef } from "react";
import { toast as sonnerToast } from "sonner";
import { Button } from "@/components/ui/button";
import { PopupModalContent } from "@/components/game/PopupModalContent";
import { PopupToast } from "@/components/game/PopupToast";
import {
  Dialog,
  DialogClose,
  DialogContent
} from "@/components/ui/dialog";
import {
  POPUP_MODAL_DISMISSAL_FALLBACK_DELAY_MS,
  POPUP_TOAST_DURATION_MS,
  SKILL_POPUP_ID_BY_SKILL
} from "@/game/config/popup-config";
import {
  GAMEPLAY_EVENTS,
  onGameplayEvent
} from "@/game/events/gameplay-events";
import {
  completePopupDismissal,
  dismissActivePopup,
  showPopupOnce
} from "@/game/state/popup-ui-service";
import { useGameUiStore } from "@/game/state/use-game-ui-store";

const POPUP_MODAL_ENTRANCE_CLASS = "tutorial-popup-modal-enter";
const POPUP_MODAL_OVERLAY_CLASS = "tutorial-popup-modal-overlay";
const REDUCED_MOTION_MEDIA_QUERY = "(prefers-reduced-motion: reduce)";

export const Popups = () => {
  const activeModal = useGameUiStore((state) => state.popups.activeModal);
  const toasts = useGameUiStore((state) => state.popups.toasts);
  const renderedModalRef = useRef(activeModal);
  const popupDismissalTimeoutRef = useRef<number | null>(null);
  const shownToastIds = useRef(new Set<string>());
  const prunePopupToasts = useGameUiStore(
    (state) => state.prunePopupToasts
  );

  const completeModalDismissal = () => {
    if (popupDismissalTimeoutRef.current !== null) {
      window.clearTimeout(popupDismissalTimeoutRef.current);
      popupDismissalTimeoutRef.current = null;
    }

    completePopupDismissal();
  };

  useEffect(() => {
    if (toasts.length === 0) {
      return;
    }

    const currentTimeMs = Date.now();
    const nextExpirationTimeMs = toasts.reduce(
      (earliestExpirationTimeMs, toast) =>
        Math.min(
          earliestExpirationTimeMs,
          toast.shownAtMs + POPUP_TOAST_DURATION_MS
        ),
      Number.POSITIVE_INFINITY
    );
    const pruneTimeout = window.setTimeout(
      () => {
        prunePopupToasts(Date.now(), POPUP_TOAST_DURATION_MS);
      },
      Math.max(0, nextExpirationTimeMs - currentTimeMs)
    );

    return () => {
      window.clearTimeout(pruneTimeout);
    };
  }, [prunePopupToasts, toasts]);

  useEffect(() => {
    const removeSkillAcquiredListener = onGameplayEvent(
      GAMEPLAY_EVENTS.SKILL_ACQUIRED,
      ({ skillId }) => {
        showPopupOnce(SKILL_POPUP_ID_BY_SKILL[skillId]);
      }
    );

    return () => {
      removeSkillAcquiredListener();
    };
  }, []);

  useEffect(() => {
    const nextToastIds = new Set<string>(toasts.map((toast) => toast.id));

    shownToastIds.current.forEach((toastId) => {
      if (!nextToastIds.has(toastId)) {
        sonnerToast.dismiss(toastId);
        shownToastIds.current.delete(toastId);
      }
    });

    toasts.forEach((popupToast) => {
      if (shownToastIds.current.has(popupToast.id)) {
        return;
      }

      shownToastIds.current.add(popupToast.id);
      sonnerToast.custom(
        () => (
          <PopupToast
            onDismiss={() => {
              useGameUiStore.getState().dismissPopup(popupToast.id);
              sonnerToast.dismiss(popupToast.id);
            }}
            popup={popupToast}
          />
        ),
        {
          duration: Infinity,
          id: popupToast.id
        }
      );
    });

  }, [toasts]);

  useEffect(
    () => () => {
      shownToastIds.current.forEach((toastId) => {
        sonnerToast.dismiss(toastId);
      });
      shownToastIds.current.clear();
    },
    []
  );

  useEffect(() => {
    if (
      activeModal !== null ||
      !renderedModalRef.current
    ) {
      return;
    }

    if (window.matchMedia(REDUCED_MOTION_MEDIA_QUERY).matches) {
      completeModalDismissal();
      return;
    }

    popupDismissalTimeoutRef.current = window.setTimeout(
      completeModalDismissal,
      POPUP_MODAL_DISMISSAL_FALLBACK_DELAY_MS
    );

    return () => {
      if (popupDismissalTimeoutRef.current !== null) {
        window.clearTimeout(popupDismissalTimeoutRef.current);
        popupDismissalTimeoutRef.current = null;
      }
    };
  }, [activeModal]);

  if (activeModal) {
    renderedModalRef.current = activeModal;
  }

  const renderedModal = renderedModalRef.current;

  if (!renderedModal) {
    return null;
  }

  return (
    <Dialog
      open={activeModal !== null}
      onOpenChange={(isOpen) => {
        if (!isOpen) {
          dismissActivePopup();
        }
      }}
    >
      <DialogContent
        className={`${POPUP_MODAL_ENTRANCE_CLASS} orbit-dialog game-panel !left-[50vw] !top-[50vh] !w-[min(60rem,calc(100vw-4rem))] !max-w-none !translate-x-[-50%] !translate-y-[-50%] flex max-h-[calc(100vh-3rem)] overflow-y-auto rounded-none border-0 p-8 text-[var(--game-ink)] shadow-none ring-0 max-md:!w-[min(42rem,calc(100vw-2rem))] max-md:p-5`}
        onAnimationEnd={(event) => {
          if (
            event.target !== event.currentTarget ||
            activeModal !== null
          ) {
            return;
          }

          completeModalDismissal();
        }}
        overlayClassName={POPUP_MODAL_OVERLAY_CLASS}
        showCloseButton={false}
      >
        <PopupModalContent
          footer={
            <div className="flex justify-end">
              <DialogClose asChild>
                <Button
                  size="screen"
                  type="button"
                  variant="screen"
                >
                  Continue
                </Button>
              </DialogClose>
            </div>
          }
          popup={renderedModal}
        />
      </DialogContent>
    </Dialog>
  );
};
