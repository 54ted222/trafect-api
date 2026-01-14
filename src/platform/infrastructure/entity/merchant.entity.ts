import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  VersionColumn,
} from 'typeorm';

import { MerchantInfo, MerchantStatus } from '../../domain/merchant.model';

@Entity({ name: 'merchants' })
@Index('idx_Merchant_status', ['status'])
@Index('idx_Merchant_ownerId', ['ownerId'])
export class MerchantEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'owner_id', type: 'uuid' })
  ownerId: string;

  @Column({ type: 'varchar' })
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'jsonb' })
  info: MerchantInfo;

  @Column({ type: 'varchar', default: MerchantStatus.Active })
  status: MerchantStatus;

  @VersionColumn({ name: 'version', type: 'int' })
  version: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
