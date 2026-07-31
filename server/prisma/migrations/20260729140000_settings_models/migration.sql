-- CreateEnum
CREATE TYPE "PeopleFieldTab" AS ENUM ('PERSONAL', 'WORK', 'COMPENSATION');

-- CreateEnum
CREATE TYPE "PeopleFieldType" AS ENUM ('SYSTEM', 'SINGLE_LINE_TEXT', 'MULTI_LINE_TEXT', 'SINGLE_SELECT', 'MULTI_SELECT', 'DATE', 'NUMBER');

-- CreateEnum
CREATE TYPE "RoleType" AS ENUM ('SYSTEM', 'CUSTOM');

-- CreateEnum
CREATE TYPE "PermissionAccess" AS ENUM ('NONE', 'VIEW', 'EDIT');

-- CreateTable
CREATE TABLE "PeopleFieldGroup" (
    "id" TEXT NOT NULL,
    "tab" "PeopleFieldTab" NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "supportsHistory" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "PeopleFieldGroup_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PeopleField" (
    "id" TEXT NOT NULL,
    "groupId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "PeopleFieldType" NOT NULL,
    "description" TEXT,
    "options" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "isEnabled" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL,

    CONSTRAINT "PeopleField_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProfileSummaryField" (
    "id" TEXT NOT NULL,
    "fieldId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,

    CONSTRAINT "ProfileSummaryField_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Role" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "type" "RoleType" NOT NULL,
    "order" INTEGER NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmployeeRole" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,

    CONSTRAINT "EmployeeRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RolePermission" (
    "id" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "enabled" BOOLEAN,
    "access" "PermissionAccess",
    "values" TEXT[] DEFAULT ARRAY[]::TEXT[],

    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RoleFieldPermission" (
    "id" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "fieldId" TEXT NOT NULL,
    "access" "PermissionAccess" NOT NULL,

    CONSTRAINT "RoleFieldPermission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PeopleFieldGroup_tab_slug_key" ON "PeopleFieldGroup"("tab", "slug");

-- CreateIndex
CREATE INDEX "PeopleField_groupId_idx" ON "PeopleField"("groupId");

-- CreateIndex
CREATE UNIQUE INDEX "ProfileSummaryField_fieldId_key" ON "ProfileSummaryField"("fieldId");

-- CreateIndex
CREATE INDEX "EmployeeRole_roleId_idx" ON "EmployeeRole"("roleId");

-- CreateIndex
CREATE UNIQUE INDEX "EmployeeRole_employeeId_roleId_key" ON "EmployeeRole"("employeeId", "roleId");

-- CreateIndex
CREATE UNIQUE INDEX "RolePermission_roleId_key_key" ON "RolePermission"("roleId", "key");

-- CreateIndex
CREATE INDEX "RoleFieldPermission_roleId_idx" ON "RoleFieldPermission"("roleId");

-- CreateIndex
CREATE UNIQUE INDEX "RoleFieldPermission_roleId_fieldId_key" ON "RoleFieldPermission"("roleId", "fieldId");

-- AddForeignKey
ALTER TABLE "PeopleField" ADD CONSTRAINT "PeopleField_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "PeopleFieldGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProfileSummaryField" ADD CONSTRAINT "ProfileSummaryField_fieldId_fkey" FOREIGN KEY ("fieldId") REFERENCES "PeopleField"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmployeeRole" ADD CONSTRAINT "EmployeeRole_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmployeeRole" ADD CONSTRAINT "EmployeeRole_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RolePermission" ADD CONSTRAINT "RolePermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoleFieldPermission" ADD CONSTRAINT "RoleFieldPermission_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RoleFieldPermission" ADD CONSTRAINT "RoleFieldPermission_fieldId_fkey" FOREIGN KEY ("fieldId") REFERENCES "PeopleField"("id") ON DELETE CASCADE ON UPDATE CASCADE;

