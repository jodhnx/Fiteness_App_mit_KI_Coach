/**
 * Curated Unsplash food photos per catalog recipe id.
 * Stable CDN URLs — Next/Image optimizes + caches.
 */

const q = "auto=format&fit=crop&w=800&q=75";

function u(photoPath: string) {
  return `https://images.unsplash.com/${photoPath}?${q}`;
}

/** Map FitnessRecipe.id → food photo URL */
export const RECIPE_IMAGE_BY_ID: Record<string, string> = {
  // Breakfast
  "protein-pancakes": u("photo-1567620905732-2d1ec7ab7445"),
  "protein-oats": u("photo-1517673400267-0251440c45dc"),
  "overnight-oats": u("photo-1484723091739-30a097e8f929"),
  "protein-french-toast": u("photo-1482049016688-2d3e1b311543"),
  "omelett-breakfast": u("photo-1525351484163-7529414344d8"),
  "egg-wrap": u("photo-1626700051175-6818013e1d4f"),
  "yogurt-bowl": u("photo-1488477181946-6428a0291777"),
  "smoothie-bowl": u("photo-1590301157890-4810ed352733"),
  "protein-porridge": u("photo-1571197119809-5ac9e1bb6f6b"),
  "eggs-toast": u("photo-1525351484163-7529414344d8"),
  "cottage-cheese-bowl": u("photo-1626074353765-517a681e40be"),
  "chia-pudding": u("photo-1490474418585-ba9bad8fd0ea"),

  // Lunch
  "chicken-rice": u("photo-1604908176997-125f25cc6f3d"),
  "chicken-teriyaki": u("photo-1598515214211-89d3c73ae83b"),
  "chicken-wrap": u("photo-1626700051175-6818013e1d4f"),
  "chicken-curry": u("photo-1585937421612-70a008356fbe"),
  "chicken-pasta": u("photo-1621996346565-e3dbc646d9a9"),
  "burrito-bowl": u("photo-1626700051175-6818013e1d4f"),
  "beef-rice": u("photo-1546833999-b9f581a1996d"),
  "beef-wrap": u("photo-1565299585323-38d6b0865b47"),
  "turkey-bowl": u("photo-1546069901-ba9599a7e63c"),
  "tuna-rice": u("photo-1579584425555-c3ce17fd4351"),
  "salmon-potato": u("photo-1467003909585-2f8a72700288"),
  "tofu-bowl": u("photo-1512621776951-a57141f2eefd"),

  // Dinner
  "high-protein-pizza": u("photo-1565299624946-b28f40a0ae38"),
  "chicken-bowl-dinner": u("photo-1604908176997-125f25cc6f3d"),
  "steak-potatoes": u("photo-1600891964092-4316c288032e"),
  "chicken-pasta-dinner": u("photo-1621996346565-e3dbc646d9a9"),
  "omelette-dinner": u("photo-1525351484163-7529414344d8"),
  "high-protein-burger": u("photo-1568901346375-23c9450c58cd"),
  "protein-salad": u("photo-1512621776951-a57141f2eefd"),
  "turkey-wrap-dinner": u("photo-1626700051175-6818013e1d4f"),
  "potatoes-chicken": u("photo-1598515214211-89d3c73ae83b"),
  "shrimp-veggie": u("photo-1559339352-11d035aa65de"),
  "veggie-chili": u("photo-1455619452474-d2be8b1e70cd"),

  // Snacks
  "protein-mug-cake": u("photo-1578985545062-69928b1d9587"),
  "protein-cookies": u("photo-1499636136210-6f4ee915583e"),
  "protein-balls": u("photo-1606313564200-e75d5e30476c"),
  "greek-yogurt-bowl": u("photo-1488477181946-6428a0291777"),
  "protein-shake": u("photo-1577803645773-f96470509666"),
  "protein-pudding": u("photo-1488477181946-6428a0291777"),
  "fruit-yogurt": u("photo-1488477181946-6428a0291777"),
  "protein-smoothie-snack": u("photo-1505252585461-04db1eb85825"),
  "rice-cakes-skyr": u("photo-1606312619070-d48b4cbc6b04"),
  "edamame-snack": u("photo-1582515073490-39981397c445"),
  "mini-pancakes-snack": u("photo-1567620905732-2d1ec7ab7445"),
  "cottage-snack": u("photo-1626074353765-517a681e40be"),

  // Extra
  "avocado-toast-egg": u("photo-1525351484163-7529414344d8"),
  "bircher-muesli": u("photo-1517673400267-0251440c45dc"),
  "shakshuka-light": u("photo-1590412203988-a76024f22763"),
  "chicken-quinoa": u("photo-1546069901-ba9599a7e63c"),
  "poke-bowl-light": u("photo-1546069901-ba9599a7e63c"),
  "lentil-dal": u("photo-1546833999-b9f581a1996d"),
  "cod-veggie": u("photo-1519708227418-c8fd9a32b7a2"),
  "zucchini-lasagna": u("photo-1574894709920-11b28e7367e3"),
  "miso-soup-tofu": u("photo-1547592166-23ac45744acd"),
  "protein-ice-cream": u("photo-1563805042-7684c019e1cb"),
  "tuna-cucumber": u("photo-1579584425555-c3ce17fd4351"),
  "hummus-veggie": u("photo-1571066811602-716837d681de"),
};

