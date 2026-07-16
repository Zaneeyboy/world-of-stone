import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { verifyAdminRequest } from '@/lib/serverAdminAuth';

export const runtime = 'nodejs';

type RevalidatePayload = {
  entity?: 'products' | 'projects' | 'blog' | 'all';
  productPath?: string;
  projectId?: string;
  blogSlug?: string;
};

export async function POST(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = ((await request.json().catch(() => ({}))) as RevalidatePayload) || {};
  const entity = body.entity ?? 'all';

  const revalidatedPaths = new Set<string>();
  const revalidatedTags = new Set<string>();

  const touchProducts = () => {
    revalidatePath('/catalog', 'page');
    revalidatedPaths.add('/catalog');

    if (body.productPath) {
      revalidatePath(body.productPath, 'page');
      revalidatedPaths.add(body.productPath);
    }

    revalidateTag('products', 'max');
    revalidatedTags.add('products');
  };

  const touchProjects = () => {
    revalidatePath('/projects', 'page');
    revalidatedPaths.add('/projects');

    if (body.projectId) {
      const path = `/projects/${body.projectId}`;
      revalidatePath(path, 'page');
      revalidatedPaths.add(path);
    }

    revalidateTag('projects', 'max');
    revalidatedTags.add('projects');
  };

  const touchBlog = () => {
    revalidatePath('/blog', 'page');
    revalidatedPaths.add('/blog');

    if (body.blogSlug) {
      const path = `/blog/${body.blogSlug}`;
      revalidatePath(path, 'page');
      revalidatedPaths.add(path);
    }

    revalidateTag('blog', 'max');
    revalidatedTags.add('blog');
  };

  if (entity === 'products') {
    touchProducts();
  } else if (entity === 'projects') {
    touchProjects();
  } else if (entity === 'blog') {
    touchBlog();
  } else {
    touchProducts();
    touchProjects();
    touchBlog();
  }

  return NextResponse.json({
    ok: true,
    revalidatedPaths: Array.from(revalidatedPaths),
    revalidatedTags: Array.from(revalidatedTags),
  });
}
