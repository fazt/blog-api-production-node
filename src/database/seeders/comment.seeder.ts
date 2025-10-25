import { faker } from '@faker-js/faker';
import prisma from '../../lib/prisma.js';
import { BaseSeeder } from './base.seeder.js';

export class CommentSeeder extends BaseSeeder {
  async run(): Promise<void> {
    this.log('Seeding comments...');

    const users = await prisma.user.findMany();
    const posts = await prisma.post.findMany({ where: { published: true } });

    if (users.length === 0 || posts.length === 0) {
      this.log('No users or posts found. Please run UserSeeder and PostSeeder first.');
      return;
    }

    let totalComments = 0;
    let totalReplies = 0;

    // Add comments to each post
    for (const post of posts) {
      const commentCount = faker.number.int({ min: 0, max: 8 });

      for (let i = 0; i < commentCount; i++) {
        const author = faker.helpers.arrayElement(users);

        const comment = await prisma.comment.create({
          data: {
            content: faker.lorem.paragraph({ min: 1, max: 3 }),
            authorId: author.id,
            postId: post.id,
          },
        });

        totalComments++;

        // Add 0-3 replies to some comments
        if (faker.datatype.boolean(0.4)) {
          const replyCount = faker.number.int({ min: 1, max: 3 });

          for (let j = 0; j < replyCount; j++) {
            const replyAuthor = faker.helpers.arrayElement(users);

            await prisma.comment.create({
              data: {
                content: faker.lorem.paragraph({ min: 1, max: 2 }),
                authorId: replyAuthor.id,
                postId: post.id,
                parentId: comment.id,
              },
            });

            totalReplies++;
          }
        }
      }
    }

    this.log(`Created ${totalComments} comments and ${totalReplies} replies`);
  }

  async clear(): Promise<void> {
    this.log('Clearing comments...');
    await prisma.comment.deleteMany({});
    this.log('Comments cleared');
  }
}
