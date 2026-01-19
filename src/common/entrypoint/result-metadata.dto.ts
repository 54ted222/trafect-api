import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ReturnCode } from '../application/return-code';

export class ResultMetadataDto {
  @ApiProperty({ example: '8c68f01b-4b5b-4c37-b2c7-9a94b5c3f1c0' })
  requestId: string;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z' })
  occurredAt: Date;

  @ApiPropertyOptional({ example: '8c68f01b-4b5b-4c37-b2c7-9a94b5c3f1c0' })
  correlationId?: string;

  @ApiPropertyOptional({ example: '8c68f01b-4b5b-4c37-b2c7-9a94b5c3f1c0' })
  causationId?: string;

  @ApiProperty({ enum: ['result'], default: 'result' })
  type: 'result';

  @ApiProperty({ example: 12 })
  executionTimeMs: number;

  @ApiProperty({ enum: ReturnCode, example: ReturnCode.Success })
  code: ReturnCode;

  @ApiPropertyOptional({ example: 'OK' })
  message?: string;

  @ApiPropertyOptional({ example: 'debug message' })
  systemMessage?: string;
}
