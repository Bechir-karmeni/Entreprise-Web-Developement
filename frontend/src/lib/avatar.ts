/** The avatar a user builds: one number per part, stored on the server as "skin=2;hair=5;...". */
export interface AvatarConfig {
  skin: number;
  hair: number;
  hairColor: number;
  eyes: number;
  mouth: number;
  beard: number;
  accessory: number;
  shirt: number;
  background: number;
}

export const SKIN_TONES = ["#f6d7c3", "#eac0a0", "#d9a07b", "#b97a55", "#8d5a3b", "#5e3a26"];
export const HAIR_COLORS = ["#2b1d16", "#5a3825", "#a0632f", "#d8b36a", "#b8442d", "#9a9a9a", "#3b4f8f"];
export const SHIRT_COLORS = ["#c4472f", "#3e7a4c", "#c28a22", "#2f4d7a", "#1c1a17", "#7a4f8f"];
export const BACKGROUNDS = ["#e9dfcf", "#d6e6d6", "#f3ddd5", "#f2e5c6", "#dde3ef", "#ead9ec"];
export const HAIR_STYLES = ["none", "short", "sidePart", "buzz", "curly", "long", "bun", "afro"] as const;
export const EYE_STYLES = ["dots", "round", "happy", "lashes"] as const;
export const MOUTHS = ["smile", "grin", "neutral", "open"] as const;
export const BEARDS = ["none", "mustache", "beard"] as const;
export const ACCESSORIES = ["none", "glasses", "roundGlasses", "cap", "headband", "earrings"] as const;

/** How many choices each part has, in the order the editor shows them. */
export const PART_SIZES: Record<keyof AvatarConfig, number> = {
  skin: SKIN_TONES.length,
  hair: HAIR_STYLES.length,
  hairColor: HAIR_COLORS.length,
  eyes: EYE_STYLES.length,
  mouth: MOUTHS.length,
  beard: BEARDS.length,
  accessory: ACCESSORIES.length,
  shirt: SHIRT_COLORS.length,
  background: BACKGROUNDS.length,
};

const KEYS: Record<keyof AvatarConfig, string> = {
  skin: "skin",
  hair: "hair",
  hairColor: "hairc",
  eyes: "eyes",
  mouth: "mouth",
  beard: "beard",
  accessory: "acc",
  shirt: "shirt",
  background: "bg",
};

const PARTS = Object.keys(PART_SIZES) as (keyof AvatarConfig)[];

/** "skin=2;hair=5;..." in a fixed order. Matches the server's check: lowercase keys, numbers 0 to 99. */
export function encodeAvatar(config: AvatarConfig): string {
  return PARTS.map((part) => `${KEYS[part]}=${config[part]};`).join("");
}

/** Reads a stored avatar. Unknown keys are ignored and out-of-range numbers fall back to the seed avatar. */
export function decodeAvatar(text: string | null | undefined, seed = ""): AvatarConfig {
  const config = seedAvatar(seed);
  if (!text) return config;
  const values = new Map(
    text
      .split(";")
      .map((pair) => pair.split("="))
      .filter((pair) => pair.length === 2)
      .map(([key, value]) => [key, Number(value)] as const),
  );
  for (const part of PARTS) {
    const value = values.get(KEYS[part]);
    if (value !== undefined && Number.isInteger(value) && value >= 0 && value < PART_SIZES[part]) {
      config[part] = value;
    }
  }
  return config;
}

/** A stable starting avatar from a name or email, so every user has one before they build their own. */
export function seedAvatar(seed: string): AvatarConfig {
  let hash = 2166136261;
  for (const char of seed) {
    hash = Math.imul(hash ^ char.charCodeAt(0), 16777619) >>> 0;
  }
  const pick = (size: number) => {
    hash = Math.imul(hash ^ (hash >>> 13), 1274126177) >>> 0;
    return hash % size;
  };
  return {
    skin: pick(SKIN_TONES.length),
    hair: 1 + pick(HAIR_STYLES.length - 1),
    hairColor: pick(HAIR_COLORS.length - 1),
    eyes: pick(2),
    mouth: 0,
    beard: 0,
    accessory: 0,
    shirt: pick(SHIRT_COLORS.length),
    background: pick(BACKGROUNDS.length),
  };
}

/** A random avatar for the "Surprise me" button. */
export function randomAvatar(random: () => number = Math.random): AvatarConfig {
  const config = {} as AvatarConfig;
  for (const part of PARTS) {
    config[part] = Math.floor(random() * PART_SIZES[part]);
  }
  return config;
}
