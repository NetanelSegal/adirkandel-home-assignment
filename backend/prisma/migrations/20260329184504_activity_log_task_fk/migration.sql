-- Clear orphan taskIds that reference already-deleted tasks (audit rows survive)
UPDATE "ActivityLog"
SET "taskId" = NULL
WHERE "taskId" IS NOT NULL
  AND "taskId" NOT IN (SELECT id FROM "Task");

-- AddForeignKey
ALTER TABLE "ActivityLog" ADD CONSTRAINT "ActivityLog_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "Task"("id") ON DELETE SET NULL ON UPDATE CASCADE;
