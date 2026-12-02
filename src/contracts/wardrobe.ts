/**
 * Wardrobe: clothes the player owns in the game, typed in by the player, and
 * looks they saved. Kept on the device and carried in backups (optional field).
 */
export type WardrobeWho = "Jason" | "Lucia";
export type WardrobeSlot = "hat" | "glasses" | "top" | "outer" | "bottom" | "onepiece" | "shoes" | "accessory";
export type WardrobeColour =
  | "black" | "white" | "grey" | "navy" | "beige" | "brown" | "denim"
  | "red" | "orange" | "yellow" | "green" | "teal" | "blue" | "purple" | "pink"
  | "print" | "metallic";
export type WardrobeVibe = "casual" | "beach" | "street" | "smart" | "sporty" | "tactical" | "flashy";
export type WardrobeOccasion = "any" | "beach" | "night" | "street" | "lowkey" | "photo" | "sporty" | "mono" | "tourist" | "clash";

export interface WardrobeItem {
  id: string;
  who: WardrobeWho;
  slot: WardrobeSlot;
  name: string;
  colour: WardrobeColour;
  vibes: WardrobeVibe[];
  /** The player's favourites get picked more often. */
  favourite?: boolean;
  /** When the player last wore it ("Wore it"), so ideas rotate. */
  wornAt?: string;
  /** An authentic in-game image of this item from an approved source (see docs/CONTRACTS.md). */
  image?: string;
}

export interface SavedLook {
  id: string;
  who: WardrobeWho;
  itemIds: string[];
  occasion: WardrobeOccasion;
}

export interface Wardrobe {
  items: WardrobeItem[];
  looks: SavedLook[];
}
