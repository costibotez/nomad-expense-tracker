import type { CSSProperties } from "react";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** The value for screen readers, hidden inline so it stays hidden even without the stylesheet. */
const SR_ONLY: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
};

/**
 * A figure whose digits roll to their value on a spring, from 0 when it first
 * appears and from the old value when it changes. Takes the formatted string,
 * so the currency sign and separators stay still. Pure markup, so it renders
 * in server components too; the motion is in globals.css.
 */
export function Roll({ value, className = "" }: { value: string; className?: string }) {
  const chars = [...value];
  return (
    <span className={`roll ${className}`}>
      <span style={SR_ONLY}>{value}</span>
      {chars.map((ch, i) => {
        // Keyed from the right, so the units column stays the units column.
        const fromRight = chars.length - i;
        if (ch < "0" || ch > "9") {
          return (
            <span key={`s${fromRight}`} aria-hidden>
              {ch}
            </span>
          );
        }
        return (
          <span key={`d${fromRight}`} className="roll-digit" aria-hidden>
            <span className="roll-col" style={{ "--d": Number(ch), "--n": fromRight - 1 } as CSSProperties}>
              {/* Only the real digit shows without the stylesheet, so a stale or missing one never prints 0 to 9. */}
              {DIGITS.map((d) => (
                <span key={d} style={d === ch ? undefined : { display: "none" }}>
                  {d}
                </span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}
