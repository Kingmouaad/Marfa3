#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/8077ed6b9eecaa955e3d45a86ced8df8e2d9ad70bcbb591e74c3a1c204aa30ae/contract';
import endContract from '../../snapshots/8077ed6b9eecaa955e3d45a86ced8df8e2d9ad70bcbb591e74c3a1c204aa30ae/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/c4f018c8fd7839ac8fef042653409448c8dcb8ac9bb56625547642d789ab7cf1/contract';
import startContract from '../../snapshots/c4f018c8fd7839ac8fef042653409448c8dcb8ac9bb56625547642d789ab7cf1/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'public',
        table: 'shelf_entry',
        constraint: 'shelf_entry_state_check_a1dfe3a5',
      }),
      this.addColumn({
        schema: 'public',
        table: 'book',
        column: col('language', 'text', {
          notNull: true,
          default: lit('English'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'book',
        column: col('year', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'review',
        column: col('spoiler', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'review',
        column: col('stars', 'int4', { codecRef: { codecId: 'pg/int4@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'shelf_entry',
        column: col('finishedAt', 'timestamptz', {
          codecRef: { codecId: 'pg/timestamptz-string@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'shelf_entry',
        constraint: 'shelf_entry_state_check_58722a96',
        expression: "\"state\" IN ('want', 'reading', 'half', 'read')",
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
