import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Floating action menu rendered via React Portal into document.body with fixed viewport positioning.
 * Prevents clipping inside .table-responsive or overflow containers on tables of any row count.
 */
export default function AccountActionMenu({ anchorEl, open, onClose, children }) {
  const menuRef = useRef(null);
  const [coords, setCoords] = useState(null);

  useLayoutEffect(() => {
    if (!open || !anchorEl) {
      setCoords(null);
      return undefined;
    }

    function updatePosition() {
      if (!anchorEl || !document.body.contains(anchorEl)) {
        onClose?.();
        return;
      }
      const rect = anchorEl.getBoundingClientRect();
      const menuEl = menuRef.current;
      const menuWidth = menuEl ? menuEl.offsetWidth || 232 : 232;
      const menuHeight = menuEl ? menuEl.offsetHeight || 360 : 360;
      const margin = 12;

      const left = Math.max(
        margin,
        Math.min(window.innerWidth - menuWidth - margin, rect.right - menuWidth)
      );

      const spaceBelow = window.innerHeight - rect.bottom - margin;
      const spaceAbove = rect.top - margin;

      let top;
      if (spaceBelow >= menuHeight || spaceBelow >= spaceAbove) {
        top = Math.min(
          window.innerHeight - Math.min(menuHeight, window.innerHeight - margin * 2) - margin,
          rect.bottom + 6
        );
      } else {
        top = Math.max(margin, rect.top - menuHeight - 6);
      }

      setCoords({
        top: Math.max(margin, top),
        left,
        maxHeight: Math.max(180, window.innerHeight - margin * 2),
      });
    }

    updatePosition();
    const rafId = window.requestAnimationFrame(updatePosition);

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [open, anchorEl, onClose]);

  useEffect(() => {
    if (!open) return undefined;

    function handleMouseDown(e) {
      if (menuRef.current && menuRef.current.contains(e.target)) return;
      if (anchorEl && anchorEl.contains(e.target)) return;
      onClose?.();
    }

    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose?.();
    }

    document.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, anchorEl, onClose]);

  if (!open || !anchorEl) return null;

  return createPortal(
    <div
      ref={menuRef}
      className="sz-adm-action-menu sz-adm-action-menu-portal"
      role="menu"
      style={{
        position: 'fixed',
        top: coords ? `${coords.top}px` : '-9999px',
        left: coords ? `${coords.left}px` : '-9999px',
        maxHeight: coords ? `${coords.maxHeight}px` : undefined,
        visibility: coords ? 'visible' : 'hidden',
      }}
    >
      {children}
    </div>,
    document.body
  );
}
