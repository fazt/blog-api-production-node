import prisma from '../../lib/prisma.js';
import { createSlug } from '../../shared/utils/slug.js';
import { BaseSeeder } from './base.seeder.js';

export class TagSeeder extends BaseSeeder {
  private tags = [
    'JavaScript',
    'TypeScript',
    'Node.js',
    'React',
    'Vue.js',
    'Angular',
    'Next.js',
    'Express',
    'NestJS',
    'PostgreSQL',
    'MongoDB',
    'Docker',
    'Kubernetes',
    'AWS',
    'DevOps',
    'Testing',
    'API Design',
    'GraphQL',
    'REST API',
    'Microservices',
  ];

  async run(): Promise<void> {
    this.log('Seeding tags...');

    for (const tagName of this.tags) {
      const slug = createSlug(tagName);

      await prisma.tag.upsert({
        where: { slug },
        update: {},
        create: {
          name: tagName,
          slug,
        },
      });
    }

    this.log(`Created ${this.tags.length} tags`);
  }

  async clear(): Promise<void> {
    this.log('Clearing tags...');
    await prisma.tag.deleteMany({});
    this.log('Tags cleared');
  }
}
