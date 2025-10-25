import prisma from '../../lib/prisma.js';
import { createSlug, generateUniqueSlug } from '../../shared/utils/slug.js';
import cacheManager, { CacheKeys } from '../../shared/utils/cache.js';

interface CreatePostData {
  title: string;
  content: string;
  excerpt?: string;
  published?: boolean;
  tags?: string[];
  authorId: string;
}

interface UpdatePostData {
  title?: string;
  content?: string;
  excerpt?: string;
  published?: boolean;
  tags?: string[];
}

interface GetPostsFilter {
  page: number;
  limit: number;
  search?: string;
  tag?: string;
  authorId?: string;
  includeUnpublished?: boolean;
}

export class PostsService {
  async getPosts(filter: GetPostsFilter) {
    const { page, limit, search, tag, authorId, includeUnpublished = false } = filter;
    const skip = (page - 1) * limit;

    // Generate cache key
    const cacheKey = cacheManager.generateKey(
      CacheKeys.POSTS,
      page,
      limit,
      search || 'all',
      tag || 'all',
      authorId || 'all',
      includeUnpublished ? 'unpub' : 'pub'
    );

    // Try to get from cache
    const cached = await cacheManager.get<any>(cacheKey);
    if (cached) {
      return cached;
    }

    const where: any = {
      AND: [
        !includeUnpublished ? { published: true } : {},
        search
          ? {
              OR: [
                { title: { contains: search, mode: 'insensitive' } },
                { content: { contains: search, mode: 'insensitive' } },
                { excerpt: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {},
        tag
          ? {
              tags: {
                some: {
                  tag: {
                    slug: tag,
                  },
                },
              },
            }
          : {},
        authorId ? { authorId } : {},
      ],
    };

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
          tags: {
            include: {
              tag: true,
            },
          },
          _count: {
            select: {
              comments: true,
            },
          },
        },
      }),
      prisma.post.count({ where }),
    ]);

    const postsWithTags = posts.map((post) => ({
      ...post,
      tags: post.tags.map((pt) => pt.tag),
      commentsCount: post._count.comments,
      _count: undefined,
    }));

    const result = {
      posts: postsWithTags,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };

    // Cache the result (5 minutes TTL)
    await cacheManager.set(cacheKey, result, 300);

    return result;
  }

  async getPostBySlug(slug: string, userId?: string, isAdmin?: boolean) {
    // Generate cache key
    const cacheKey = cacheManager.generateKey(CacheKeys.POST, slug);

    // Try to get from cache
    const cached = await cacheManager.get<any>(cacheKey);
    if (cached) {
      return cached;
    }

    const post = await prisma.post.findUnique({
      where: { slug },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
            avatar: true,
            bio: true,
          },
        },
        tags: {
          include: {
            tag: true,
          },
        },
        comments: {
          where: { parentId: null },
          orderBy: { createdAt: 'desc' },
          include: {
            author: {
              select: {
                id: true,
                username: true,
                firstName: true,
                lastName: true,
                avatar: true,
              },
            },
            replies: {
              orderBy: { createdAt: 'asc' },
              include: {
                author: {
                  select: {
                    id: true,
                    username: true,
                    firstName: true,
                    lastName: true,
                    avatar: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!post) {
      throw new Error('Post not found');
    }

    if (!post.published && (!userId || (userId !== post.authorId && !isAdmin))) {
      throw new Error('Post not found');
    }

    const result = {
      ...post,
      tags: post.tags.map((pt) => pt.tag),
    };

    // Cache the result (10 minutes TTL)
    await cacheManager.set(cacheKey, result, 600);

    return result;
  }

  async createPost(data: CreatePostData) {
    const { title, content, excerpt, published, tags, authorId } = data;
    const slug = await generateUniqueSlug(createSlug(title));

    const post = await prisma.post.create({
      data: {
        title,
        slug,
        content,
        excerpt,
        published: published || false,
        publishedAt: published ? new Date() : null,
        authorId,
      },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });

    if (tags && tags.length > 0) {
      for (const tagName of tags) {
        const tagSlug = createSlug(tagName);

        let tag = await prisma.tag.findUnique({
          where: { slug: tagSlug },
        });

        if (!tag) {
          tag = await prisma.tag.create({
            data: {
              name: tagName,
              slug: tagSlug,
            },
          });
        }

        await prisma.postTag.create({
          data: {
            postId: post.id,
            tagId: tag.id,
          },
        });
      }
    }

    const postWithTags = await prisma.post.findUnique({
      where: { id: post.id },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    // Invalidate cache
    await cacheManager.deleteByPattern(`${CacheKeys.POSTS}:*`);
    await cacheManager.delete(cacheManager.generateKey(CacheKeys.POST, slug));

    return {
      ...postWithTags,
      tags: postWithTags!.tags.map((pt) => pt.tag),
    };
  }

  async updatePost(postId: string, data: UpdatePostData, userId: string, isAdmin: boolean) {
    const { title, content, excerpt, published, tags } = data;

    const existingPost = await prisma.post.findUnique({
      where: { id: postId },
      include: { tags: true },
    });

    if (!existingPost) {
      throw new Error('Post not found');
    }

    if (existingPost.authorId !== userId && !isAdmin) {
      throw new Error('Not authorized to edit this post');
    }

    let slug = existingPost.slug;
    if (title && title !== existingPost.title) {
      slug = await generateUniqueSlug(createSlug(title));
    }

    const updateData: any = {};
    if (title) updateData.title = title;
    if (slug !== existingPost.slug) updateData.slug = slug;
    if (content) updateData.content = content;
    if (excerpt !== undefined) updateData.excerpt = excerpt;
    if (published !== undefined) {
      updateData.published = published;
      updateData.publishedAt = published && !existingPost.published ? new Date() : existingPost.publishedAt;
    }

    const updatedPost = await prisma.post.update({
      where: { id: postId },
      data: updateData,
      include: {
        author: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
      },
    });

    if (tags !== undefined) {
      await prisma.postTag.deleteMany({
        where: { postId },
      });

      for (const tagName of tags) {
        const tagSlug = createSlug(tagName);

        let tag = await prisma.tag.findUnique({
          where: { slug: tagSlug },
        });

        if (!tag) {
          tag = await prisma.tag.create({
            data: {
              name: tagName,
              slug: tagSlug,
            },
          });
        }

        await prisma.postTag.create({
          data: {
            postId,
            tagId: tag.id,
          },
        });
      }
    }

    const postWithTags = await prisma.post.findUnique({
      where: { id: postId },
      include: {
        author: {
          select: {
            id: true,
            username: true,
            firstName: true,
            lastName: true,
            avatar: true,
          },
        },
        tags: {
          include: {
            tag: true,
          },
        },
      },
    });

    // Invalidate cache
    await cacheManager.deleteByPattern(`${CacheKeys.POSTS}:*`);
    await cacheManager.delete(cacheManager.generateKey(CacheKeys.POST, postWithTags!.slug));

    return {
      ...postWithTags,
      tags: postWithTags!.tags.map((pt) => pt.tag),
    };
  }

  async deletePost(postId: string, userId: string, isAdmin: boolean) {
    const post = await prisma.post.findUnique({
      where: { id: postId },
    });

    if (!post) {
      throw new Error('Post not found');
    }

    if (post.authorId !== userId && !isAdmin) {
      throw new Error('Not authorized to delete this post');
    }

    await prisma.post.delete({
      where: { id: postId },
    });

    // Invalidate cache
    await cacheManager.deleteByPattern(`${CacheKeys.POSTS}:*`);
    await cacheManager.delete(cacheManager.generateKey(CacheKeys.POST, post.slug));

    return { message: 'Post deleted successfully' };
  }

  async getPostsByAuthor(username: string, page: number, limit: number, includeUnpublished: boolean) {
    const skip = (page - 1) * limit;

    const author = await prisma.user.findUnique({
      where: { username },
      select: {
        id: true,
        username: true,
        firstName: true,
        lastName: true,
        avatar: true,
        bio: true,
      },
    });

    if (!author) {
      throw new Error('Author not found');
    }

    const where: any = {
      authorId: author.id,
      ...(!includeUnpublished ? { published: true } : {}),
    };

    const [posts, total] = await Promise.all([
      prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              firstName: true,
              lastName: true,
              avatar: true,
            },
          },
          tags: {
            include: {
              tag: true,
            },
          },
          _count: {
            select: {
              comments: true,
            },
          },
        },
      }),
      prisma.post.count({ where }),
    ]);

    const postsWithTags = posts.map((post) => ({
      ...post,
      tags: post.tags.map((pt) => pt.tag),
      commentsCount: post._count.comments,
      _count: undefined,
    }));

    return {
      author,
      posts: postsWithTags,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }
}
