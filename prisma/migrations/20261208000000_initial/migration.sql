CREATE TABLE "Employee" (
 "id" TEXT NOT NULL PRIMARY KEY, "email" TEXT NOT NULL, "name" TEXT NOT NULL,
 "role" TEXT NOT NULL, "manager" TEXT, "department" TEXT NOT NULL, "title" TEXT NOT NULL,
 "password" TEXT NOT NULL, "mustChange" BOOLEAN NOT NULL DEFAULT true,
 "version" INTEGER NOT NULL DEFAULT 0, "details" TEXT NOT NULL
);
CREATE UNIQUE INDEX "Employee_email_key" ON "Employee"("email");
CREATE TABLE "Entry" (
 "id" TEXT NOT NULL PRIMARY KEY, "owner" TEXT NOT NULL, "kind" TEXT NOT NULL,
 "title" TEXT NOT NULL, "start" TEXT NOT NULL, "end" TEXT NOT NULL, "status" TEXT NOT NULL,
 "body" TEXT NOT NULL, "created" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "Entry_owner_kind_idx" ON "Entry"("owner","kind");
CREATE TABLE "Secret" ("id" TEXT NOT NULL PRIMARY KEY, "value" TEXT NOT NULL);
