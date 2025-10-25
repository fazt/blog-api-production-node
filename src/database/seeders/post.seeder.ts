import { faker } from '@faker-js/faker';
import prisma from '../../lib/prisma.js';
import { createSlug, generateUniqueSlug } from '../../shared/utils/slug.js';
import { BaseSeeder } from './base.seeder.js';

export class PostSeeder extends BaseSeeder {
  async run(): Promise<void> {
    this.log('Seeding posts...');

    const users = await prisma.user.findMany();
    const tags = await prisma.tag.findMany();

    if (users.length === 0) {
      this.log('No users found. Please run UserSeeder first.');
      return;
    }

    if (tags.length === 0) {
      this.log('No tags found. Please run TagSeeder first.');
      return;
    }

    // Create 30 posts
    for (let i = 0; i < 30; i++) {
      const author = faker.helpers.arrayElement(users);
      const title = faker.lorem.sentence({ min: 5, max: 10 }).replace(/\.$/, '');
      const slug = await generateUniqueSlug(createSlug(title));
      const published = faker.datatype.boolean(0.8); // 80% published

      const post = await prisma.post.create({
        data: {
          title,
          slug,
          content: this.generateMarkdownContent(),
          excerpt: faker.lorem.paragraph(),
          published,
          publishedAt: published ? faker.date.past({ years: 1 }) : null,
          authorId: author.id,
        },
      });

      // Add 2-5 random tags to the post
      const postTagCount = faker.number.int({ min: 2, max: 5 });
      const selectedTags = faker.helpers.arrayElements(tags, postTagCount);

      for (const tag of selectedTags) {
        await prisma.postTag.create({
          data: {
            postId: post.id,
            tagId: tag.id,
          },
        });
      }
    }

    this.log('Created 30 posts with tags');
  }

  async clear(): Promise<void> {
    this.log('Clearing posts...');
    await prisma.postTag.deleteMany({});
    await prisma.post.deleteMany({});
    this.log('Posts cleared');
  }

  private generateMarkdownContent(): string {
    const sections = faker.number.int({ min: 3, max: 6 });
    let content = '';

    for (let i = 0; i < sections; i++) {
      // Add section heading
      content += `## ${faker.lorem.sentence({ min: 3, max: 6 }).replace(/\.$/, '')}\n\n`;

      // Add paragraphs
      const paragraphs = faker.number.int({ min: 2, max: 4 });
      for (let j = 0; j < paragraphs; j++) {
        content += `${faker.lorem.paragraph({ min: 4, max: 8 })}\n\n`;
      }

      // Randomly add code blocks
      if (faker.datatype.boolean(0.5)) {
        content += '```javascript\n';
        content += `// ${faker.lorem.sentence()}\n`;
        content += `const ${faker.word.verb()} = (${faker.word.noun()}) => {\n`;
        content += `  return ${faker.word.noun()}.${faker.word.verb()}();\n`;
        content += '};\n';
        content += '```\n\n';
      }

      // Randomly add lists
      if (faker.datatype.boolean(0.3)) {
        const listItems = faker.number.int({ min: 3, max: 6 });
        for (let k = 0; k < listItems; k++) {
          content += `- ${faker.lorem.sentence()}\n`;
        }
        content += '\n';
      }
    }

    return content;
  }
}
