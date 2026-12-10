import { Injectable, NotFoundException, BadRequestException, OnModuleInit, Logger, Optional, Inject, forwardRef } from '@nestjs/common';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { FirestoreService } from '../firebase/firestore.service';
import { UploadService } from '../upload/upload.service';
import { SeoService } from '../seo/seo.service';
import { SubcategoriesService } from '../subcategories/subcategories.service';
import { ProductsService } from '../products/products.service';

@Injectable()
export class CategoriesService implements OnModuleInit {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(
    private readonly firestore: FirestoreService,
    private readonly uploadService: UploadService,
    @Optional() @Inject(forwardRef(() => SeoService)) private readonly seoService?: SeoService,
    @Optional() @Inject(forwardRef(() => SubcategoriesService)) private readonly subcategoriesService?: SubcategoriesService,
    @Optional() @Inject(forwardRef(() => ProductsService)) private readonly productsService?: ProductsService,
  ) {}

  private slugify(text: string): string {
    return String(text || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '') || `cat-${Date.now()}`;
  }

  private cachedCategories: any[] | null = null;
  private cacheExpiresAt = 0;
  private isRefreshing = false;
  private readonly CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour memory TTL
  private readonly DISK_CACHE_PATH = process.env.K_SERVICE
    ? path.join(os.tmpdir(), '.categories-cache.json')
    : path.resolve(process.cwd(), '.categories-cache.json');

  async onModuleInit() {
    // 1. Immediately hydrate from local disk cache (< 2ms)
    try {
      if (fs.existsSync(this.DISK_CACHE_PATH)) {
        const raw = fs.readFileSync(this.DISK_CACHE_PATH, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.cachedCategories = parsed;
          this.cacheExpiresAt = Date.now() + this.CACHE_TTL_MS;
          this.logger.log(`Hydrated ${parsed.length} categories instantly from local disk cache.`);
        }
      }
    } catch (e: any) {
      this.logger.warn(`Could not read local categories disk cache: ${e.message}`);
    }

    // 2. Pre-fetch fresh data from Firestore in background
    this.refreshCacheInBackground().catch(() => {});
  }

  invalidateCache() {
    this.cachedCategories = null;
    this.cacheExpiresAt = 0;
    try {
      this.seoService?.invalidateSitemapCache();
    } catch (_) {}
    try {
      if (fs.existsSync(this.DISK_CACHE_PATH)) {
        fs.unlinkSync(this.DISK_CACHE_PATH);
      }
    } catch (_) {}
  }

  private async refreshCacheInBackground(): Promise<void> {
    if (this.isRefreshing) return;
    this.isRefreshing = true;
    try {
      await this.fetchFromFirestore();
    } catch (err: any) {
      this.logger.error('Background categories refresh failed:', err?.message || err);
    } finally {
      this.isRefreshing = false;
    }
  }

  private async getProductCounts(): Promise<Record<string, number>> {
    const counts: Record<string, number> = {};
    try {
      let products: any[] | null = this.productsService?.getCachedProductsIfAvailable() || null;
      if (!products) {
        const productsCachePath = this.productsService?.getProductsDiskCachePath()
          || (process.env.K_SERVICE ? path.join(os.tmpdir(), '.products-cache.json') : path.resolve(process.cwd(), '.products-cache.json'));
        if (fs.existsSync(productsCachePath)) {
          const raw = fs.readFileSync(productsCachePath, 'utf-8');
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) products = parsed;
        }
      }
      if (!products) {
        const snap = await this.firestore
          .collection('products')
          .select('category', 'category_slug', 'category_id', 'status', 'is_active')
          .get();
        products = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      }
      for (const p of products) {
        if (p.status === 'hidden' || p.status === 'pending_approval' || p.status === 'rejected' || p.is_active === false) continue;
        const slug = p.category_slug || (p.category ? String(p.category).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') : '');
        if (slug) {
          counts[slug] = (counts[slug] || 0) + 1;
        }
        if (p.category_id) {
          counts[String(p.category_id)] = (counts[String(p.category_id)] || 0) + 1;
        }
      }
    } catch (_) {}
    return counts;
  }

