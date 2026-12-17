export type AvatarHeadAccessory = 'none' | 'beret' | 'halo' | 'crown';

export interface AvatarColors {
  skin: string;
  hair: string;
  outfitPrimary: string;
  outfitSecondary: string;
  accent: string;
  shoes: string;
  eyes: string;
}

export interface AvatarAccessories {
  head: AvatarHeadAccessory;
  scarf: boolean;
  cape: boolean;
  /** Couleur optionnelle d'un anneau discret au sol autour de l'avatar. */
  auraColor: string | null;
}

/**
 * Configuration modulaire de l'avatar.
 * Pensée pour être branchée directement à un futur panneau de personnalisation
 * via `avatar.updateConfig(...)` sans modifier le moteur 3D.
 */
export interface AvatarConfig {
  /** Facteur d'échelle global (1.0 = taille standard ~1.95 unités). */
  scale: number;
  colors: AvatarColors;
  accessories: AvatarAccessories;
}

export type PartialAvatarConfig = {
  scale?: number;
  colors?: Partial<AvatarColors>;
  accessories?: Partial<AvatarAccessories>;
};

export const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  scale: 1,
  colors: {
    skin: '#f3d2bd',
    hair: '#1d1c27',
    outfitPrimary: '#24293d', // Manteau long élégant bleu nuit
    outfitSecondary: '#ece7df', // Pull clair dessous
    accent: '#e4b86a', // Touches dorées (écharpe / boutons)
    shoes: '#171720',
    eyes: '#1a1924',
  },
  accessories: {
    head: 'none',
    scarf: true,
    cape: false,
    auraColor: '#e4b86a',
  },
};

export function mergeAvatarConfig(
  base: AvatarConfig,
  patch: PartialAvatarConfig
): AvatarConfig {
  return {
    scale: patch.scale ?? base.scale,
    colors: {
      ...base.colors,
      ...(patch.colors ?? {}),
    },
    accessories: {
      ...base.accessories,
      ...(patch.accessories ?? {}),
    },
  };
}
