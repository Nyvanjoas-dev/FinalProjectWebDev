-- CreateIndex
CREATE UNIQUE INDEX "Offer_one_pending_per_conversation" ON "Offer"("conversationId") WHERE "status" = 'PENDING';

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_one_agreed_per_item" ON "Transaction"("itemId") WHERE "status" = 'AGREED';

-- CreateIndex
CREATE UNIQUE INDEX "Transaction_one_per_conversation" ON "Transaction"("conversationId") WHERE "conversationId" IS NOT NULL;
