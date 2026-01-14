import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

import { MerchantPartnerRole } from '../../domain/merchant.model';

@Entity({ name: 'merchant_partners' })
@Index('idx_MerchantPartner_merchantId', ['merchantId'])
@Index('idx_MerchantPartner_userId', ['userId'])
@Index('uk_MerchantPartner_merchantId_userId', ['merchantId', 'userId'], { unique: true })
export class MerchantPartnerEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'merchant_id', type: 'uuid' })
  merchantId: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ type: 'jsonb' })
  roles: MerchantPartnerRole[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