  private async fetchFromFirestore(): Promise<any[]> {
    const snap = await this.firestore.collection('categories').get();
    const categories = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
    const counts = await this.getProductCounts();
    for (const cat of categories) {
      const slug = cat.slug || cat.id;
      cat.product_count = counts[slug] !== undefined ? counts[slug] : (counts[cat.id] !== undefined ? counts[cat.id] : 0);
    }
    categories.sort((a, b) => (a.order || 0) - (b.order || 0));
    this.cachedCategories = categories;
    this.cacheExpiresAt = Date.now() + this.CACHE_TTL_MS;

    try {
      fs.promises.writeFile(this.DISK_CACHE_PATH, JSON.stringify(categories)).catch(() => {});
    } catch (_) {}

    return categories;
  }

  async findAll(includeSubcategories = false) {
    const now = Date.now();
    let categories: any[];

    // 1. Fresh in-memory cache: instant 0ms response
    if (this.cachedCategories && now < this.cacheExpiresAt) {
      categories = this.cachedCategories;
    } else if (this.cachedCategories && this.cachedCategories.length > 0) {
      // 2. Stale-While-Revalidate: return existing data in 0ms, refresh asynchronously in background
      this.refreshCacheInBackground().catch(() => {});
      categories = this.cachedCategories;
    } else {
      categories = await this.fetchFromFirestore();
    }

    if (!includeSubcategories) {
      return categories;
    }

    let allSubs: any[] = [];
    if (this.subcategoriesService) {
      allSubs = await this.subcategoriesService.findAll(undefined, undefined, false);
    } else {
      const subSnap = await this.firestore.collection('subcategories').get();
      allSubs = subSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    }

    return categories.map(cat => {
      const catId = String(cat.id || '').toLowerCase();
      const catSlug = String(cat.slug || '').toLowerCase();
      const subcategories = allSubs.filter(s => {
        const sCatId = String(s.category_id || '').toLowerCase();
        const sCatSlug = String(s.category_slug || '').toLowerCase();
        return (catId && sCatId === catId) || (catSlug && sCatSlug === catSlug);
      });
      return { ...cat, subcategories };
    });
  }

  async findOne(slugOrId: string) {
    // Try by ID first
    const doc = await this.firestore.doc('categories', slugOrId).get();
    if (doc.exists) {
      const data = doc.data();
      const subcategories = await this.findSubcategories(doc.id, data?.slug);
      return { id: doc.id, ...data, subcategories };
    }

    // Try by slug
    const snap = await this.firestore.collection('categories')
      .where('slug', '==', slugOrId)
      .limit(1)
      .get();

    if (snap.empty) {
      throw new NotFoundException(`Category not found: ${slugOrId}`);
    }

    const catDoc = snap.docs[0];
    const data = catDoc.data();
    const subcategories = await this.findSubcategories(catDoc.id, data.slug);
    return { id: catDoc.id, ...data, subcategories };
  }

  private async findSubcategories(categoryId: string, slug?: string) {
    let snap = await this.firestore.collection('subcategories')
      .where('category_id', '==', categoryId)
      .get();

    if (snap.empty && slug) {
      snap = await this.firestore.collection('subcategories')
        .where('category_slug', '==', slug)
        .get();
    }

    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }

  async create(data: any) {
    const name = String(data.name || '').trim();
    if (!name) {
      throw new BadRequestException('Category name is required');
    }
    const slug = data.slug && String(data.slug).trim() ? this.slugify(String(data.slug)) : this.slugify(name);
    const now = new Date().toISOString();

    let image = data.image;
    if (image && typeof image === 'string' && image.startsWith('data:')) {
      const uploadRes = await this.uploadService.uploadBase64(image, `cat_${slug}_${Date.now()}.jpg`, 'categories');
      image = uploadRes.url;
    }

    const category = {
      ...data,
      name,
      slug,
      image: image || null,
      is_featured: Boolean(data.is_featured),
      order: Number(data.order) || 0,
      product_count: Number(data.product_count) || 0,
      created_at: now,
      updated_at: now,
    };

    const ref = await this.firestore.collection('categories').add(category);
    this.invalidateCache();
    return { id: ref.id, ...category };
  }

