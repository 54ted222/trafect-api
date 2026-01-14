import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

import { MerchantPartnerRole } from '../../domain/merchant.model';

@Entity({ name: 'MerchantPartners' })
@Index('idx_MerchantPartner_merchantId', ['merchantId'])
@Index('idx_MerchantPartner_userId', ['userId'])
@Index('uk_MerchantPartner_merchantId_userId', ['merchantId', 'userId'], { unique: true })
export class MerchantPartnerEntity {
  @PrimaryGeneratedColumn('increment')
  id: number;

  @Column({ name: 'merchantId', type: 'bigint' })
  merchantId: number;

  @Column({ name: 'userId', type: 'bigint' })
  userId: number;

  @Column({ type: 'jsonb' })
  roles: MerchantPartnerRole[];

  @CreateDateColumn({ name: 'createdAt' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updatedAt' })
  updatedAt: Date;
}
