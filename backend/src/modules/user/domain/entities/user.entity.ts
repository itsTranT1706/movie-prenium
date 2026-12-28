import { BaseEntity, hasPremiumAccess, SessionUser } from '@/shared/domain';

export interface UserProps {
  email: string;
  password: string;
  name?: string;
  avatar?: string;
  backdrop?: string;
  bio?: string;
  gender?: string;
  role: SessionUser['role'];
  tier: SessionUser['tier'];
  createdAt: Date;
  updatedAt: Date;
}

export class User extends BaseEntity<string> {
  private props: UserProps;

  private constructor(id: string, props: UserProps) {
    super(id);
    this.props = props;
  }

  get email(): string {
    return this.props.email;
  }

  get password(): string {
    return this.props.password;
  }

  get name(): string | undefined {
    return this.props.name;
  }

  get avatar(): string | undefined {
    return this.props.avatar;
  }

  get backdrop(): string | undefined {
    return this.props.backdrop;
  }

  get bio(): string | undefined {
    return this.props.bio;
  }

  get gender(): string | undefined {
    return this.props.gender;
  }

  get role(): SessionUser['role'] {
    return this.props.role;
  }

  get tier(): SessionUser['tier'] {
    return this.props.tier;
  }

  /** May see the catalog (see hasPremiumAccess). */
  get isActivated(): boolean {
    return hasPremiumAccess(this);
  }

  get createdAt(): Date {
    return this.props.createdAt;
  }

  public static create(id: string, props: UserProps): User {
    return new User(id, props);
  }

  public updateName(name: string): void {
    this.props.name = name;
  }

  public updateAvatar(avatar: string): void {
    this.props.avatar = avatar;
  }

  public updateBackdrop(backdrop: string): void {
    this.props.backdrop = backdrop;
  }

  public updateBio(bio: string): void {
    this.props.bio = bio;
  }

  public updateGender(gender: string): void {
    this.props.gender = gender;
  }

  public updatePassword(hashedPassword: string): void {
    this.props.password = hashedPassword;
    this.props.updatedAt = new Date();
  }
}
