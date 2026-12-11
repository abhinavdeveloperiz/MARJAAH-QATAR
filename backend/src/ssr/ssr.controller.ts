import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { ProductsService } from '../products/products.service';

const SITE_URL = 'https://www.marjaah.shop';

function escapeHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

@Controller()
export class SsrController {
  private readonly templateCache = new Map<string, string>();

  constructor(private readonly productsService: ProductsService) {}

  private loadTemplate(name: 'home' | 'product' | 'shop'): string {
    const cached = this.templateCache.get(name);
    if (cached) return cached;

    const candidates = [
      path.resolve(__dirname, '..', 'templates', `${name}.html`),
      path.resolve(process.cwd(), 'dist', 'templates', `${name}.html`),
      path.resolve(
        process.cwd(),
        '..',
        'frontend',
        name === 'home' ? 'index.html' : path.join(name, 'index.html'),
      ),
    ];

    for (const filePath of candidates) {
      if (fs.existsSync(filePath)) {
        const html = fs.readFileSync(filePath, 'utf-8');
        this.templateCache.set(name, html);
        return html;
      }
    }
    return `<!DOCTYPE html><html><head><title>M.SHOP Qatar</title></head><body><h1>M.SHOP Qatar</h1></body></html>`;
  }

  private renderProductLinksHtml(items: any[], isAr: boolean): string {
    if (!items || items.length === 0) return '';
    const prefix = isAr ? '/ar' : '';
    return items
      .map((p) => {
        const slug = p.slug || p.id;
        const name = escapeHtml(isAr && p.name_ar ? p.name_ar : p.name || slug);
        const price = Number(p.price) || 0;
        return `<a href="${prefix}/product/${escapeHtml(slug)}/" class="ssr-product-link">${name} — ${price} QAR</a>`;
      })
      .join('\n');
  }

  @Get('product/:slug')
  async renderProductEn(@Param('slug') slug: string, @Res() res: Response) {
    return this.handleProductSsr(slug, false, res);
  }

  @Get('ar/product/:slug')
  async renderProductAr(@Param('slug') slug: string, @Res() res: Response) {
    return this.handleProductSsr(slug, true, res);
  }

