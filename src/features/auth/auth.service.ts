import bcrypt from 'bcryptjs';
import prisma from '../../lib/prisma.js';
import { generateToken } from '../../shared/utils/jwt.js';
import { loggers } from '../../lib/logger.js';

interface RegisterData {
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  password: string;
}

interface LoginData {
  email: string;
  password: string;
}

export class AuthService {
  async register(data: RegisterData) {
    const { email, username, firstName, lastName, password } = data;

    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }, { username }],
      },
    });

    if (existingUser) {
      const error = existingUser.email === email ? 'Email already exists' : 'Username already exists';
      loggers.auth.failed(email, error);
      throw new Error(error);
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.user.create({
      data: {
        email,
        username,
        firstName,
        lastName,
        password: hashedPassword,
      },
      select: {
        id: true,
        email: true,
        username: true,
        firstName: true,
        lastName: true,
        role: true,
        avatar: true,
        bio: true,
        createdAt: true,
      },
    });

    loggers.auth.register(user.id, user.email);

    const token = generateToken(user.id);

    return { user, token };
  }

  async login(data: LoginData) {
    const { email, password } = data;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      loggers.auth.failed(email, 'User not found');
      throw new Error('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      loggers.auth.failed(email, 'Invalid password');
      throw new Error('Invalid credentials');
    }

    loggers.auth.login(user.id, user.email);

    const token = generateToken(user.id);

    const { password: _, ...userWithoutPassword } = user;

    return { user: userWithoutPassword, token };
  }

  async refreshToken(userId: string) {
    const token = generateToken(userId);
    return { token };
  }
}
