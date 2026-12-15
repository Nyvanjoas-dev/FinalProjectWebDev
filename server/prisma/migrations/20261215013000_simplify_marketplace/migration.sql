BEGIN;

-- Preserve account and moderation state before removing the old columns.
ALTER TABLE "User" ADD COLUMN "disabled" BOOLEAN NOT NULL DEFAULT false;
UPDATE "User" SET "disabled" = true WHERE "status" IN ('SUSPENDED', 'BANNED');

ALTER TABLE "Item" ADD COLUMN "adminDisabled" BOOLEAN NOT NULL DEFAULT false;
UPDATE "Item" SET "adminDisabled" = true WHERE "moderatedAt" IS NOT NULL;

-- Fold the removed transaction history into item and offer state.
UPDATE "Item" AS item
SET "status" = 'SOLD'
WHERE EXISTS (
  SELECT 1 FROM "Transaction" AS transaction
  WHERE transaction."itemId" = item."id" AND transaction."status" = 'COMPLETED'
);

UPDATE "Item" AS item
SET "status" = 'UNAVAILABLE'
WHERE item."status" <> 'SOLD'
  AND EXISTS (
    SELECT 1 FROM "Transaction" AS transaction
    WHERE transaction."itemId" = item."id" AND transaction."status" IN ('AGREED', 'DISPUTED')
  );

UPDATE "Offer" AS offer
SET "status" = 'ACCEPTED'
FROM "Transaction" AS transaction
WHERE transaction."offerId" = offer."id";

UPDATE "Offer" SET "status" = 'REJECTED' WHERE "status" = 'COUNTERED';

-- Keep only buyer-created, consistent pending offers on publicly available items.
UPDATE "Offer" AS offer
SET "status" = 'REJECTED'
WHERE offer."status" = 'PENDING'
  AND (
    offer."createdByRole" <> 'BUYER'
    OR offer."createdBy" IS DISTINCT FROM offer."buyerId"
    OR NOT EXISTS (
      SELECT 1 FROM "Conversation" AS conversation
      WHERE conversation."id" = offer."conversationId"
        AND conversation."itemId" = offer."itemId"
        AND conversation."buyerId" = offer."buyerId"
        AND conversation."sellerId" = offer."sellerId"
    )
    OR NOT EXISTS (
      SELECT 1 FROM "Item" AS item
      WHERE item."id" = offer."itemId" AND item."status" = 'ACTIVE' AND item."adminDisabled" = false
    )
  );

-- Replace dynamic categories with the five stable identifiers.
ALTER TABLE "Item" DROP CONSTRAINT "Item_categoryId_fkey";

UPDATE "Item" AS item
SET "categoryId" = CASE
  WHEN category."id" = 'cat-furniture'
    OR lower(category."slug") IN ('furniture', 'meubles', 'mobilier')
    OR lower(category."name") IN ('furniture', 'meubles', 'mobilier')
    THEN 'cat-furniture'
  WHEN category."id" = 'cat-literature'
    OR lower(category."slug") IN ('literature', 'litterature', 'littérature')
    OR lower(category."name") IN ('literature', 'litterature', 'littérature')
    THEN 'cat-literature'
  WHEN category."id" = 'cat-technology'
    OR lower(category."slug") IN ('technology', 'technologie', 'informatique')
    OR lower(category."name") IN ('technology', 'technologie', 'informatique')
    THEN 'cat-technology'
  WHEN category."id" = 'cat-services'
    OR lower(category."slug") IN ('service', 'services')
    OR lower(category."name") IN ('service', 'services')
    THEN 'cat-services'
  ELSE 'cat-others'
END
FROM "Category" AS category
WHERE category."id" = item."categoryId";

UPDATE "Item" SET "categoryId" = 'cat-others'
WHERE "categoryId" NOT IN ('cat-literature', 'cat-technology', 'cat-services', 'cat-furniture', 'cat-others');

UPDATE "Message" SET "readBy" = ARRAY[]::TEXT[] WHERE "readBy" IS NULL;
ALTER TABLE "Message" ALTER COLUMN "readBy" SET DEFAULT ARRAY[]::TEXT[];
ALTER TABLE "Message" ALTER COLUMN "readBy" SET NOT NULL;

-- Remove tables and columns that are no longer part of the marketplace.
DROP TABLE "Review";
DROP TABLE "Report";
DROP TABLE "SupportMessage";
DROP TABLE "PasswordResetToken";
DROP TABLE "Transaction";

ALTER TABLE "Offer" DROP CONSTRAINT "Offer_itemId_fkey";
ALTER TABLE "Offer" DROP CONSTRAINT "Offer_buyerId_fkey";
ALTER TABLE "Offer" DROP CONSTRAINT "Offer_sellerId_fkey";

ALTER TABLE "User" DROP COLUMN "status", DROP COLUMN "tokenVersion";
ALTER TABLE "Item" DROP COLUMN "featured", DROP COLUMN "moderatedAt", DROP COLUMN "updatedAt";
ALTER TABLE "Offer" DROP COLUMN "negotiationId", DROP COLUMN "itemId", DROP COLUMN "buyerId", DROP COLUMN "sellerId", DROP COLUMN "createdBy", DROP COLUMN "createdByRole";

DROP INDEX "SellerApplication_userId_idx";
DROP TABLE "Category";

-- PostgreSQL enum values cannot be removed in place, so rebuild OfferStatus.
DROP INDEX "Offer_one_pending_per_conversation";
CREATE TYPE "OfferStatus_new" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');
ALTER TABLE "Offer" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Offer" ALTER COLUMN "status" TYPE "OfferStatus_new" USING ("status"::text::"OfferStatus_new");
ALTER TABLE "Offer" ALTER COLUMN "status" SET DEFAULT 'PENDING';
DROP TYPE "OfferStatus";
ALTER TYPE "OfferStatus_new" RENAME TO "OfferStatus";

DROP TYPE "UserStatus";
DROP TYPE "CategoryType";
DROP TYPE "TransactionStatus";
DROP TYPE "ReportTargetType";
DROP TYPE "ReportStatus";
DROP TYPE "SupportStatus";

-- Recreate the partial unique index after the enum rebuild. It remains the
-- database guarantee that a conversation has at most one pending offer.
CREATE UNIQUE INDEX IF NOT EXISTS "Offer_one_pending_per_conversation"
  ON "Offer"("conversationId") WHERE "status" = 'PENDING';

COMMIT;
