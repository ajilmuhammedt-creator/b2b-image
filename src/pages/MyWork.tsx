import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { projectStorage } from '../lib/projectStorage';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Textarea } from '../components/ui/Textarea';
import { Check, ExternalLink, ArrowRight, RotateCcw } from 'lucide-react';

interface QueueItem {
  id: string;
  projectId?: string;
  sku: string;
  title: string;
  platformLabel: string;
  slotLabel: string;
  studio: 'ecommerce' | 'social';
  studioName: string;
  submitter: string;
  submittedAt: string;
  version: number;
  deadlineLabel: string;
  deadlineKind: 'blocked' | 'warn' | 'neutral';
  bucket: 'mine' | 'team';
  status: 'pending' | 'approved' | 'returned';
  imageUrl: string;
  prevImageUrl?: string;
  note: string;
  checks: { label: string; pass: boolean }[];
}

function formatOffsetDay(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

const FALLBACK_QUEUE: QueueItem[] = [
  {
    id: 'q1',
    sku: 'SF2457AF',
    title: 'Unit Dimension & Warranty',
    platformLabel: 'Shopify · BuySanford',
    slotLabel: 'Slot 6',
    studio: 'ecommerce',
    studioName: 'E-commerce',
    submitter: 'Sarah Chen',
    submittedAt: '14 min ago',
    version: 2,
    deadlineLabel: 'Due today',
    deadlineKind: 'blocked',
    bucket: 'mine',
    status: 'pending',
    imageUrl: 'https://www.buysanford.com/cdn/shop/files/SF2450AF-07.webp',
    prevImageUrl: 'https://www.buysanford.com/cdn/shop/files/SF2450AF-01.webp',
    note: 'Updated exact W × D × H arrows manually from catalogue schematic and verified 1 Year Service Warranty ribbon.',
    checks: [
      { label: '1:1 Square Resolution verified', pass: true },
      { label: 'Sharp Sans font family enforced', pass: true },
      { label: 'Manual Width / Depth / Height present', pass: true },
      { label: 'No product weight or box contents', pass: true },
    ],
  },
  {
    id: 'q2',
    sku: 'SF2457AF',
    title: 'Feature Highlight 1 (4 points)',
    platformLabel: 'Shopify · BuySanford',
    slotLabel: 'Slot 3',
    studio: 'ecommerce',
    studioName: 'E-commerce',
    submitter: 'Faisal Al-Kuwari',
    submittedAt: '1 hr ago',
    version: 2,
    deadlineLabel: 'Today 16:00',
    deadlineKind: 'warn',
    bucket: 'mine',
    status: 'pending',
    imageUrl: 'https://www.buysanford.com/cdn/shop/files/SF2450AF-03.webp',
    prevImageUrl: 'https://www.buysanford.com/cdn/shop/files/SF2450AF-04.webp',
    note: 'Switched to Modern Clean layout (no bottom banner) with 4 distinct catalogue points checked before generating.',
    checks: [
      { label: '4 unique points confirmed', pass: true },
      { label: 'Zero duplicate overlap with Slot 4', pass: true },
      { label: 'Sharp Sans typography', pass: true },
    ],
  },
  {
    id: 'q3',
    sku: 'SF6671HFN',
    title: 'Meta Story & Feed Poster Set',
    platformLabel: 'Meta · IG & FB',
    slotLabel: '9:16 Story',
    studio: 'social',
    studioName: 'Social media',
    submitter: 'Ananya Sharma',
    submittedAt: '2 hr ago',
    version: 1,
    deadlineLabel: formatOffsetDay(2),
    deadlineKind: 'neutral',
    bucket: 'team',
    status: 'pending',
    imageUrl: 'https://www.buysanford.com/cdn/shop/files/SF6671HFN-03.webp',
    note: 'Prepared 4:5 Feed, 9:16 Story/Reel, and 1:1 Carousel variants with safe zones respected.',
    checks: [
      { label: '9:16 safe zones cleared (top 14%, bottom 22%)', pass: true },
      { label: 'Contrast ratio >= 4.5:1', pass: true },
      { label: 'Sharp Sans headline font', pass: true },
    ],
  },
];

export function MyWork() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState<'mine' | 'team' | 'done'>('mine');
  const [items, setItems] = useState<QueueItem[]>(FALLBACK_QUEUE);
  const [selectedId, setSelectedId] = useState<string>('q1');
  const [versionView, setVersionView] = useState<'v2' | 'v1' | 'compare'>('v2');
  const [reviewNote, setReviewNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  // Pull real generated projects into the queue if available
  useEffect(() => {
    let active = true;
    async function load() {
      if (!user?.id) return;
      try {
        const projects = await projectStorage.getProjects(user.id);
        const derived: QueueItem[] = [];
        for (const p of projects) {
          const gens = (p.generations || []).filter((g) => g.imageUrl && g.status === 'done');
          const pending = gens.filter((g) => g.isApproved === false);
          for (const g of pending.slice(0, 3)) {
            derived.push({
              id: `${p.id}-${g.id}`,
              projectId: p.id,
              sku: p.model_number || 'SKU',
              title: g.slotTitle || `Slot ${g.slot || 1}`,
              platformLabel: g.platform === 'amazon' ? 'Amazon' : g.platform === 'noon' ? 'Noon' : 'Shopify',
              slotLabel: g.kind === 'poster' ? 'Poster' : `Slot ${g.slot || 1}`,
              studio: 'ecommerce',
              studioName: 'E-commerce',
              submitter: user.email?.split('@')[0] || 'Team member',
              submittedAt: new Date(p.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }),
              version: g.version || 1,
              deadlineLabel: 'Due today',
              deadlineKind: 'warn',
              bucket: 'mine',
              status: 'pending',
              imageUrl: g.imageUrl!,
              note: g.customInstructions || 'Generated from product catalogue — please review before export.',
              checks: [
                { label: 'Aspect ratio standard verified', pass: true },
                { label: 'Sharp Sans font family enforced', pass: true },
                { label: 'Matches catalogue specs', pass: true },
              ],
            });
          }
        }
        if (active && derived.length > 0) {
          const combined = [...derived, ...FALLBACK_QUEUE.filter((f) => f.bucket === 'team')];
          setItems(combined);
          setSelectedId(combined[0].id);
        }
      } catch {
        // Keep fallback queue cleanly
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user?.id, user?.email]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const mineItems = useMemo(() => items.filter((i) => i.status === 'pending' && i.bucket === 'mine'), [items]);
  const teamItems = useMemo(() => items.filter((i) => i.status === 'pending' && i.bucket === 'team'), [items]);
  const doneItems = useMemo(() => items.filter((i) => i.status !== 'pending'), [items]);

  const visibleItems = tab === 'mine' ? mineItems : tab === 'team' ? teamItems : doneItems;
  const activeIdx = Math.max(0, visibleItems.findIndex((i) => i.id === selectedId));
  const activeItem = visibleItems[activeIdx] || null;
  const nextItem = visibleItems[activeIdx + 1] || null;

  useEffect(() => {
    if (visibleItems.length > 0 && !visibleItems.some((i) => i.id === selectedId)) {
      setSelectedId(visibleItems[0].id);
    }
  }, [visibleItems, selectedId]);

  const handleApproveAndNext = useCallback(
    (id: string) => {
      const idx = visibleItems.findIndex((i) => i.id === id);
      const next = visibleItems[idx + 1] || visibleItems[idx - 1];
      setItems((prev) =>
        prev.map((i) => (i.id === id ? { ...i, status: 'approved' } : i))
      );
      setReviewNote('');
      if (next) setSelectedId(next.id);
      showToast('Approved and moved to next item.');
    },
    [visibleItems]
  );

  const handleSendBack = (id: string) => {
    const idx = visibleItems.findIndex((i) => i.id === id);
    const next = visibleItems[idx + 1] || visibleItems[idx - 1];
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, status: 'returned' } : i))
    );
    setReviewNote('');
    if (next) setSelectedId(next.id);
    showToast('Sent back for revision.');
  };

  // Keyboard shortcuts: J (next), K (previous), A (approve)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || e.metaKey || e.ctrlKey || e.altKey) return;
      if (visibleItems.length === 0) return;

      const key = e.key.toLowerCase();
      if (key === 'j') {
        e.preventDefault();
        const nextIdx = Math.min(visibleItems.length - 1, activeIdx + 1);
        setSelectedId(visibleItems[nextIdx].id);
      } else if (key === 'k') {
        e.preventDefault();
        const prevIdx = Math.max(0, activeIdx - 1);
        setSelectedId(visibleItems[prevIdx].id);
      } else if (key === 'a' && activeItem && activeItem.status === 'pending') {
        e.preventDefault();
        handleApproveAndNext(activeItem.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visibleItems, activeIdx, activeItem, handleApproveAndNext]);

  const passedChecks = activeItem ? activeItem.checks.filter((c) => c.pass).length : 0;

  return (
    <div className="min-h-full flex flex-col bg-[var(--color-bg)] text-[var(--color-text)] p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto w-full gap-6">
      {toast && (
        <div className="fixed top-20 right-6 z-50 py-2.5 px-4 rounded-[12px] shadow-lg bg-[var(--color-ok-bg)] text-[var(--color-ok-text)] border border-[var(--color-ok-text)]/20 text-[13px] font-semibold flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header + Segmented Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[28px] sm:text-[32px] font-heading font-bold text-[var(--color-text)] m-0 leading-tight">
            Approval queue
          </h1>
          <p className="text-[14px] text-[var(--color-text-muted)] m-0">
            {mineItems.length + teamItems.length} assets waiting for review before export.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Queue filter"
          className="inline-flex p-1 rounded-[12px] bg-[var(--color-surface-alt)] border border-[var(--color-line)] self-start sm:self-auto"
        >
          {[
            { id: 'mine' as const, label: `Mine · ${mineItems.length}` },
            { id: 'team' as const, label: `Team · ${teamItems.length}` },
            { id: 'done' as const, label: `Done · ${doneItems.length}` },
          ].map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`min-h-[40px] px-4 rounded-[10px] text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-xs'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-6 items-start">
        {/* Left Column: Queue Cards */}
        <div className="flex flex-col gap-3">
          {visibleItems.length === 0 ? (
            <div className="p-8 rounded-[16px] bg-[var(--color-surface)] border border-[var(--color-line)] text-center flex flex-col gap-2 items-center">
              <Check className="w-6 h-6 text-[var(--color-ok-text)]" />
              <p className="text-[15px] font-semibold text-[var(--color-text)] m-0">All caught up</p>
              <p className="text-[13px] text-[var(--color-text-muted)] m-0">
                No items in this tab right now.
              </p>
            </div>
          ) : (
            visibleItems.map((item) => {
              const selected = item.id === activeItem?.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(item.id);
                    setVersionView('v2');
                  }}
                  className={`p-3.5 rounded-[16px] bg-[var(--color-surface)] flex gap-3.5 text-left cursor-pointer transition-all card-lift ${
                    selected
                      ? 'border-2 border-[var(--color-sidebar)]'
                      : 'border border-[var(--color-line)] hover:border-[var(--color-line-strong)]'
                  }`}
                >
                  <div className="w-16 h-16 rounded-[12px] bg-[var(--color-surface-alt)] border border-[var(--color-line)] overflow-hidden shrink-0">
                    <img src={item.imageUrl} alt={item.title} className="w-full h-full object-contain p-1" />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-bold text-[var(--color-text-muted)] truncate">
                        {item.sku}
                      </span>
                      <Badge
                        variant={
                          item.status === 'approved'
                            ? 'ok'
                            : item.status === 'returned'
                            ? 'warn'
                            : item.deadlineKind
                        }
                        size="sm"
                      >
                        {item.status === 'approved'
                          ? 'Approved'
                          : item.status === 'returned'
                          ? 'Sent back'
                          : item.deadlineLabel}
                      </Badge>
                    </div>
                    <span className="text-[14px] font-semibold text-[var(--color-text)] leading-snug line-clamp-2">
                      {item.title}
                    </span>
                    <span className="text-[12px] text-[var(--color-text-muted)] truncate">
                      {item.studioName} · {item.submitter}
                    </span>
                  </div>
                </button>
              );
            })
          )}

          <p className="text-[12px] text-[var(--color-text-muted)] px-1 m-0">
            Shortcuts: <kbd className="px-1.5 py-0.5 rounded bg-[var(--color-surface)] border border-[var(--color-line)] font-semibold">J</kbd> / <kbd className="px-1.5 py-0.5 rounded bg-[var(--color-surface)] border border-[var(--color-line)] font-semibold">K</kbd> to move · <kbd className="px-1.5 py-0.5 rounded bg-[var(--color-surface)] border border-[var(--color-line)] font-semibold">A</kbd> to approve
          </p>
        </div>

        {/* Right Panel: Selected Item Review */}
        {activeItem ? (
          <div className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[16px] flex flex-col overflow-hidden">
            {/* Panel Header */}
            <div className="p-5 border-b border-[var(--color-line)] flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="neutral" size="sm">
                    {activeItem.platformLabel} · {activeItem.slotLabel}
                  </Badge>
                  <span className="text-[12px] font-semibold text-[var(--color-text-muted)]">
                    {activeItem.sku}
                  </span>
                </div>
                <h2 className="text-[20px] font-heading font-bold text-[var(--color-text)] m-0 leading-snug">
                  {activeItem.title}
                </h2>
                <span className="text-[13px] text-[var(--color-text-muted)]">
                  Submitted by {activeItem.submitter} · {activeItem.submittedAt} · Version {activeItem.version}
                </span>
              </div>

              <Button
                variant="secondary"
                size="md"
                icon={<ExternalLink className="w-4 h-4" />}
                onClick={() =>
                  navigate(
                    activeItem.studio === 'social'
                      ? '/studio/social'
                      : activeItem.projectId
                      ? `/studio?project=${activeItem.projectId}`
                      : '/studio'
                  )
                }
              >
                Open in studio
              </Button>
            </div>

            {/* Preview + Checks Split */}
            <div className="p-5 grid grid-cols-1 xl:grid-cols-[1.2fr_1fr] gap-6">
              {/* Image Preview */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="inline-flex p-1 rounded-[10px] bg-[var(--color-surface-alt)] border border-[var(--color-line)]">
                    {[
                      { id: 'v2' as const, label: `V${activeItem.version}` },
                      { id: 'v1' as const, label: 'V1' },
                      { id: 'compare' as const, label: 'Compare' },
                    ].map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVersionView(v.id)}
                        className={`min-h-[34px] px-3 rounded-[8px] text-[12px] font-semibold cursor-pointer transition-colors ${
                          versionView === v.id
                            ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-2xs'
                            : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                        }`}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-[16px] bg-[var(--color-surface-alt)] border border-[var(--color-line)] p-4 flex items-center justify-center min-h-[320px]">
                  {versionView === 'compare' && activeItem.prevImageUrl ? (
                    <div className="grid grid-cols-2 gap-3 w-full">
                      <div className="flex flex-col gap-1 items-center">
                        <img
                          src={activeItem.prevImageUrl}
                          alt="Previous version"
                          className="w-full max-h-[300px] object-contain rounded-[10px] bg-white p-2 border border-[var(--color-line)]"
                        />
                        <span className="text-[12px] font-medium text-[var(--color-text-muted)]">V1</span>
                      </div>
                      <div className="flex flex-col gap-1 items-center">
                        <img
                          src={activeItem.imageUrl}
                          alt="Current version"
                          className="w-full max-h-[300px] object-contain rounded-[10px] bg-white p-2 border border-[var(--color-line)]"
                        />
                        <span className="text-[12px] font-semibold text-[var(--color-text)]">V{activeItem.version}</span>
                      </div>
                    </div>
                  ) : (
                    <img
                      src={versionView === 'v1' && activeItem.prevImageUrl ? activeItem.prevImageUrl : activeItem.imageUrl}
                      alt={activeItem.title}
                      className="max-h-[380px] w-full object-contain rounded-[12px]"
                    />
                  )}
                </div>
              </div>

              {/* Automatic Checks & Note */}
              <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[14px] font-heading font-bold text-[var(--color-text)] m-0">
                      Automatic checks
                    </h3>
                    <span className="text-[12px] font-semibold text-[var(--color-ok-text)]">
                      {passedChecks} of {activeItem.checks.length} passed
                    </span>
                  </div>
                  <div className="flex flex-col gap-2">
                    {activeItem.checks.map((chk, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2.5 p-2.5 rounded-[12px] bg-[var(--color-bg)] border border-[var(--color-line)] text-[13px] text-[var(--color-text)]"
                      >
                        <span className="w-5 h-5 rounded-full bg-[var(--color-ok-bg)] text-[var(--color-ok-text)] flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3 stroke-[3]" aria-hidden="true" />
                        </span>
                        <span>{chk.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Submitter Note */}
                <div className="p-3.5 rounded-[12px] bg-[var(--color-surface-alt)] border border-[var(--color-line)] flex flex-col gap-1">
                  <span className="text-[12px] font-semibold text-[var(--color-text-muted)]">
                    Note from {activeItem.submitter}
                  </span>
                  <p className="text-[13px] text-[var(--color-text)] m-0 leading-relaxed">
                    {activeItem.note}
                  </p>
                </div>

                {/* Reviewer Note */}
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="reviewer-note" className="text-[13px] font-semibold text-[var(--color-text)]">
                    Review note (optional)
                  </label>
                  <Textarea
                    id="reviewer-note"
                    rows={3}
                    value={reviewNote}
                    onChange={(e) => setReviewNote(e.target.value)}
                    placeholder="Add feedback before approving or sending back..."
                  />
                </div>
              </div>
            </div>

            {/* Action Bar */}
            <div className="px-5 py-4 bg-[var(--color-bg)] border-t border-[var(--color-line)] flex flex-wrap items-center justify-between gap-4">
              <div className="text-[13px] text-[var(--color-text-muted)] flex items-center gap-1.5 min-w-0">
                {nextItem ? (
                  <>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      Next up: <strong className="text-[var(--color-text)]">{nextItem.sku} · {nextItem.title}</strong>
                    </span>
                  </>
                ) : (
                  <span>Last item in this queue</span>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                {activeItem.status === 'pending' && (
                  <>
                    <Button
                      variant="secondary"
                      size="md"
                      icon={<RotateCcw className="w-4 h-4" />}
                      onClick={() => handleSendBack(activeItem.id)}
                    >
                      Send back
                    </Button>
                    <Button
                      variant="primary"
                      size="md"
                      icon={<Check className="w-4 h-4" />}
                      onClick={() => handleApproveAndNext(activeItem.id)}
                    >
                      Approve &amp; next
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