  async update(id: string, data: any) {
    const docRef = this.firestore.doc('categories', id);
    const doc = await docRef.get();
    if (!doc.exists) {
      throw new NotFoundException(`Category ${id} not found`);
    }

    const existing = doc.data() as any;
    const now = new Date().toISOString();
    const updateData: any = {
      ...data,
      updated_at: now,
    };

    if (data.name !== undefined) {
      updateData.name = String(data.name).trim();
    }
    if (data.slug !== undefined) {
      const trimmedSlug = String(data.slug).trim();
      updateData.slug = trimmedSlug ? this.slugify(trimmedSlug) : this.slugify(updateData.name || existing.name || id);
    }

    if (data.image && typeof data.image === 'string' && data.image.startsWith('data:')) {
      const uploadRes = await this.uploadService.uploadBase64(data.image, `cat_${id}_${Date.now()}.jpg`, 'categories');
      updateData.image = uploadRes.url;
    }

    Object.keys(updateData).forEach((key) => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    await docRef.update(updateData);

    const newName = updateData.name || existing.name;
    const newSlug = updateData.slug || existing.slug;
    const nameChanged = newName && newName !== existing.name;
    const slugChanged = newSlug && newSlug !== existing.slug;

    // Cascade category name/slug updates to subcategories and products
    if (nameChanged || slugChanged) {
      try {
        const subSnapById = await this.firestore.collection('subcategories').where('category_id', '==', id).get();
        const subDocs = new Map<string, any>();
        subSnapById.docs.forEach((d) => subDocs.set(d.id, d.ref));
        if (existing.slug) {
          const subSnapBySlug = await this.firestore.collection('subcategories').where('category_slug', '==', existing.slug).get();
          subSnapBySlug.docs.forEach((d) => subDocs.set(d.id, d.ref));
        }
        await Promise.all(
          Array.from(subDocs.values()).map((ref) =>
            ref.update({
              category_id: id,
              category_name: newName,
              category_slug: newSlug,
              updated_at: now,
            }),
          ),
        );

        const prodDocs = new Map<string, any>();
        const pById = await this.firestore.collection('products').where('category_id', '==', id).get();
        pById.docs.forEach((d) => prodDocs.set(d.id, d.ref));
        if (existing.slug) {
          const pBySlug = await this.firestore.collection('products').where('category_slug', '==', existing.slug).get();
          pBySlug.docs.forEach((d) => prodDocs.set(d.id, d.ref));
        }
        await Promise.all(
          Array.from(prodDocs.values()).map((ref) =>
            ref.update({
              category_id: id,
              category: newName,
              category_name: newName,
              category_slug: newSlug,
              updated_at: now,
            }),
          ),
        );
      } catch (e: any) {
        this.logger.warn(`Cascade update warning for category ${id}: ${e?.message}`);
      }
    }

    this.invalidateCache();
    this.subcategoriesService?.invalidateCache();
    this.productsService?.invalidateCache(false);
    return { id, ...existing, ...updateData };
  }

  async remove(id: string, force = false) {
    const docRef = this.firestore.doc('categories', id);
    const doc = await docRef.get();
    if (!doc.exists) {
      throw new NotFoundException(`Category ${id} not found`);
    }
    const data = doc.data() as any;

    if (!force) {
      const subs = await this.findSubcategories(id, data?.slug);
      if (subs.length > 0) {
        throw new BadRequestException(
          `Cannot delete category "${data?.name || id}" because ${subs.length} subcategor${subs.length === 1 ? 'y belongs' : 'ies belong'} to it. Remove or reassign them first.`,
        );
      }
      const counts = await this.getProductCounts();
      const prodCount = Math.max(counts[id] || 0, data?.slug ? (counts[data.slug] || 0) : 0);
      if (prodCount > 0) {
        throw new BadRequestException(
          `Cannot delete category "${data?.name || id}" because ${prodCount} product(s) are currently assigned to it.`,
        );
      }
    }

    await docRef.delete();
    this.invalidateCache();
    return { success: true, message: `Category ${id} deleted` };
  }
}
