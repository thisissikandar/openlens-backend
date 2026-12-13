import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsIn, IsInt, IsString, Min, ValidateNested } from 'class-validator';

export class StrategyLegDto {
  @IsIn(['BUY', 'SELL']) side!: 'BUY' | 'SELL';
  @IsIn(['CE', 'PE']) type!: 'CE' | 'PE';
  @IsDateString() expiry!: string;
  @Type(() => Number) @IsInt() @Min(1) strike!: number;
  @Type(() => Number) @IsInt() @Min(1) lots!: number;
}
export class SaveStrategyDto {
  @IsString() name!: string;
  @IsString() underlying!: string;
  @IsDateString() expiry!: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(4) @ValidateNested({ each: true }) @Type(() => StrategyLegDto) legs!: StrategyLegDto[];
}
export class AnalyzeStrategyDto {
  @IsString() chainId!: string;
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(4) @ValidateNested({ each: true }) @Type(() => StrategyLegDto) legs!: StrategyLegDto[];
}
