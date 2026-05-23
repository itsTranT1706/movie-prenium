import { Injectable } from '@nestjs/common';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { User, UserRole, UserTier, UserRepositoryPort } from '../../domain';

/**
 * Prisma User Repository Adapter
 * Infrastructure implements HOW domain operations work using Prisma
 */
@Injectable()
export class PrismaUserRepository implements UserRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<User | null> {
    const user = await this.prisma.user.findUnique({
      where: { id },
    });

    if (!user) return null;

    return this.toDomain(user);
  }

  async findByEmail(email: string): Promise<User | null> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) return null;

    return this.toDomain(user);
  }

  async findAll(): Promise<User[]> {
    const users = await this.prisma.user.findMany();
    return users.map(this.toDomain);
  }

  async save(entity: User): Promise<User> {
    const data = {
      email: entity.email,
      password: entity.password,
      name: entity.name,
      avatar: entity.avatar,
      backdrop: entity.backdrop,
      bio: entity.bio,
      gender: entity.gender,
      role: entity.role,
      tier: entity.tier,
    };

    const user = await this.prisma.user.upsert({
      where: { id: entity.id },
      update: data,
      create: { id: entity.id, ...data },
    });

    return this.toDomain(user);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.user.delete({
      where: { id },
    });
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.user.count({
      where: { id },
    });
    return count > 0;
  }

  async update(user: User): Promise<User> {
    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        name: user.name,
        avatar: user.avatar,
        backdrop: user.backdrop,
        bio: user.bio,
        gender: user.gender,
        password: user.password,
        updatedAt: new Date(),
      },
    });

    return this.toDomain(updated);
  }

  private toDomain(raw: any): User {
    return User.create(raw.id, {
      email: raw.email,
      password: raw.password,
      name: raw.name,
      avatar: raw.avatar,
      backdrop: raw.backdrop,
      bio: raw.bio,
      gender: raw.gender,
      role: raw.role as UserRole,
      tier: raw.tier as UserTier,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    });
  }
}
