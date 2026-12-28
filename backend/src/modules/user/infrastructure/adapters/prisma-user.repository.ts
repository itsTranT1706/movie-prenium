import { Injectable } from '@nestjs/common';
import { User as Row } from '@prisma/client';
import { PrismaService } from '@/shared/infrastructure/prisma';
import { User, UserRepositoryPort, UserSummary } from '../../domain';

const SUMMARY = { id: true, email: true, name: true, role: true, tier: true } as const;

const toEntity = (row: Row): User =>
  User.create(row.id, {
    email: row.email,
    password: row.password,
    name: row.name ?? undefined,
    avatar: row.avatar ?? undefined,
    backdrop: row.backdrop ?? undefined,
    bio: row.bio ?? undefined,
    gender: row.gender ?? undefined,
    role: row.role,
    tier: row.tier,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  });

@Injectable()
export class PrismaUserRepository implements UserRepositoryPort {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row && toEntity(row);
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row && toEntity(row);
  }

  async create(user: User): Promise<void> {
    const { id, email, password, name, avatar, backdrop, bio, gender, role, tier } = user;
    await this.prisma.user.create({
      data: { id, email, password, name, avatar, backdrop, bio, gender, role, tier },
      select: { id: true },
    });
  }

  async update(user: User): Promise<User> {
    const { name, avatar, backdrop, bio, gender, password } = user;
    const data = { name, avatar, backdrop, bio, gender, password };
    return toEntity(await this.prisma.user.update({ where: { id: user.id }, data }));
  }

  async updateTier(id: string, tier: 'FREE' | 'PRO'): Promise<UserSummary | null> {
    const [user] = await this.prisma.user.updateManyAndReturn({ where: { id }, data: { tier }, select: SUMMARY });
    return user ?? null;
  }
}
