import { IsArray, IsObject } from 'class-validator';
export class ExplainDto {
  @IsArray() legs!: Record<string, unknown>[];
  @IsObject() results!: Record<string, unknown>;
}
