import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCourses1796157027853 implements MigrationInterface {
  name = 'CreateCourses1796157027853';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "courses" ("id" uuid NOT NULL, "title" character varying(120) NOT NULL, "description" text NOT NULL, "price_cents" integer NOT NULL, "price_currency" character(3) NOT NULL, "status" character varying(16) NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_3f70a487cc718ad8eda4e6d58c9" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "course_sections" ("id" uuid NOT NULL, "course_id" uuid NOT NULL, "position" integer NOT NULL, "title" character varying(120) NOT NULL, CONSTRAINT "PK_03086ef0602f2721612a5ce610d" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_348f9a7c13a6b413f10d2a1ef1" ON "course_sections"  ("course_id") `);
    await queryRunner.query(
      `CREATE TABLE "course_lessons" ("id" uuid NOT NULL, "section_id" uuid NOT NULL, "position" integer NOT NULL, "title" character varying(120) NOT NULL, "duration_minutes" integer NOT NULL, CONSTRAINT "PK_3b9df6e0f006a24c680208e4e9e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_2c2fcea985694b779aba146e16" ON "course_lessons"  ("section_id") `);
    await queryRunner.query(`ALTER TABLE "course_sections" ADD CONSTRAINT "FK_348f9a7c13a6b413f10d2a1ef1a" FOREIGN KEY ("course_id") REFERENCES "courses"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    await queryRunner.query(
      `ALTER TABLE "course_lessons" ADD CONSTRAINT "FK_2c2fcea985694b779aba146e163" FOREIGN KEY ("section_id") REFERENCES "course_sections"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "course_lessons" DROP CONSTRAINT "FK_2c2fcea985694b779aba146e163"`);
    await queryRunner.query(`ALTER TABLE "course_sections" DROP CONSTRAINT "FK_348f9a7c13a6b413f10d2a1ef1a"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_2c2fcea985694b779aba146e16"`);
    await queryRunner.query(`DROP TABLE "course_lessons"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_348f9a7c13a6b413f10d2a1ef1"`);
    await queryRunner.query(`DROP TABLE "course_sections"`);
    await queryRunner.query(`DROP TABLE "courses"`);
  }
}
