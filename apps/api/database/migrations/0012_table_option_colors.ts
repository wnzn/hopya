import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    const objectCheck = this.db.dialect.name === 'postgres'
      ? `jsonb_typeof("optionColors"::jsonb) = 'object'`
      : `json_valid("optionColors") AND json_type("optionColors") = 'object'`
    // A native addition preserves existing columns, records and foreign keys.
    this.defer(async (db) => {
      await db.rawQuery(`ALTER TABLE "table_columns" ADD COLUMN "optionColors" TEXT NOT NULL DEFAULT '{}' CHECK (${objectCheck})`)
    })
  }

  async down() {
    this.defer(async (db) => { await db.rawQuery('ALTER TABLE "table_columns" DROP COLUMN "optionColors"') })
  }
}
