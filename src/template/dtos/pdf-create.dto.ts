import { ApiProperty } from '@nestjs/swagger';

export class GeneratePdfDto {
  @ApiProperty({
    description: 'Lexical JSON data for the document',
    type: Object,
  })
  jsonData!: any;
}