  private async handleProductSsr(slug: string, isAr: boolean, res: Response) {
    let html = this.loadTemplate('product');
    const product = await this.productsService.findOne(slug).catch(() => null);

    if (
      !product ||
      product.status === 'hidden' ||
      product.status === 'rejected' ||
      product.is_active === false
    ) {
      res.status(404).type('text/html').send(html);
      return;
    }

    const pSlug = product.slug || product.id || slug;
    const name = isAr && product.name_ar ? product.name_ar : product.name || pSlug;
    const descRaw =
      (isAr && product.description_ar ? product.description_ar : product.description) ||
      `${name} available at M.SHOP Qatar with fast delivery.`;
    const desc = String(descRaw).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
    const price = Number(product.price) || 0;
    const image =
      product.image ||
      (Array.isArray(product.images) && product.images[0]) ||
      `${SITE_URL}/assets/images/branding/logo.png`;
    const fullImage = image.startsWith('http') ? image : `${SITE_URL}${image.startsWith('/') ? '' : '/'}${image}`;

    const enUrl = `${SITE_URL}/product/${pSlug}/`;
    const arUrl = `${SITE_URL}/ar/product/${pSlug}/`;
    const canonicalUrl = isAr ? arUrl : enUrl;
    const title = isAr
      ? `${name} | سعر في قطر | M.SHOP`
      : `${name} Price in Qatar | M.SHOP`;

    const jsonLd = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Product',
      name,
      image: [fullImage],
      description: desc,
      sku: product.sku || pSlug,
      brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
      offers: {
        '@type': 'Offer',
        url: canonicalUrl,
        priceCurrency: 'QAR',
        price: String(price),
        availability:
          product.in_stock === false || Number(product.stock_count) === 0
            ? 'https://schema.org/OutOfStock'
            : 'https://schema.org/InStock',
      },
    });

    html = html
      .replace(/<title id="page-title">[\s\S]*?<\/title>/, `<title id="page-title">${escapeHtml(title)}</title>`)
      .replace(/<meta id="page-meta-desc"[^>]*>/, `<meta id="page-meta-desc" name="description" content="${escapeHtml(desc)}" />`)
      .replace(/<link rel="canonical" id="canonical-tag"[^>]*>/, `<link rel="canonical" id="canonical-tag" href="${escapeHtml(canonicalUrl)}" />`)
      .replace(/<link rel="alternate" id="hreflang-en"[^>]*>/, `<link rel="alternate" id="hreflang-en" hreflang="en" href="${escapeHtml(enUrl)}" />`)
      .replace(/<link rel="alternate" id="hreflang-ar"[^>]*>/, `<link rel="alternate" id="hreflang-ar" hreflang="ar" href="${escapeHtml(arUrl)}" />`)
      .replace(/<link rel="alternate" id="hreflang-default"[^>]*>/, `<link rel="alternate" id="hreflang-default" hreflang="x-default" href="${escapeHtml(enUrl)}" />`)
      .replace(/<meta id="og-title"[^>]*>/, `<meta id="og-title" property="og:title" content="${escapeHtml(title)}" />`)
      .replace(/<meta id="og-desc"[^>]*>/, `<meta id="og-desc" property="og:description" content="${escapeHtml(desc)}" />`)
      .replace(/<meta id="og-url"[^>]*>/, `<meta id="og-url" property="og:url" content="${escapeHtml(canonicalUrl)}" />`)
      .replace(/<meta id="og-image"[^>]*>/, `<meta id="og-image" property="og:image" content="${escapeHtml(fullImage)}" />`)
      .replace(/<meta id="tw-title"[^>]*>/, `<meta id="tw-title" name="twitter:title" content="${escapeHtml(title)}" />`)
      .replace(/<meta id="tw-desc"[^>]*>/, `<meta id="tw-desc" name="twitter:description" content="${escapeHtml(desc)}" />`)
      .replace(/<meta id="tw-image"[^>]*>/, `<meta id="tw-image" name="twitter:image" content="${escapeHtml(fullImage)}" />`)
      .replace(/<script type="application\/ld\+json" id="product-schema-jsonld">[\s\S]*?<\/script>/, `<script type="application/ld+json" id="product-schema-jsonld">${jsonLd}</script>`)
      // Remove the static 404 block from valid product pages so Google never sees "404 — Product Not Found"
      .replace(/<span class="text-xs font-mono font-bold text-rose-400 uppercase tracking-widest block">404 — Product Not Found<\/span>\s*<h1[^>]*>Product Not Found<\/h1>/, '')
      // Inject server-rendered product summary for crawlers inside #product-loading
      .replace(
        'Loading product details...',
        `<h1 class="text-xl font-bold">${escapeHtml(name)}</h1><p>${price} QAR</p><p>${escapeHtml(desc)}</p>`,
      );

    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    res.status(200).type('text/html').send(html);
  }

  @Get('category/:slug')
  async renderCategoryEn(
    @Param('slug') slug: string,
    @Query('page') page = '1',
    @Res() res: Response,
  ) {
    return this.handleShopOrCategorySsr(slug, page, false, res);
  }

  @Get('ar/category/:slug')
  async renderCategoryAr(
    @Param('slug') slug: string,
    @Query('page') page = '1',
    @Res() res: Response,
  ) {
    return this.handleShopOrCategorySsr(slug, page, true, res);
  }

  @Get('shop')
  async renderShopEn(@Query('page') page = '1', @Res() res: Response) {
    return this.handleShopOrCategorySsr(null, page, false, res);
  }

  @Get('ar/shop')
  async renderShopAr(@Query('page') page = '1', @Res() res: Response) {
    return this.handleShopOrCategorySsr(null, page, true, res);
  }

  private async handleShopOrCategorySsr(
    categorySlug: string | null,
    pageStr: string,
    isAr: boolean,
    res: Response,
  ) {
    let html = this.loadTemplate('shop');
    const pageNum = Math.max(1, parseInt(pageStr, 10) || 1);
    const result = await this.productsService
      .findAll({
        category: categorySlug || undefined,
        page: pageNum,
        limit: 24,
      })
      .catch(() => ({ items: [], totalPages: 1 }));

    const items = result?.items || [];
    const totalPages = Math.max(1, Number(result?.totalPages || 1));

    const enUrl = categorySlug ? `${SITE_URL}/category/${categorySlug}/` : `${SITE_URL}/shop/`;
    const arUrl = categorySlug ? `${SITE_URL}/ar/category/${categorySlug}/` : `${SITE_URL}/ar/shop/`;
    const canonicalUrl = isAr ? arUrl : enUrl;

    const linksHtml = this.renderProductLinksHtml(items, isAr);
    const paginationLinks: string[] = [];
    for (let i = 1; i <= Math.min(totalPages, 10); i++) {
      paginationLinks.push(`<a href="?page=${i}">Page ${i}</a>`);
    }

    const ssrBlock = `<noscript><div class="ssr-catalog-links">${linksHtml}<nav>${paginationLinks.join(' ')}</nav></div></noscript>`;

    html = html
      .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`)
      .replace(/<link rel="alternate"[^>]*hreflang="en"[^>]*>/, `<link rel="alternate" hreflang="en" href="${escapeHtml(enUrl)}" />`)
      .replace(/<link rel="alternate"[^>]*hreflang="ar"[^>]*>/, `<link rel="alternate" hreflang="ar" href="${escapeHtml(arUrl)}" />`)
      .replace('</body>', `${ssrBlock}\n</body>`);

    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    res.status(200).type('text/html').send(html);
  }

  @Get('')
  async renderHomeEn(@Res() res: Response) {
    return this.handleHomeSsr(false, res);
  }

  @Get('ar')
  async renderHomeAr(@Res() res: Response) {
    return this.handleHomeSsr(true, res);
  }

  private async handleHomeSsr(isAr: boolean, res: Response) {
    let html = this.loadTemplate('home');
    const [featured, best, newest] = await Promise.all([
      this.productsService.findAll({ isFeatured: 'true', limit: 10 }).catch(() => ({ items: [] })),
      this.productsService.findAll({ isBestSeller: 'true', limit: 10 }).catch(() => ({ items: [] })),
      this.productsService.findAll({ isNew: 'true', sort: 'newest', limit: 10 }).catch(() => ({ items: [] })),
    ]);

    const allItems = [
      ...(featured?.items || []),
      ...(best?.items || []),
      ...(newest?.items || []),
    ];
    const ssrBlock = `<noscript><div class="ssr-home-products">${this.renderProductLinksHtml(allItems, isAr)}</div></noscript>`;
    html = html.replace('</body>', `${ssrBlock}\n</body>`);

    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=600');
    res.status(200).type('text/html').send(html);
  }
}
