import { useId } from "react";
import {
  ACCESSORIES,
  BACKGROUNDS,
  BEARDS,
  EYE_STYLES,
  HAIR_COLORS,
  HAIR_STYLES,
  MOUTHS,
  SHIRT_COLORS,
  SKIN_TONES,
  type AvatarConfig,
} from "../lib/avatar";

/** How the day is going, shown on the face. "default" keeps the expression the user picked. */
export type AvatarMood = "default" | "happy" | "proud" | "hungry" | "concerned" | "sleepy";

const INK = "#1c1a17";

/** Darker shade of a hex colour, for the neck and outlines. */
function shade(hex: string, amount = 0.14): string {
  const value = parseInt(hex.slice(1), 16);
  const channel = (shift: number) => Math.max(0, Math.round(((value >> shift) & 255) * (1 - amount)));
  return `#${[16, 8, 0].map((shift) => channel(shift).toString(16).padStart(2, "0")).join("")}`;
}

/**
 * The user's avatar, drawn as SVG from their chosen parts. Decorative by default (the name is shown next to it);
 * pass a label when the avatar stands alone.
 */
export function Avatar({
  config,
  mood = "default",
  size = 40,
  label,
  className = "",
}: {
  config: AvatarConfig;
  mood?: AvatarMood;
  size?: number;
  label?: string;
  className?: string;
}) {
  const clipId = useId();
  const skin = SKIN_TONES[config.skin];
  const hairColor = HAIR_COLORS[config.hairColor];
  const hair = HAIR_STYLES[config.hair];
  const accessory = ACCESSORIES[config.accessory];
  const mouth =
    mood === "happy" || mood === "proud" ? "grin" : mood === "hungry" ? "open" : mood === "concerned" ? "wavy" : mood === "sleepy" ? "neutral" : MOUTHS[config.mouth];
  const eyes = mood === "proud" ? "happy" : mood === "sleepy" ? "closed" : EYE_STYLES[config.eyes];

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={`shrink-0 ${className}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="60" cy="60" r="60" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="120" height="120" fill={BACKGROUNDS[config.background]} />
        <HairBack style={hair} color={hairColor} />
        {/* Body and neck */}
        <path d="M16 124 C18 98 36 88 60 88 C84 88 102 98 104 124 Z" fill={SHIRT_COLORS[config.shirt]} />
        <path d="M50 88 Q60 96 70 88" fill="none" stroke={shade(SHIRT_COLORS[config.shirt], 0.25)} strokeWidth="2" />
        <rect x="52" y="72" width="16" height="17" rx="6" fill={shade(skin)} />
        {/* Ears and head */}
        <circle cx="36" cy="59" r="5.5" fill={skin} />
        <circle cx="84" cy="59" r="5.5" fill={skin} />
        <ellipse cx="60" cy="56" rx="24" ry="27" fill={skin} />
        {accessory === "earrings" && (
          <>
            <circle cx="36" cy="66" r="2.2" fill="#d8b36a" />
            <circle cx="84" cy="66" r="2.2" fill="#d8b36a" />
          </>
        )}
        {(mood === "happy" || mood === "proud") && (
          <>
            <circle cx="45" cy="66" r="4.5" fill="#e0614a" opacity="0.22" />
            <circle cx="75" cy="66" r="4.5" fill="#e0614a" opacity="0.22" />
          </>
        )}
        <Brows mood={mood} color={hair === "none" ? shade(skin, 0.45) : hairColor} />
        <Eyes style={eyes} />
        <Beard style={BEARDS[config.beard]} color={hairColor} />
        <Mouth style={mouth} />
        <HairFront style={hair} color={hairColor} />
        <Accessory style={accessory} />
      </g>
    </svg>
  );
}

function HairBack({ style, color }: { style: (typeof HAIR_STYLES)[number]; color: string }) {
  if (style === "long") return <path d="M33 58 C30 28 45 20 60 20 C76 20 90 28 87 58 L90 100 C80 106 40 106 30 100 Z" fill={color} />;
  if (style === "afro") return <circle cx="60" cy="46" r="35" fill={color} />;
  if (style === "bun") return <circle cx="60" cy="22" r="10" fill={color} />;
  return null;
}

function HairFront({ style, color }: { style: (typeof HAIR_STYLES)[number]; color: string }) {
  switch (style) {
    case "short":
    case "bun":
      return <path d="M35 54 C34 32 47 25 60 25 C74 25 86 32 85 54 C80 42 72 37 60 37 C48 37 40 42 35 54 Z" fill={color} />;
    case "sidePart":
      return <path d="M35 55 C33 30 51 23 64 25 C80 27 87 38 85 55 C79 41 67 36 52 40 C44 42 38 47 35 55 Z" fill={color} />;
    case "buzz":
      return <path d="M37 48 C38 34 48 29 60 29 C72 29 82 34 83 48 C76 41 68 39 60 39 C52 39 44 41 37 48 Z" fill={color} opacity="0.85" />;
    case "curly":
      return (
        <g fill={color}>
          {[
            [38, 44],
            [44, 35],
            [53, 30],
            [63, 29],
            [72, 32],
            [80, 39],
            [83, 48],
            [36, 52],
          ].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="8" />
          ))}
        </g>
      );
    case "long":
      return <path d="M35 56 C33 30 47 24 60 24 C74 24 87 30 85 56 C82 44 74 38 64 38 C60 44 50 46 40 46 C38 49 36 52 35 56 Z" fill={color} />;
    case "afro":
      return <path d="M37 50 C38 36 48 31 60 31 C72 31 82 36 83 50 C76 44 68 42 60 42 C52 42 44 44 37 50 Z" fill={color} />;
    default:
      return null;
  }
}

function Brows({ mood, color }: { mood: AvatarMood; color: string }) {
  const common = { fill: "none", stroke: color, strokeWidth: 2.4, strokeLinecap: "round" as const };
  if (mood === "concerned" || mood === "hungry") {
    return (
      <>
        <path d="M45 50 L53 47" {...common} />
        <path d="M67 47 L75 50" {...common} />
      </>
    );
  }
  if (mood === "happy" || mood === "proud") {
    return (
      <>
        <path d="M45 48 Q49 44 54 47" {...common} />
        <path d="M66 47 Q71 44 75 48" {...common} />
      </>
    );
  }
  return (
    <>
      <path d="M45 49 L54 48" {...common} />
      <path d="M66 48 L75 49" {...common} />
    </>
  );
}

function Eyes({ style }: { style: (typeof EYE_STYLES)[number] | "closed" }) {
  if (style === "closed") {
    return (
      <g fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round">
        <path d="M46 58 Q50 61 54 58" />
        <path d="M66 58 Q70 61 74 58" />
      </g>
    );
  }
  if (style === "happy") {
    return (
      <g fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round">
        <path d="M46 59 Q50 54 54 59" />
        <path d="M66 59 Q70 54 74 59" />
      </g>
    );
  }
  if (style === "round") {
    return (
      <g>
        <circle cx="50" cy="58" r="4.6" fill="#fff" />
        <circle cx="70" cy="58" r="4.6" fill="#fff" />
        <circle cx="50.6" cy="58.4" r="2.5" fill={INK} />
        <circle cx="70.6" cy="58.4" r="2.5" fill={INK} />
      </g>
    );
  }
  return (
    <g>
      <circle cx="50" cy="58" r="2.7" fill={INK} />
      <circle cx="70" cy="58" r="2.7" fill={INK} />
      {style === "lashes" && (
        <g stroke={INK} strokeWidth="1.6" strokeLinecap="round">
          <path d="M46.5 55 L45 53.5" />
          <path d="M73.5 55 L75 53.5" />
        </g>
      )}
    </g>
  );
}

function Mouth({ style }: { style: (typeof MOUTHS)[number] | "wavy" }) {
  switch (style) {
    case "grin":
      return (
        <g>
          <path d="M50 68 Q60 81 70 68 Z" fill="#7a2e2e" />
          <path d="M52 68.6 L68 68.6 L66.5 71 L53.5 71 Z" fill="#fff" />
        </g>
      );
    case "neutral":
      return <path d="M54 71 L66 71" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />;
    case "open":
      return <ellipse cx="60" cy="72" rx="3.6" ry="4.6" fill="#7a2e2e" />;
    case "wavy":
      return <path d="M53 72 Q56.5 69 60 72 Q63.5 75 67 72" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />;
    default:
      return <path d="M52 69 Q60 76 68 69" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />;
  }
}

function Beard({ style, color }: { style: (typeof BEARDS)[number]; color: string }) {
  if (style === "mustache") {
    return <path d="M51 66 Q56 62.5 60 65.5 Q64 62.5 69 66 Q64 68.5 60 67 Q56 68.5 51 66 Z" fill={color} />;
  }
  if (style === "beard") {
    return <path d="M36 58 C37 82 49 86 60 86 C71 86 83 82 84 58 C80 72 72 78 60 78 C48 78 40 72 36 58 Z M52 66 Q60 62 68 66 Q60 67 52 66 Z" fill={color} />;
  }
  return null;
}

function Accessory({ style }: { style: (typeof ACCESSORIES)[number] }) {
  switch (style) {
    case "glasses":
      return (
        <g fill="#ffffff33" stroke={INK} strokeWidth="2">
          <rect x="42" y="52" width="15" height="11" rx="3" />
          <rect x="63" y="52" width="15" height="11" rx="3" />
          <path d="M57 57 L63 57" fill="none" />
        </g>
      );
    case "roundGlasses":
      return (
        <g fill="#ffffff33" stroke="#a0632f" strokeWidth="2">
          <circle cx="50" cy="58" r="7.5" />
          <circle cx="70" cy="58" r="7.5" />
          <path d="M57.5 57 Q60 55 62.5 57" fill="none" />
        </g>
      );
    case "cap":
      return (
        <g>
          <path d="M33 47 C33 28 46 21 60 21 C74 21 87 28 87 47 Z" fill="#c4472f" />
          <path d="M58 45 L98 47 C98 51 92 52 60 50 Z" fill="#9c3624" />
          <circle cx="60" cy="22" r="2.4" fill="#9c3624" />
        </g>
      );
    case "headband":
      return <path d="M36 44 C44 36 76 36 84 44 L84 49 C76 42 44 42 36 49 Z" fill="#3e7a4c" />;
    default:
      return null;
  }
}
