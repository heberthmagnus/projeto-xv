-- Um atleta dependente continua sendo um cadastro individual para fins esportivos,
-- mas pode usar o contato administrativo do sócio responsável.
DROP INDEX IF EXISTS "Member_email_key";

ALTER TABLE "Member" ADD COLUMN "responsibleMemberId" TEXT;

CREATE INDEX "Member_responsibleMemberId_idx" ON "Member"("responsibleMemberId");

ALTER TABLE "Member" ADD CONSTRAINT "Member_responsibleMemberId_fkey"
  FOREIGN KEY ("responsibleMemberId") REFERENCES "Member"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
