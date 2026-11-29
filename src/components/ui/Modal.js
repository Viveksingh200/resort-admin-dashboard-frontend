"use client";

import { useEffect } from "react";
import { Icon } from "./Icons";

export default function Modal({ isOpen, title, subtitle, onClose, children }) {
  useEffect(() => {
    if (!isOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose?.();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#181e1b]/40 backdrop-blur-[2px] p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-[12px] border border-[#e8e6e0] bg-white p-5 shadow-xl sm:max-w-lg sm:rounded-[10px] sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4 border-b border-[#f0eee8] pb-3.5">
          <div>
            {title ? (
              <h2 className="text-lg font-semibold text-[#181e1b]">{title}</h2>
            ) : null}
            {subtitle ? (
              <p className="mt-0.5 text-xs text-[#6c736f]">{subtitle}</p>
            ) : null}
          </div>
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#6c736f] hover:bg-[#f7f6f2] hover:text-[#181e1b]"
            >
              <Icon name="close" className="h-4 w-4" />
            </button>
          ) : null}
        </div>
        {children}
      </div>
    </div>
  );
}
