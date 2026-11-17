import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db/prisma';
import { productSchema } from '@/lib/validations/schemas';
import { validateInput } from '@/lib/validations/validate';
import { withPermission, withAuth } from '@/lib/auth/guard';
import { hasPermission } from '@/lib/auth/rbac';

async function checkCategory(categoryId: string) {
  const category = await prisma.productCategory.findFirst({ where: { id: categoryId, deletedAt: null } });
  if (!category) {
    return NextResponse.json(
      { success: false, error: 'Kategori tidak ditemukan atau sudah diarsipkan.' },
      { status: 400 }
    );
  }
  return null;
}

function duplicateSlugResponse() {
  return NextResponse.json(
    { success: false, error: 'Slug produk sudah dipakai produk lain (termasuk yang diarsipkan). Gunakan slug berbeda.' },
    { status: 409 }
  );
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const categoryId = searchParams.get('categoryId') || '';
    const status = searchParams.get('status') || '';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const skip = (page - 1) * limit;

    const where: any = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { brand: { contains: search } },
        { sku: { contains: search } },
      ];
    }
    if (categoryId) where.categoryId = categoryId;
    if (status === 'ARCHIVED') {
      where.deletedAt = { not: null };
    } else if (status) {
      where.status = status;
      where.deletedAt = null;
    } else {
      where.deletedAt = null;
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: true },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: products,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export const POST = withPermission('product.create', async (req: NextRequest, session) => {
  try {
    const body = await req.json();
    const validation = validateInput(productSchema, body);
    if (!validation.success || !validation.data) {
      return validation.response!;
    }
    const validated = validation.data;

    const categoryError = await checkCategory(validated.categoryId);
    if (categoryError) return categoryError;

    const product = await prisma.product.create({
      data: {
        name: validated.name,
        slug: validated.slug,
        sku: validated.sku,
        categoryId: validated.categoryId,
        brand: validated.brand,
        shortDescription: validated.shortDescription,
        description: validated.description,
        specifications: validated.specifications,
        price: validated.price,
        showPrice: validated.showPrice,
        availability: validated.availability,
        status: validated.status,
        isFeatured: validated.isFeatured,
        imageUrl: validated.imageUrl,
        deletedAt: validated.status === 'ARCHIVED' ? new Date() : null,
      } as any,
    });

    // Log Audit
    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: 'CREATE',
        resource: 'Product',
        details: `User ${session.email} created product "${product.name}" (${product.id})`,
      },
    });

    return NextResponse.json({ success: true, data: product });
  } catch (error: any) {
    if (error?.code === 'P2002') return duplicateSlugResponse();
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
});

export const PUT = withPermission('product.update', async (req: NextRequest, session) => {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ success: false, error: 'Product ID required' }, { status: 400 });

    const body = await req.json();
    const validation = validateInput(productSchema, body);
    if (!validation.success || !validation.data) {
      return validation.response!;
    }
    const validated = validation.data;

    const existing = await prisma.product.findUnique({ where: { id }, select: { deletedAt: true } });
    if (!existing) return NextResponse.json({ success: false, error: 'Produk tidak ditemukan' }, { status: 404 });

    const categoryError = await checkCategory(validated.categoryId);
    if (categoryError) return categoryError;

    const product = await prisma.product.update({
      where: { id },
      data: {
        name: validated.name,
        slug: validated.slug,
        sku: validated.sku,
        categoryId: validated.categoryId,
        brand: validated.brand,
        shortDescription: validated.shortDescription,
        description: validated.description,
        specifications: validated.specifications,
        price: validated.price,
        showPrice: validated.showPrice,
        availability: validated.availability,
        status: validated.status,
        isFeatured: validated.isFeatured,
        imageUrl: validated.imageUrl,
        // Keep the archive flag in sync with the status chosen in the form, so
        // "ARCHIVED" really hides the product and "PUBLISHED"/"DRAFT" restores it.
        deletedAt: validated.status === 'ARCHIVED' ? existing.deletedAt ?? new Date() : null,
      } as any,
    });

    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: 'UPDATE',
        resource: 'Product',
        details: `User ${session.email} updated product "${product.name}" (${product.id})`,
      },
    });

    return NextResponse.json({ success: true, data: product });
  } catch (error: any) {
    if (error?.code === 'P2002') return duplicateSlugResponse();
    return NextResponse.json({ success: false, error: error.message }, { status: 400 });
  }
});

export const DELETE = withAuth(async (req: NextRequest, session) => {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const permanent = searchParams.get('permanent') === 'true';

    if (!id) return NextResponse.json({ success: false, error: 'Product ID required' }, { status: 400 });

    const requiredPermission = permanent ? 'product.delete' : 'product.archive';
    if (!hasPermission(session, requiredPermission)) {
      return NextResponse.json(
        { success: false, error: `Akses ditolak. Membutuhkan hak akses "${requiredPermission}".` },
        { status: 403 }
      );
    }

    const product = await prisma.product.findUnique({ where: { id }, select: { id: true, name: true } });
    if (!product) return NextResponse.json({ success: false, error: 'Produk tidak ditemukan' }, { status: 404 });

    if (permanent) {
      // Quotation & sales line items keep their own copy of the product name/price,
      // so detach them from the product instead of losing transaction history.
      await prisma.$transaction([
        prisma.quotationItem.updateMany({ where: { productId: id }, data: { productId: null } }),
        prisma.saleItem.updateMany({ where: { productId: id }, data: { productId: null } }),
        prisma.product.delete({ where: { id } }),
      ]);
      await prisma.auditLog.create({
        data: {
          userId: session.userId,
          action: 'PERMANENT_DELETE',
          resource: 'Product',
          details: `User ${session.email} permanently deleted product "${product.name}" (${id})`,
        },
      });
    } else {
      await prisma.product.update({
        where: { id },
        data: { deletedAt: new Date(), status: 'ARCHIVED' } as any,
      });
      await prisma.auditLog.create({
        data: {
          userId: session.userId,
          action: 'ARCHIVE',
          resource: 'Product',
          details: `User ${session.email} archived product "${product.name}" (${id})`,
        },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
});
