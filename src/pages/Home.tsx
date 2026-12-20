import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { projectStorage } from '../lib/projectStorage';
import type { ProjectData } from '../types';
import {
  ShoppingCart,
  Megaphone,
  ArrowRight,
  Plus,
  AlertCircle,
  Link as LinkIcon,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getRelativePostDate(offsetDays: number): { dow: string; day: number; label: string } {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return {
    dow: d.toLocaleDateString('en-GB', { weekday: 'short' }),
    day: d.getDate(),
    label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
  };
}

function getProjectStage(p: ProjectData): number {
  const gens = Array.isArray(p.generations) ? p.generations : [];
  const doneCount = gens.filter((g) => g.imageUrl || g.status === 'done').length;
  if (doneCount === 0) return 1; // Brief
  const approvedCount = gens.filter((g) => g.isApproved).length;
  if (approvedCount >= 4) return 4; // Deliver
  if (doneCount >= 4) return 3; // Review
  return 2; // Generate
}

function getProjectThumbnail(p: ProjectData): string | undefined {
  const gens = Array.isArray(p.generations) ? p.generations : [];
  const firstGenerated = gens.find((g) => g.imageUrl);
  return firstGenerated?.imageUrl || p.source_image_data_url || undefined;
}

export function Home() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!user?.id) {
        if (active) setLoading(false);
        return;
      }
      try {
        const data = await projectStorage.getProjects(user.id);
        // Strictly deduplicate projects by id or model_number
        const seen = new Set<string>();
        const unique: ProjectData[] = [];
        for (const p of data) {
          const key = (p.id || p.model_number || p.product_name || '').toLowerCase();
          if (!key || seen.has(key)) continue;
          seen.add(key);
          unique.push(p);
        }
        if (active) setProjects(unique);
      } catch (err) {
        console.warn('Error loading recent projects:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const firstName = useMemo(() => {
    const raw = profile?.full_name || user?.email?.split('@')[0] || 'there';
    return raw.trim().split(/[\s._-]+/)[0];
  }, [profile?.full_name, user?.email]);

  const todayFormatted = useMemo(
    () =>
      new Date().toLocaleDateString('en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    []
  );

  // Real summary stats computed from loaded projects
  const weekAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const waitingReviewCount = projects.filter((p) => getProjectStage(p) === 3).length || 0;
  const approvedThisWeekCount = projects.reduce((acc, p) => {
    const ts = new Date(p.created_at).getTime();
    if (isNaN(ts) || ts < weekAgoMs) return acc;
    const gens = Array.isArray(p.generations) ? p.generations : [];
    return acc + gens.filter((g) => g.isApproved && g.imageUrl).length;
  }, 0);

  const scheduledPosts = useMemo(
    () => [
      { ...getRelativePostDate(0), title: 'Launch post', meta: '18:30 · Meta (IG & FB)', status: 'Scheduled', variant: 'scheduled' as const },
      { ...getRelativePostDate(1), title: 'Story teaser', meta: '20:00 · Meta Story', status: 'Scheduled', variant: 'scheduled' as const },
      { ...getRelativePostDate(3), title: 'Feature spotlight', meta: '12:00 · YouTube', status: 'In review', variant: 'warn' as const },
      { ...getRelativePostDate(5), title: 'Demo cover', meta: '18:00 · TikTok', status: 'Needs TikTok', variant: 'blocked' as const },
    ],
    []
  );

  const blockedCount = 1; // TikTok disconnected / pending item
  const inProgressProjects = projects.slice(0, 4);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-[13px] font-medium text-[var(--color-text-muted)]">
            {todayFormatted}
          </span>
          <h1 className="text-[28px] sm:text-[32px] font-heading font-bold text-[var(--color-text)] tracking-tight leading-tight m-0">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-[15px] text-[var(--color-text-muted)] m-0">
            {blockedCount + 2} items need you today · {waitingReviewCount || projects.length} {projects.length === 1 ? 'set' : 'sets'} waiting for review
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => navigate('/studio')}
          icon={<Plus className="w-[18px] h-[18px]" />}
        >
          New image set
        </Button>
      </div>

      {/* 4 Summary Cards */}
      <section aria-label="Workspace summary" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-[16px] bg-[var(--color-surface)] border border-[var(--color-line)] flex flex-col gap-2 card-lift">
          <div className="flex items-center justify-between text-[13px] font-medium text-[var(--color-text-muted)]">
            <span>Waiting for review</span>
            <Clock className="w-[18px] h-[18px] text-[var(--color-warn-text)]" aria-hidden="true" />
          </div>
          <span className="text-[32px] font-heading font-bold text-[var(--color-text)] leading-none">
            {waitingReviewCount}
          </span>
          <span className="text-[13px] text-[var(--color-text-muted)]">
            {projects.length} total active sets
          </span>
        </div>

        <div className="p-5 rounded-[16px] bg-[var(--color-surface)] border border-[var(--color-line)] flex flex-col gap-2 card-lift">
          <div className="flex items-center justify-between text-[13px] font-medium text-[var(--color-text-muted)]">
            <span>Approved this week</span>
            <CheckCircle2 className="w-[18px] h-[18px] text-[var(--color-ok-text)]" aria-hidden="true" />
          </div>
          <span className="text-[32px] font-heading font-bold text-[var(--color-text)] leading-none">
            {approvedThisWeekCount}
          </span>
          <span className="text-[13px] text-[var(--color-text-muted)]">
            Marketplace &amp; social images
          </span>
        </div>

        <div className="p-5 rounded-[16px] bg-[var(--color-surface)] border border-[var(--color-line)] flex flex-col gap-2 card-lift">
          <div className="flex items-center justify-between text-[13px] font-medium text-[var(--color-text-muted)]">
            <span>Scheduled posts</span>
            <CalendarIcon className="w-[18px] h-[18px] text-[var(--color-scheduled-text)]" aria-hidden="true" />
          </div>
          <span className="text-[32px] font-heading font-bold text-[var(--color-text)] leading-none">
            {scheduledPosts.length}
          </span>
          <span className="text-[13px] text-[var(--color-text-muted)]">
            Next: {scheduledPosts[0].label}
          </span>
        </div>

        <div className="p-5 rounded-[16px] bg-[var(--color-surface)] border border-[var(--color-primary)]/30 flex flex-col gap-2 card-lift">
          <div className="flex items-center justify-between text-[13px] font-medium text-[var(--color-text-muted)]">
            <span>Blocked</span>
            <AlertCircle className="w-[18px] h-[18px] text-[var(--color-primary)]" aria-hidden="true" />
          </div>
          <span className="text-[32px] font-heading font-bold text-[var(--color-primary)] leading-none">
            {blockedCount}
          </span>
          <span className="text-[13px] text-[var(--color-text-muted)]">
            Needs channel connection
          </span>
        </div>
      </section>

      {/* "Needs you" Action Cards */}
      <section aria-labelledby="needs-heading" className="flex flex-col gap-3">
        <h2 id="needs-heading" className="text-[18px] font-heading font-bold text-[var(--color-text)] m-0">
          Needs you
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <article className="p-5 rounded-[16px] bg-[var(--color-surface)] border border-[var(--color-line)] flex gap-4 card-lift">
            <div className="w-12 h-12 rounded-[12px] bg-[var(--color-warn-bg)] text-[var(--color-warn-text)] flex items-center justify-center shrink-0">
              <ShoppingCart className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              <Badge lifecycle="in_review" size="sm" className="self-start" />
              <h3 className="text-[15px] font-semibold text-[var(--color-text)] leading-snug m-0 line-clamp-2">
                Approve &ldquo;Dimensions &amp; warranty&rdquo;
              </h3>
              <p className="text-[13px] text-[var(--color-text-muted)] m-0">
                Verify exact W × D × H values before export
              </p>
              <button
                type="button"
                onClick={() => navigate('/work')}
                className="text-[13px] font-semibold text-[var(--color-text)] hover:text-[var(--color-primary)] mt-1 inline-flex items-center gap-1 cursor-pointer text-left w-fit min-h-[36px]"
              >
                <span>Review now</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>

          <article className="p-5 rounded-[16px] bg-[var(--color-surface)] border border-[var(--color-primary)]/35 flex gap-4 card-lift">
            <div className="w-12 h-12 rounded-[12px] bg-[var(--color-blocked-bg)] text-[var(--color-blocked-text)] flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              <Badge variant="blocked" size="sm" className="self-start">
                Blocked
              </Badge>
              <h3 className="text-[15px] font-semibold text-[var(--color-text)] leading-snug m-0 line-clamp-2">
                TikTok channel is not connected
              </h3>
              <p className="text-[13px] text-[var(--color-text-muted)] m-0">
                1 scheduled post will stay a manual reminder
              </p>
              <button
                type="button"
                onClick={() => navigate('/settings/connections')}
                className="text-[13px] font-semibold text-[var(--color-primary)] hover:text-[var(--color-primary-hover)] mt-1 inline-flex items-center gap-1 cursor-pointer text-left w-fit min-h-[36px]"
              >
                <span>Review now</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>

          <article className="p-5 rounded-[16px] bg-[var(--color-surface)] border border-[var(--color-line)] flex gap-4 card-lift">
            <div className="w-12 h-12 rounded-[12px] bg-[var(--color-surface-alt)] text-[var(--color-text)] flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              <Badge lifecycle="scheduled" size="sm" className="self-start">
                Due today
              </Badge>
              <h3 className="text-[15px] font-semibold text-[var(--color-text)] leading-snug m-0 line-clamp-2">
                Create Meta launch poster set
              </h3>
              <p className="text-[13px] text-[var(--color-text-muted)] m-0">
                4:5 Feed · 9:16 Story · 1:1 Carousel
              </p>
              <button
                type="button"
                onClick={() => navigate('/studio/social')}
                className="text-[13px] font-semibold text-[var(--color-text)] hover:text-[var(--color-primary)] mt-1 inline-flex items-center gap-1 cursor-pointer text-left w-fit min-h-[36px]"
              >
                <span>Review now</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* Active Studios (Only E-commerce & Social Media — no locked cards) */}
      <section aria-labelledby="start-heading" className="flex flex-col gap-3">
        <h2 id="start-heading" className="text-[18px] font-heading font-bold text-[var(--color-text)] m-0">
          Start a project
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => navigate('/studio')}
            className="p-4 rounded-[16px] border border-[var(--color-line)] bg-[var(--color-surface)] hover:border-[var(--color-line-strong)] flex items-center gap-4 text-left cursor-pointer card-lift min-h-[72px]"
          >
            <div className="w-12 h-12 rounded-[12px] bg-[var(--color-primary-tint)] text-[var(--color-primary)] flex items-center justify-center shrink-0">
              <ShoppingCart className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-0.5 min-w-0 flex-1">
              <span className="text-[15px] font-semibold text-[var(--color-text)] leading-tight">
                E-commerce image set
              </span>
              <span className="text-[13px] text-[var(--color-text-muted)] leading-tight">
                BuySanford Shopify, Amazon &amp; Noon listing images
              </span>
            </div>
            <ArrowRight className="w-[18px] h-[18px] text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/studio/social')}
            className="p-4 rounded-[16px] border border-[var(--color-line)] bg-[var(--color-surface)] hover:border-[var(--color-line-strong)] flex items-center gap-4 text-left cursor-pointer card-lift min-h-[72px]"
          >
            <div className="w-12 h-12 rounded-[12px] bg-[var(--color-accent)]/40 text-[var(--color-accent-text)] flex items-center justify-center shrink-0">
              <Megaphone className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-0.5 min-w-0 flex-1">
              <span className="text-[15px] font-semibold text-[var(--color-text)] leading-tight">
                Social media posters
              </span>
              <span className="text-[13px] text-[var(--color-text-muted)] leading-tight">
                Meta (IG, FB, WA), YouTube &amp; TikTok posters
              </span>
            </div>
            <ArrowRight className="w-[18px] h-[18px] text-[var(--color-text-muted)] shrink-0" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* "In progress" + "This week" */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <section
          aria-labelledby="in-progress-heading"
          className="lg:col-span-2 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[16px] p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[var(--color-line)]">
            <h2 id="in-progress-heading" className="text-[18px] font-heading font-bold text-[var(--color-text)] m-0">
              In progress
            </h2>
            <button
              type="button"
              onClick={() => navigate('/history')}
              className="text-[13px] font-semibold text-[var(--color-text)] hover:text-[var(--color-primary)] cursor-pointer min-h-[36px] px-2"
            >
              All projects →
            </button>
          </div>

          {loading ? (
            <div className="flex flex-col gap-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-[12px] bg-[var(--color-surface-alt)] animate-pulse" />
              ))}
            </div>
          ) : inProgressProjects.length === 0 ? (
            <div className="py-10 text-center flex flex-col items-center justify-center gap-2">
              <p className="text-[15px] font-semibold text-[var(--color-text)] m-0">
                No active projects yet
              </p>
              <p className="text-[13px] text-[var(--color-text-muted)] m-0">
                Upload a product catalogue PDF in E-commerce Studio to get started.
              </p>
              <Button
                variant="primary"
                size="md"
                className="mt-3"
                onClick={() => navigate('/studio')}
                icon={<Plus className="w-[18px] h-[18px]" />}
              >
                New image set
              </Button>
            </div>
          ) : (
            <div className="flex flex-col divide-y divide-[var(--color-line)]">
              {inProgressProjects.map((project) => {
                const thumb = getProjectThumbnail(project);
                const stage = getProjectStage(project);
                const genCount = Array.isArray(project.generations)
                  ? project.generations.filter((g) => g.imageUrl || g.status === 'done').length
                  : 0;
                const platformLabel =
                  project.platform === 'amazon'
                    ? 'Amazon'
                    : project.platform === 'noon'
                    ? 'Noon'
                    : 'Shopify';

                return (
                  <button
                    type="button"
                    key={project.id}
                    onClick={() => navigate(`/studio?project=${project.id}`)}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-[var(--color-bg)] rounded-[12px] px-2 -mx-2 text-left transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className="w-12 h-12 rounded-[12px] border border-[var(--color-line)] bg-[var(--color-surface-alt)] flex items-center justify-center shrink-0 overflow-hidden">
                        {thumb ? (
                          <img src={thumb} alt={project.product_name} className="w-full h-full object-contain p-1" />
                        ) : (
                          <LinkIcon className="w-5 h-5 text-[var(--color-text-muted)]" aria-hidden="true" />
                        )}
                      </div>
                      <div className="flex flex-col min-w-0 flex-1">
                        <span className="text-[15px] font-semibold text-[var(--color-text)] truncate leading-snug">
                          {project.product_name || 'Untitled Product'}
                        </span>
                        <span className="text-[13px] text-[var(--color-text-muted)] truncate">
                          {project.model_number || 'No SKU'} · {platformLabel} · {genCount} {genCount === 1 ? 'image' : 'images'}
                        </span>
                        {/* 4-segment progress bar: Brief / Generate / Review / Deliver */}
                        <div className="flex items-center gap-1 mt-1.5 max-w-[180px]" aria-label={`Stage ${stage} of 4`}>
                          {[1, 2, 3, 4].map((seg) => (
                            <span
                              key={seg}
                              className="h-1.5 flex-1 rounded-full"
                              style={{
                                backgroundColor:
                                  seg < stage
                                    ? 'var(--color-progress-done)'
                                    : seg === stage
                                    ? 'var(--color-progress-active)'
                                    : 'var(--color-line)',
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0 pl-15 sm:pl-0">
                      <Badge
                        lifecycle={stage >= 4 ? 'approved' : stage === 3 ? 'in_review' : 'draft'}
                        size="sm"
                      />
                      <ArrowRight className="w-4 h-4 text-[var(--color-text-muted)]" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* This week */}
        <section
          aria-labelledby="schedule-heading"
          className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[16px] p-5 flex flex-col gap-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[var(--color-line)]">
            <h2 id="schedule-heading" className="text-[18px] font-heading font-bold text-[var(--color-text)] m-0">
              This week
            </h2>
            <button
              type="button"
              onClick={() => navigate('/calendar')}
              className="text-[13px] font-semibold text-[var(--color-text)] hover:text-[var(--color-primary)] cursor-pointer min-h-[36px] px-2"
            >
              Calendar →
            </button>
          </div>

          <div className="flex flex-col divide-y divide-[var(--color-line)]">
            {scheduledPosts.map((post, idx) => (
              <div key={idx} className="py-3 flex items-center gap-3">
                <div className="w-11 h-11 rounded-[10px] bg-[var(--color-surface-alt)] flex flex-col items-center justify-center shrink-0">
                  <span className="text-[11px] font-semibold text-[var(--color-text-muted)] leading-none">
                    {post.dow}
                  </span>
                  <span className="text-[15px] font-heading font-bold text-[var(--color-text)] leading-tight">
                    {post.day}
                  </span>
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <span className="text-[14px] font-semibold text-[var(--color-text)] truncate">
                    {post.title}
                  </span>
                  <span className="text-[12px] text-[var(--color-text-muted)] truncate">
                    {post.meta}
                  </span>
                </div>
                <Badge variant={post.variant} size="sm">
                  {post.status}
                </Badge>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
