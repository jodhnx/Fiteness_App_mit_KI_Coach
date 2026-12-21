-- Additive catalog metadata. Existing library rows stay unchanged.

CREATE TABLE "ExerciseCatalogMeta" (
    "slug" TEXT NOT NULL,
    "exerciseLibraryId" TEXT NOT NULL,
    "nameEn" TEXT,
    "aliases" TEXT[],
    "searchText" TEXT NOT NULL,
    "trainingCategory" TEXT,
    "trainingLocations" TEXT[],
    "payload" JSONB NOT NULL,

    CONSTRAINT "ExerciseCatalogMeta_pkey" PRIMARY KEY ("slug")
);

CREATE UNIQUE INDEX "ExerciseCatalogMeta_exerciseLibraryId_key" ON "ExerciseCatalogMeta"("exerciseLibraryId");
CREATE INDEX "ExerciseCatalogMeta_searchText_idx" ON "ExerciseCatalogMeta"("searchText");
CREATE INDEX "ExerciseCatalogMeta_trainingCategory_idx" ON "ExerciseCatalogMeta"("trainingCategory");

ALTER TABLE "ExerciseCatalogMeta"
  ADD CONSTRAINT "ExerciseCatalogMeta_exerciseLibraryId_fkey"
  FOREIGN KEY ("exerciseLibraryId") REFERENCES "ExerciseLibrary"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "FoodCatalogMeta" (
    "slug" TEXT NOT NULL,
    "foodItemId" TEXT NOT NULL,
    "aliases" TEXT[],
    "countries" TEXT[],
    "searchText" TEXT NOT NULL,
    "referenceUnit" TEXT NOT NULL,
    "payload" JSONB NOT NULL,

    CONSTRAINT "FoodCatalogMeta_pkey" PRIMARY KEY ("slug")
);

CREATE UNIQUE INDEX "FoodCatalogMeta_foodItemId_key" ON "FoodCatalogMeta"("foodItemId");
CREATE INDEX "FoodCatalogMeta_searchText_idx" ON "FoodCatalogMeta"("searchText");

ALTER TABLE "FoodCatalogMeta"
  ADD CONSTRAINT "FoodCatalogMeta_foodItemId_fkey"
  FOREIGN KEY ("foodItemId") REFERENCES "FoodItem"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;
