"use client";

import { useCallback, useEffect, useId, useRef } from "react";
import Link from "next/link";
import { Seal } from "@/components/ui/Seal";
import type { FeaturedBraceletData } from "./HeroTap";

export default function PassportPreview({
  featured,
  open,
  onClose,
  returnFocusTo
}: {
  featured: FeaturedBraceletData;
  open: boolean;
  onClose: () => void;
  returnFocusTo?: React.RefObject<HTMLElement> | (() => HTMLElement | null);
}) {
  // The home page mounts one preview per hero (phone and desktop), so the ids must not be shared.
  const uid = useId();
  const titleId = `passport-preview-title-${uid}`;
  const descId = `passport-preview-desc-${uid}`;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  // Focus goes back to the trigger only after the passport has really been open,
  // not on the first render (that put a focus ring on the button at page load).
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      wasOpenRef.current = true;
      lastFocusedRef.current = document.activeElement as HTMLElement | null;
      if (!dialog.open) {
        dialog.showModal();
      }
      // Focus heading
      requestAnimationFrame(() => {
        if (titleRef.current) {
          titleRef.current.focus();
        } else {
          const closeBtn = dialog.querySelector<HTMLElement>("[data-passport-close]");
          closeBtn?.focus();
        }
      });
    } else {
      if (dialog.open) {
        dialog.close();
      }
      // Return focus, but only if it was open.
      if (!wasOpenRef.current) return;
      wasOpenRef.current = false;
      const getFocusTarget = () => {
        if (typeof returnFocusTo === "function") {
          return returnFocusTo();
        }
        if (returnFocusTo && "current" in returnFocusTo) {
          return returnFocusTo.current;
        }
        return lastFocusedRef.current;
      };
      const target = getFocusTarget();
      if (target && typeof target.focus === "function") {
        // Small delay to let close animation/state settle if any
        requestAnimationFrame(() => target.focus());
      }
    }
  }, [open, returnFocusTo]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const handleDialogClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const handleScrimClick = useCallback(
    (e: React.MouseEvent<HTMLDialogElement>) => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      const rect = dialog.getBoundingClientRect();
      // If click is on backdrop (outside the card)
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      ) {
        handleClose();
      }
    },
    [handleClose]
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.addEventListener("close", handleDialogClose);
    return () => dialog.removeEventListener("close", handleDialogClose);
  }, [handleDialogClose]);

  return (
    <dialog
      ref={dialogRef}
      className="passport-preview"
      onClick={handleScrimClick}
      aria-labelledby={titleId}
      aria-describedby={descId}
    >
      <div className="passport-preview__card" role="document">
        <div className="passport-preview__top-rule" aria-hidden="true" />
        <div className="passport-preview__watermark" aria-hidden="true">
          <Seal size={220} tone="dark" />
        </div>

        <header className="passport-preview__header">
          <div className="passport-preview__header-left">
            <Seal size={30} tone="dark" />
            <p className="passport-preview__mono-label">Digital passport</p>
          </div>
          <div className="passport-preview__header-right">
            <span className="passport-preview__chip">{featured.code}</span>
            <button
              type="button"
              data-passport-close
              onClick={handleClose}
              aria-label="Close passport preview"
              className="passport-preview__close"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M1.5 1.5l13 13M14.5 1.5l-13 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </header>

        <div className="passport-preview__body">
          <h2
            id={titleId}
            ref={titleRef}
            tabIndex={-1}
            className="passport-preview__title"
          >
            {featured.designName}
          </h2>
          <p className="passport-preview__artisan-line">
            Hand-strung by <strong>{featured.artisanName}</strong> · {featured.communityName}
          </p>

          <dl className="passport-preview__facts">
            <div className="passport-preview__fact">
              <dt className="passport-preview__fact-label">Edition</dt>
              <dd className="passport-preview__fact-value passport-preview__fact-value--edition">
                <span className="passport-preview__edition-num">{featured.editionNumber}</span>
                <span className="passport-preview__edition-of">of {featured.editionSize}</span>
              </dd>
            </div>
            <div className="passport-preview__fact">
              <dt className="passport-preview__fact-label">Registered</dt>
              <dd className="passport-preview__fact-value">{featured.createdLabel}</dd>
            </div>
            <div className="passport-preview__fact">
              <dt className="passport-preview__fact-label">Artisan</dt>
              <dd className="passport-preview__fact-value">{featured.artisanName}</dd>
            </div>
            <div className="passport-preview__fact">
              <dt className="passport-preview__fact-label">Community</dt>
              <dd className="passport-preview__fact-value">{featured.communityName}</dd>
            </div>
            <div className="passport-preview__fact">
              <dt className="passport-preview__fact-label">Origin</dt>
              <dd className="passport-preview__fact-value">{featured.county}, Kenya</dd>
            </div>
            <div className="passport-preview__fact">
              <dt className="passport-preview__fact-label">Collection</dt>
              <dd className="passport-preview__fact-value">{featured.collection || "The Collection"}</dd>
            </div>
          </dl>

          <p id={descId} className="passport-preview__explain">
            This is the page the tag on the bracelet opens on a phone.
          </p>

          <Link
            href={`/bracelet/${featured.code}`}
            className="passport-preview__cta"
            onClick={() => {
              // Dialog will be closed by page navigation; also close proactively
              handleClose();
            }}
          >
            Open the full passport
            <svg width="18" height="10" viewBox="0 0 18 10" fill="none" aria-hidden="true">
              <path d="M0 5h16M12 1l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
      </div>
    </dialog>
  );
}
