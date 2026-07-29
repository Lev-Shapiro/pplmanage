-- AlterTable
ALTER TABLE "Employee" ADD COLUMN     "externalId" TEXT;

-- AlterTable
ALTER TABLE "Department" ADD COLUMN     "externalId" TEXT;

-- AlterTable
ALTER TABLE "Team" ADD COLUMN     "externalId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Employee_externalId_key" ON "Employee"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "Department_externalId_key" ON "Department"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "Team_externalId_key" ON "Team"("externalId");
