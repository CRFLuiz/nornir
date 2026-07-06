import { prisma } from "../../config/prisma";
import { UnauthorizedError, NotFoundError } from "../../middleware/errorHandler";
import jwt from "jsonwebtoken";
import { env } from "../../config/env";

export class UserService {
  async register(email: string, passwordHash: string, name: string) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new Error("Email already registered");
    }

    const user = await prisma.user.create({
      data: { email, passwordHash, name },
      select: { id: true, email: true, name: true },
    });

    // Create default dashboard
    await prisma.dashboard.create({
      data: {
        userId: user.id,
        name: "Geral",
        description: "Dashboard padrao - todos os eventos",
        isDefault: true,
      },
    });

    const token = this.generateToken(user.id);
    return { user, token };
  }

  async login(email: string, _password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new UnauthorizedError("Invalid credentials");
    }

    // TODO: verify password hash
    const token = this.generateToken(user.id);
    return {
      user: { id: user.id, email: user.email, name: user.name },
      token,
    };
  }

  async getById(id: string) {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, name: true, timezone: true },
    });
    if (!user) throw new NotFoundError("User");
    return user;
  }

  private generateToken(userId: string): string {
    return jwt.sign({ sub: userId }, env.JWT_SECRET, {
      expiresIn: "7d",
    });
  }
}

export const userService = new UserService();
