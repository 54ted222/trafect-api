import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
  VersionColumn,
} from 'typeorm';

import { MerchantInfo, MerchantStatus } from '../../domain/merchant.model';

@Entity({ name: 'Merchants' })
@Index('idx_Merchant_status', ['status'])
@Index('idx_Merchant_ownerId', ['ownerId'])
export class MerchantEntity {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ name: 'ownerId', type: 'bigint' })
  ownerId: number;

  @Column({ type: 'text' })
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ type: 'jsonb' })
  info: MerchantInfo;

  @Column({ type: 'varchar', default: MerchantStatus.Active })
  status: MerchantStatus;

  @VersionColumn({ name: 'version', type: 'bigint' })
  version: number;

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deletedAt' })
  deletedAt?: Date;
}
