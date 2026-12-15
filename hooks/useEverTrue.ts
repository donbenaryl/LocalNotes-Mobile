import { useState } from "react";

/**
 * Latches true once `value` has been true. Use to mount heavy, normally-hidden
 * UI (modals, sheets) only after its first open, then keep it mounted so the
 * close animation still plays.
 */
export function useEverTrue(value: boolean): boolean {
  const [ever, setEver] = useState(value);
  if (value && !ever) setEver(true);
  return ever || value;
}
