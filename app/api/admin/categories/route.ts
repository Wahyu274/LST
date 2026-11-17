import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { productCategorySchema } from '@/lib/validations/schemas';
import { validateInput } from '@/lib/validations/validate';
import { withAuth, withPermission } from '@/lib/auth/guard';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

function normalize(body: any) {
  return {
    name: typeof body?.name === 'string' ? body.name.trim() : body?.name,
    slug: slugify(String(body?.slug || body?.name || '')),
    description:
      typeof body?.description === 'string' && body.description.trim() ? body.description.trim() : undefined,
    status: body?.status || 'PUBLISHED',
    sortOrder: Number.isFinite(Number(body?.sortOrder)) ? Number(body.sortOrder) : 0,
  };
}

function isUniqueSlugError(error: any) {
  return error?.code === 'P2002';
}

export const GET = withAuth(async () => {
  try {
    const categories = await prisma.productCategory.findMany({
      where: { deletedAt: null },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { products: { where: { deletedAt: null } } } } },
    });
    return NextResponse.json({ success: true, data: categories });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
});

export const POST = withPermission('content.manage', async (req: NextRequest, session) => {
  try {
    const validation = validateInput(productCategorySchema, normalize(await req.json()));
    if (!validation.success || !validation.data) return validation.response!;
    const data = validation.data;

    // A previously archived category keeps its unique slug. Re-creating it restores that row
    // instead of failing on the unique constraint.
    const existing = await prisma.productCategory.findUnique({ where: { slug: data.slug } });
    if (existing && !existing.deletedAt) {
      return NextResponse.json(
        { success: false, error: `Slug "${data.slug}" sudah dipakai kategori "${existing.name}".` },
        { status: 409 }
      );
    }

    const payload = {
      name: data.name,
      slug: data.slug,
      description: data.description ?? null,
      sortOrder: data.sortOrder,
      status: data.status,
      deletedAt: null,
    };
    const category = existing
      ? await prisma.productCategory.update({ where: { id: existing.id }, data: payload })
      : await prisma.productCategory.create({ data: payload });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: existing ? 'RESTORE' : 'CREATE',
        resource: 'ProductCategory',
        details: `User ${session.email} ${existing ? 'restored' : 'created'} category "${category.name}"`,
      },
    });

    return NextResponse.json({ success: true, data: category });
  } catch (error: any) {
    if (isUniqueSlugError(error)) {
      return NextResponse.json({ success: false, error: 'Slug kategori sudah dipakai.' }, { status: 409 });
    }
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
});

export const PUT = withPermission('content.manage', async (req: NextRequest, session) => {
  try {
    const id = new URL(req.url).searchParams.get('id');
    if (!id) return NextResponse.json({ success: false, error: 'Category ID required' }, { status: 400 });

    const validation = validateInput(productCategorySchema, normalize(await req.json()));
    if (!validation.success || !validation.data) return validation.response!;
    const data = validation.data;

    const clash = await prisma.productCategory.findFirst({ where: { slug: data.slug, NOT: { id } } });
    if (clash) {
      return NextResponse.json(
        { success: false, error: `Slug "${data.slug}" sudah dipakai kategori "${clash.name}".` },
        { status: 409 }
      );
    }

    const category = await prisma.productCategory.update({
      where: { id },
      data: {
        name: data.name,
        slug: data.slug,
        description: data.description ?? null,
        sortOrder: data.sortOrder,
        status: data.status,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: 'UPDATE',
        resource: 'ProductCategory',
        details: `User ${session.email} updated category "${category.name}" (${id})`,
      },
    });

    return NextResponse.json({ success: true, data: category });
  } catch (error: any) {
    if (isUniqueSlugError(error)) {
      return NextResponse.json({ success: false, error: 'Slug kategori sudah dipakai.' }, { status: 409 });
    }
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
});

export const DELETE = withPermission('content.manage', async (req: NextRequest, session) => {
  try {
    const id = new URL(req.url).searchParams.get('id');
    if (!id) return NextResponse.json({ success: false, error: 'Category ID required' }, { status: 400 });

    // Archiving a category that still has live products would leave those products
    // pointing at a hidden category on the public catalog.
    const activeProducts = await prisma.product.count({ where: { categoryId: id, deletedAt: null } });
    if (activeProducts > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Kategori masih dipakai oleh ${activeProducts} produk aktif. Pindahkan atau arsipkan produk tersebut terlebih dahulu.`,
        },
        { status: 409 }
      );
    }

    await prisma.productCategory.update({
      where: { id },
      data: { deletedAt: new Date(), status: 'ARCHIVED' },
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: 'DELETE',
        resource: 'ProductCategory',
        details: `User ${session.email} archived category ID ${id}`,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
});
