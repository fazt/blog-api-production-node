import { faker } from '@faker-js/faker';
import bcrypt from 'bcryptjs';
import prisma from '../../lib/prisma.js';
import { BaseSeeder } from './base.seeder.js';

export class UserSeeder extends BaseSeeder {
  async run(): Promise<void> {
    this.log('Seeding users...');

    // Create admin user
    const adminPassword = await bcrypt.hash('admin123', 12);
    await prisma.user.upsert({
      where: { email: 'admin@blog.com' },
      update: {},
      create: {
        email: 'admin@blog.com',
        username: 'admin',
        firstName: 'Admin',
        lastName: 'User',
        password: adminPassword,
        role: 'ADMIN',
        bio: 'System Administrator',
      },
    });

    this.log('Created admin user (admin@blog.com / admin123)');

    // Create test user
    const testPassword = await bcrypt.hash('test123', 12);
    await prisma.user.upsert({
      where: { email: 'test@blog.com' },
      update: {},
      create: {
        email: 'test@blog.com',
        username: 'testuser',
        firstName: 'Test',
        lastName: 'User',
        password: testPassword,
        role: 'USER',
        bio: 'Test user account',
      },
    });

    this.log('Created test user (test@blog.com / test123)');

    // Create 10 random users
    const password = await bcrypt.hash('password123', 12);

    for (let i = 0; i < 10; i++) {
      const firstName = faker.person.firstName();
      const lastName = faker.person.lastName();
      const username = faker.internet.username({ firstName, lastName }).toLowerCase();
      const email = faker.internet.email({ firstName, lastName }).toLowerCase();

      try {
        await prisma.user.create({
          data: {
            email,
            username,
            firstName,
            lastName,
            password,
            role: 'USER',
            bio: faker.person.bio(),
          },
        });
      } catch (error) {
        // Skip if user already exists
        continue;
      }
    }

    this.log('Created 10 random users (password: password123)');
  }

  async clear(): Promise<void> {
    this.log('Clearing users...');
    await prisma.user.deleteMany({});
    this.log('Users cleared');
  }
}
