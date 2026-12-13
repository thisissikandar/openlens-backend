import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsNumber, IsString, Min } from 'class-validator';
export class ChainUploadDto {
  @IsString() symbol!: string;
  @Type(() => Number) @IsNumber() @Min(0.01) spot!: number;
  @Type(() => Number) @IsInt() @Min(1) lotSize!: number;
  @IsDateString() snapshotTime!: string;
}
