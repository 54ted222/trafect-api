import { ApiProperty } from '@nestjs/swagger';

import { ResultMetadataDto } from './result-metadata.dto';

export class ResultBaseDto {
  @ApiProperty({ type: ResultMetadataDto })
  metadata: ResultMetadataDto;

  @ApiProperty({ type: Object })
  payload: Record<string, unknown>;
}
