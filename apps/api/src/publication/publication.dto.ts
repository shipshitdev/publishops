import {
  IsArray,
  IsEmail,
  IsFQDN,
  IsISO8601,
  IsOptional,
  IsString,
  IsUrl,
  Length,
  Matches,
} from 'class-validator';

export class CreateIssueDto {
  @IsString()
  @Length(4, 140)
  title!: string;

  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  slug!: string;

  @IsOptional()
  @IsString()
  @Length(0, 220)
  subtitle?: string;

  @IsString()
  @Length(4, 180)
  subject!: string;

  @IsOptional()
  @IsString()
  previewText?: string;

  @IsArray()
  blocks!: unknown[];

  @IsString()
  createdBy!: string;
}

export class CreateRevisionDto {
  @IsString()
  @Length(4, 180)
  subject!: string;

  @IsOptional()
  @IsString()
  previewText?: string;

  @IsArray()
  blocks!: unknown[];

  @IsOptional()
  @IsString()
  notes?: string;

  @IsString()
  createdBy!: string;
}

export class AddSourceDto {
  @IsString()
  @Length(2, 220)
  title!: string;

  @IsUrl({ require_tld: false })
  url!: string;

  @IsOptional()
  @IsString()
  publisher?: string;
}

export class ActorDto {
  @IsString()
  @Length(2, 120)
  actor!: string;
}

export class ScheduleDto extends ActorDto {
  @IsISO8601()
  scheduledAt!: string;
}

export class SubscribeDto {
  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  @Length(1, 120)
  name?: string;

  @IsString()
  @Length(2, 120)
  consentSource!: string;
}

export class CheckoutDto {
  @IsEmail()
  email!: string;
}

export class PortalDto {
  @IsString()
  stripeCustomerId!: string;
}

export class AddDomainDto {
  @IsFQDN({ require_tld: true, allow_trailing_dot: false })
  hostname!: string;
}

export class CreateGiftInvitationDto {
  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  @Length(1, 120)
  name?: string;

  @IsOptional()
  @IsString()
  @Length(1, 500)
  message?: string;
}

export class McpRequestDto {
  @IsString()
  jsonrpc!: '2.0';

  @IsOptional()
  id?: string | number | null;

  @IsString()
  method!: string;

  @IsOptional()
  params?: {
    name?: string;
    arguments?: Record<string, unknown>;
  };
}