/** Fallback by meal slot when a recipe has no dedicated photo. */
export const RECIPE_IMAGE_BY_SLOT: Record<string, string> = {
  BREAKFAST: u("photo-1533089860892-a7c6f0a88666"),
  LUNCH: u("photo-1546069901-ba9599a7e63c"),
  DINNER: u("photo-1467003909585-2f8a72700288"),
  SNACK: u("photo-1488477181946-6428a0291777"),
};

export const FOOD_PHOTO_POOL = [
  "photo-1490645935967-10de6ba17061",
  "photo-1498837167922-ddd27525d352",
  "photo-1504674900247-0877df9cc836",
  "photo-1511690656952-34342bb7c2f2",
  "photo-1473093295043-cdd812d0e601",
  "photo-1467003909585-2f8a72700288",
  "photo-1540189549336-e6e99c3679fe",
  "photo-1565299624946-b28f40a0ae38",
  "photo-1567620905732-2d1ec7ab7445",
  "photo-1482049016688-2d3e1b311543",
  "photo-1484723091739-30a097e8f929",
  "photo-1493770348161-369560ae357d",
  "photo-1506084868230-bb9d95c24759",
  "photo-1512621776951-a57141f2eefd",
  "photo-1546069901-ba9599a7e63c",
  "photo-1547592180-85f173990554",
  "photo-1555939594-58d7cb561ad1",
  "photo-1563379926898-05f4575a45d8",
  "photo-1565299585323-38d6b0865b47",
  "photo-1574484284002-952d92456975",
  "photo-1604908176997-125f25cc6f3d",
  "photo-1600891964092-4316c288032e",
  "photo-1414235077428-338989a2e8c0",
  "photo-1432139555190-58524dae6a55",
  "photo-1455619452474-d2be8b1e70cd",
  "photo-1476224203421-9ac39bcb3327",
  "photo-1481931098730-318b6f776db0",
  "photo-1498837167922-ddd27525d352",
  "photo-1504674900247-0877df9cc836",
  "photo-1511690656952-34342bb7c2f2",
  "photo-1529042410759-befb1204b468",
  "photo-1544025162-d76694265947",
  "photo-1551183053-bf91a1d81141",
  "photo-1551782450-a2132b4ba21d",
  "photo-1559339352-11d035aa65de",
  "photo-1563379091339-03b21ab4a4f8",
  "photo-1571091718767-18b5b1457add",
  "photo-1574484284002-952d92456975",
  "photo-1585937421612-70a008356fbe",
  "photo-1598515214211-89d3c73ae83b",
  "photo-1604908177453-7462950a6a3b",
  "photo-1617093727343-374698b1b08d",
  "photo-1621996346565-e3dbc646d9a9",
  "photo-1626700051175-6818013e1d4f",
  "photo-1632778149955-e80f8ceca2e8",
  "photo-1478144592103-25e218a04891",
  "photo-1490474418585-ba9bad8fd0ea",
  "photo-1488477181946-6428a0291777",
  "photo-1505252585461-04db1eb85825",
  "photo-1517673400267-0251440c45dc",
  "photo-1525351484163-7529414344d8",
  "photo-1533089860892-a7c6f0a88666",
  "photo-1571197119809-5ac9e1bb6f6b",
  "photo-1590301157890-4810ed352733",
  "photo-1606312619070-d48b4cbc6b04",
  "photo-1606313564200-e75d5e30476c",
  "photo-1578985545062-69928b1d9587",
  "photo-1499636136210-6f4ee915583e",
  "photo-1577803645773-f96470509666",
  "photo-1563805042-7684c019e1cb",
  "photo-1546833999-b9f581a1996d",
  "photo-1519708227418-c8fd9a32b7a2",
  "photo-1574894709920-11b28e7367e3",
  "photo-1547592166-23ac45744acd",
  "photo-1579584425555-c3ce17fd4351",
  "photo-1571066811602-716837d681de",
  "photo-1590412203988-a76024f22763",
  "photo-1626074353765-517a681e40be",
  "photo-1582515073490-39981397c445",
  "photo-1568901346375-23c9450c58cd",
  "photo-1511690743698-d9d85f2fbf38",
  "photo-1490645935967-10de6ba17061",
  "photo-1504754524776-8f4f37790ca0",
  "photo-1515003197210-e0cd71810b5f",
  "photo-1526318896980-cf78c088247c",
  "photo-1543353071-873f17a7a088",
  "photo-1551218808-94e220e084d2",
  "photo-1565958011703-44f9829ba187",
  "photo-1576402187878-974f70c890a5",
  "photo-1606787366850-de6330128bfc",
  "photo-1615937657715-bc7b4b7962c1",
  "photo-1627308595229-7830a5c91f9f",
].map(u);

function hashId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return hash;
}

export function resolveRecipeImageUrl(
  id: string,
  fallback?: string | null,
  mealSlot?: string
): string | null {
  if (fallback) return fallback;
  if (RECIPE_IMAGE_BY_ID[id]) return RECIPE_IMAGE_BY_ID[id]!;
  if (FOOD_PHOTO_POOL.length > 0) {
    return FOOD_PHOTO_POOL[hashId(id) % FOOD_PHOTO_POOL.length]!;
  }
  return (mealSlot ? RECIPE_IMAGE_BY_SLOT[mealSlot] : null) || null;
}
