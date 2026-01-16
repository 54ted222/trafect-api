import { Check, Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { PlatformStreamHeadModel } from '../../domain/platform-stream-head.model';

@Entity({ name: 'platform_stream_head' })
@Check('chk__platform_stream_head__current_version', '"current_version" >= 0')
export class PlatformStreamHeadEntity {
  @PrimaryColumn({
    name: 'stream_type',
    type: 'varchar',
    primaryKeyConstraintName: 'pk__platform_stream_head__stream_type__stream_id',
  })
  streamType: string;

  @PrimaryColumn({
    name: 'stream_id',
    type: 'text',
    primaryKeyConstraintName: 'pk__platform_stream_head__stream_type__stream_id',
  })
  streamId: string;

  @Column({ name: 'current_version', type: 'bigint' })
  currentVersion: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  toModel(): PlatformStreamHeadModel {
    return {
      streamType: this.streamType,
      streamId: this.streamId,
      currentVersion: this.currentVersion,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
