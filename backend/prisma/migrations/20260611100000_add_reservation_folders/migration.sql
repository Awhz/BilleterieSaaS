CREATE TABLE "Contact" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "lastName" TEXT NOT NULL,
  "firstName" TEXT NOT NULL,
  "email" TEXT,
  "phone" TEXT,
  "company" TEXT,
  "notes" TEXT,
  "tenantId" TEXT NOT NULL DEFAULT 'default-tenant',
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL
);

CREATE TABLE "ReservationFolder" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "number" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'BROUILLON',
  "notes" TEXT,
  "tenantId" TEXT NOT NULL DEFAULT 'default-tenant',
  "createdById" TEXT NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "ReservationFolder_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "ReservationFolderContact" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "folderId" TEXT NOT NULL,
  "contactId" TEXT NOT NULL,
  "isPrimary" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ReservationFolderContact_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "ReservationFolder" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ReservationFolderContact_contactId_fkey" FOREIGN KEY ("contactId") REFERENCES "Contact" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "ReservationFolderItem" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "folderId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "sessionId" TEXT,
  "quantity" INTEGER NOT NULL,
  "unitPrice" REAL NOT NULL,
  "totalTtc" REAL NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" DATETIME NOT NULL,
  CONSTRAINT "ReservationFolderItem_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "ReservationFolder" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ReservationFolderItem_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "ReservationFolderItem_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "Session" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE TABLE "ReservationPayment" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "folderId" TEXT NOT NULL,
  "paymentModeId" TEXT NOT NULL,
  "amount" REAL NOT NULL,
  "paidAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reference" TEXT,
  "note" TEXT,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ReservationPayment_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "ReservationFolder" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ReservationPayment_paymentModeId_fkey" FOREIGN KEY ("paymentModeId") REFERENCES "PaymentMode" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "ReservationFolder_number_key" ON "ReservationFolder"("number");
CREATE UNIQUE INDEX "ReservationFolderContact_folderId_contactId_key" ON "ReservationFolderContact"("folderId", "contactId");
CREATE INDEX "Contact_tenantId_lastName_firstName_idx" ON "Contact"("tenantId", "lastName", "firstName");
CREATE INDEX "Contact_tenantId_email_idx" ON "Contact"("tenantId", "email");
CREATE INDEX "Contact_tenantId_phone_idx" ON "Contact"("tenantId", "phone");
CREATE INDEX "ReservationFolder_tenantId_status_idx" ON "ReservationFolder"("tenantId", "status");
CREATE INDEX "ReservationFolder_tenantId_number_idx" ON "ReservationFolder"("tenantId", "number");
CREATE INDEX "ReservationPayment_folderId_paidAt_idx" ON "ReservationPayment"("folderId", "paidAt");
