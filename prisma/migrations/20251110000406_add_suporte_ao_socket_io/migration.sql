-- AlterTable
ALTER TABLE "tickets" ALTER COLUMN "id" DROP DEFAULT;
DROP SEQUENCE "tickets_id_seq";

-- CreateTable
CREATE TABLE "chat_messages" (
    "id" UUID NOT NULL,
    "ticketId" INTEGER NOT NULL,
    "senderId" UUID NOT NULL,
    "senderType" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "tickets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
