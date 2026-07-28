-- CreateEnum
CREATE TYPE "WorkType" AS ENUM ('BENCH', 'CAREER_BREAK', 'FREELANCE', 'FULL_TIME', 'PART_TIME');

-- CreateEnum
CREATE TYPE "JobLevel" AS ENUM ('SENIOR', 'MIDDLE', 'JUNIOR', 'LEAD', 'ENTRY', 'EXECUTIVE', 'TEAM_LEAD');

-- CreateEnum
CREATE TYPE "EmployeeStatus" AS ENUM ('EMPLOYED');

-- AlterTable
ALTER TABLE "Department" ADD COLUMN     "directHeadcount" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "headId" TEXT,
ADD COLUMN     "headName" TEXT;

-- AlterTable
ALTER TABLE "Employee" ADD COLUMN     "email" TEXT,
ADD COLUMN     "jobLevel" "JobLevel",
ADD COLUMN     "managerId" TEXT,
ADD COLUMN     "status" "EmployeeStatus" NOT NULL DEFAULT 'EMPLOYED',
ADD COLUMN     "workType" "WorkType";

-- AlterTable
ALTER TABLE "Team" ADD COLUMN     "leadId" TEXT;

-- CreateTable
CREATE TABLE "TeamMember" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,

    CONSTRAINT "TeamMember_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TeamMember_teamId_employeeId_key" ON "TeamMember"("teamId", "employeeId");

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Department" ADD CONSTRAINT "Department_headId_fkey" FOREIGN KEY ("headId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Team" ADD CONSTRAINT "Team_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
