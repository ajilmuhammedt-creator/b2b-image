import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Package, Plus, Search, UploadCloud, ArrowRight, AlertCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { projectStorage } from '../lib/projectStorage';
import type { ProjectData } from '../types';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Field } from '../components/ui/Field';
import { EmptyState } from '../components/ui/EmptyState';

interface ProductSkuRow {
  key: string;
  projectId: string;
  sku: string;
  name: string;
  thumbnail?: string;
  platform: string;
  imageCount: number;
  updatedAt: string;
  featuresCount: number;
}

export function ProductsList() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState<ProductSkuRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const loadProducts = async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const projects: ProjectData[] = await projectStorage.getProjects(user.id);
      // Deduplicate by model_number (or product_name + id fallback), keeping newest
      const sorted = [...(projects || [])].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      const map = new Map<string, ProductSkuRow>();
      for (const p of sorted) {
        const sku = (p.model_number || '').trim();
        const key = (sku || p.product_name || p.id).toLowerCase();
        if (map.has(key)) continue;
        const gens = Array.isArray(p.generations) ? p.generations : [];
        const firstImg = gens.find((g) => g.imageUrl)?.imageUrl || p.source_image_data_url || undefined;
        map.set(key, {
          key,
          projectId: p.id,
          sku: sku || 'Unassigned',
          name: p.product_name || 'Untitled Product',
          thumbnail: firstImg,
          platform:
            p.platform === 'amazon'
              ? 'Amazon'
              : p.platform === 'noon'
              ? 'Noon'
              : 'Shopify',
          imageCount: gens.filter((g) => g.imageUrl || g.status === 'done').length,
          updatedAt: p.created_at,
          featuresCount: Array.isArray(p.features) ? p.features.length : 0,
        });
      }
      setRows(Array.from(map.values()));
    } catch (err: any) {
      setError(err.message || 'Could not load product SKUs.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading) {
      loadProducts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, authLoading]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        r.sku.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.platform.toLowerCase().includes(q)
    );
  }, [rows, query]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] sm:text-[32px] font-heading font-bold text-[var(--color-text)] tracking-tight m-0 leading-tight">
            Products &amp; SKUs
          </h1>
          <p className="text-[14px] text-[var(--color-text-muted)] m-0">
            Verified SKUs extracted from your catalogues and saved studio projects.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <Button
            variant="secondary"
            size="md"
            onClick={() => navigate('/studio')}
            icon={<UploadCloud className="w-[18px] h-[18px]" />}
          >
            Import catalogue PDF
          </Button>
          <Button
            variant="primary"
            size="md"
            onClick={() => navigate('/studio')}
            icon={<Plus className="w-[18px] h-[18px]" />}
          >
            Add product SKU
          </Button>
        </div>
      </div>

      <div className="max-w-sm">
        <Field
          placeholder="Filter by SKU, product name, or channel..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          prefixIcon={<Search className="w-4 h-4" />}
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-32 rounded-[16px] bg-[var(--color-surface)] border border-[var(--color-line)] animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="p-6 rounded-[16px] bg-[var(--color-blocked-bg)] border border-[var(--color-primary)]/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-[var(--color-blocked-text)]">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span className="text-[14px] font-semibold">{error}</span>
          </div>
          <Button
            variant="secondary"
            size="md"
            onClick={loadProducts}
            icon={<RefreshCw className="w-4 h-4" />}
          >
            Try again
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Package className="w-6 h-6" />}
          title={query ? 'No matching SKUs found' : 'No product SKUs yet'}
          description={
            query
              ? `No SKUs match "${query}". Clear your search or add a new product.`
              : 'Import a supplier catalogue PDF or add your first SKU to start generating images.'
          }
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate('/studio')}
                icon={<Plus className="w-[18px] h-[18px]" />}
              >
                Add product SKU
              </Button>
              <Button
                variant="secondary"
                size="md"
                onClick={() => navigate('/studio')}
                icon={<UploadCloud className="w-[18px] h-[18px]" />}
              >
                Import catalogue PDF
              </Button>
            </div>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((row) => (
            <button
              key={row.key}
              type="button"
              onClick={() => navigate(`/studio?project=${row.projectId}`)}
              className="p-4 rounded-[16px] bg-[var(--color-surface)] border border-[var(--color-line)] flex gap-4 text-left cursor-pointer card-lift"
            >
              <div className="w-16 h-16 rounded-[12px] bg-[var(--color-surface-alt)] border border-[var(--color-line)] overflow-hidden shrink-0 flex items-center justify-center">
                {row.thumbnail ? (
                  <img src={row.thumbnail} alt={row.name} className="w-full h-full object-contain p-1" />
                ) : (
                  <Package className="w-6 h-6 text-[var(--color-text-muted)]" />
                )}
              </div>
              <div className="flex-1 min-w-0 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-[var(--color-text-muted)] truncate">
                    {row.sku}
                  </span>
                  <Badge variant="neutral" size="sm">
                    {row.platform}
                  </Badge>
                </div>
                <span className="text-[15px] font-semibold text-[var(--color-text)] leading-snug line-clamp-2">
                  {row.name}
                </span>
                <div className="flex items-center justify-between text-[12px] text-[var(--color-text-muted)] mt-auto pt-1">
                  <span>
                    {row.imageCount} {row.imageCount === 1 ? 'image' : 'images'} · {row.featuresCount} specs
                  </span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
