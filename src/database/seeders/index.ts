import prisma from '../../lib/prisma.js';
import { UserSeeder } from './user.seeder.js';
import { TagSeeder } from './tag.seeder.js';
import { PostSeeder } from './post.seeder.js';
import { CommentSeeder } from './comment.seeder.js';

async function main() {
  const args = process.argv.slice(2);
  const shouldClear = args.includes('--clear');

  console.log('🌱 Starting database seeding...\n');

  const seeders = [
    new UserSeeder(),
    new TagSeeder(),
    new PostSeeder(),
    new CommentSeeder(),
  ];

  try {
    if (shouldClear) {
      console.log('🧹 Clearing existing data...\n');

      // Clear in reverse order to respect foreign keys
      for (const seeder of [...seeders].reverse()) {
        await seeder.clear();
      }

      console.log('\n✅ Database cleared successfully\n');
    }

    // Seed in order
    for (const seeder of seeders) {
      await seeder.run();
    }

    console.log('\n✅ Database seeded successfully!');
    console.log('\n📊 Summary:');

    const stats = await Promise.all([
      prisma.user.count(),
      prisma.post.count(),
      prisma.comment.count(),
      prisma.tag.count(),
    ]);

    console.log(`   Users: ${stats[0]}`);
    console.log(`   Posts: ${stats[1]}`);
    console.log(`   Comments: ${stats[2]}`);
    console.log(`   Tags: ${stats[3]}`);

    console.log('\n🔑 Test Credentials:');
    console.log('   Admin: admin@blog.com / admin123');
    console.log('   User:  test@blog.com / test123');
    console.log('   Other users: password123\n');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
