import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Segmented } from '../components/ui/Segmented';
import { ChevronLeft, ChevronRight, Plus, Check, Megaphone, ShoppingCart } from 'lucide-react';

interface CampaignItem {
  id: string;
  name: string;
  startDay: number;
  endDay: number;
  bg: string;
  fg: string;
  skus: string[];
  channels: string[];
  readyCount: number;
  totalCount: number;
  owner: string;
  notes: string;
}

export function CampaignCalendar() {
  const navigate = useNavigate();
  const realToday = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(realToday.getFullYear());
  const [viewMonth, setViewMonth] = useState(realToday.getMonth());
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'list'>('month');
  const [selectedCampaignId, setSelectedCampaignId] = useState('c1');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const monthName = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });
  const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const isCurrentMonth =
    viewYear === realToday.getFullYear() && viewMonth === realToday.getMonth();
  const todayDay = realToday.getDate();

  const campaigns: CampaignItem[] = useMemo(
    () => [
      {
        id: 'c1',
        name: 'Winter & Year-End Offers',
        startDay: Math.max(1, Math.min(totalDays - 10, todayDay - 4)),
        endDay: Math.min(totalDays, todayDay + 9),
        bg: '#C8102E',
        fg: '#FFFFFF',
        skus: ['SF2457AF', 'SF2450AF', 'SF6671HFN'],
        channels: ['Meta (IG, FB & WA)', 'Shopify & Amazon'],
        readyCount: 14,
        totalCount: 18,
        owner: 'Campaign Lead',
        notes: 'Key seasonal launch across marketplace listings and social media feeds.',
      },
      {
        id: 'c2',
        name: 'Kitchen Essentials Refresh',
        startDay: Math.max(1, Math.min(totalDays - 7, todayDay - 1)),
        endDay: Math.min(totalDays, todayDay + 6),
        bg: '#E9C46A',
        fg: '#3B2A05',
        skus: ['SF1869EK', 'SF2457AF'],
        channels: ['BuySanford Shopify', 'Meta Story & Feed'],
        readyCount: 6,
        totalCount: 6,
        owner: 'E-commerce Team',
        notes: 'Updated BuySanford Modern Clean imagery and exact unit dimensions.',
      },
      {
        id: 'c3',
        name: 'Noon & YouTube Spotlight',
        startDay: Math.min(totalDays - 4, todayDay + 3),
        endDay: Math.min(totalDays, todayDay + 10),
        bg: '#175CD3',
        fg: '#FFFFFF',
        skus: ['SF9678HD', 'SF6669MFN'],
        channels: ['YouTube Thumbnails & Shorts', 'Noon UAE'],
        readyCount: 4,
        totalCount: 12,
        owner: 'Social Media Team',
        notes: 'Bilingual A+ banners and vertical 9:16 video covers.',
      },
    ],
    [todayDay, totalDays]
  );

  const activeCampaign = campaigns.find((c) => c.id === selectedCampaignId) || campaigns[0];
  const leadingBlanks = Array.from({ length: firstWeekday }, (_, i) => i);
  const days = Array.from({ length: totalDays }, (_, i) => i + 1);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const todayPct = isCurrentMonth
    ? Math.max(4, Math.min(96, ((todayDay - 0.5) / totalDays) * 100))
    : null;

  return (
    <div className="min-h-full flex flex-col bg-[var(--color-bg)] text-[var(--color-text)] p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full gap-6">
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 py-2.5 px-4 rounded-[12px] shadow-lg bg-[var(--color-ok-bg)] text-[var(--color-ok-text)] border border-[var(--color-ok-text)]/20 text-[13px] font-semibold flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex flex-col gap-0.5">
            <h1 className="text-[28px] sm:text-[32px] font-heading font-bold text-[var(--color-text)] m-0 leading-tight">
              Campaign Calendar
            </h1>
            <span className="text-[13px] text-[var(--color-text-muted)]">
              Today: {realToday.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </span>
          </div>

          <div className="flex items-center gap-1 bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-[12px] px-1.5 py-1">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
              className="w-9 h-9 rounded-[8px] hover:bg-[var(--color-surface-alt)] flex items-center justify-center text-[var(--color-text)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[13px] font-semibold text-[var(--color-text)] px-3 min-w-[130px] text-center">
              {monthName}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
              className="w-9 h-9 rounded-[8px] hover:bg-[var(--color-surface-alt)] flex items-center justify-center text-[var(--color-text)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <Segmented
            size="sm"
            value={viewMode}
            onChange={(val) => setViewMode(val as 'month' | 'week' | 'list')}
            options={[
              { value: 'month', label: 'Month' },
              { value: 'week', label: 'Week' },
              { value: 'list', label: 'List' },
            ]}
          />
          <Button
            variant="primary"
            size="md"
            icon={<Plus className="w-[18px] h-[18px]" />}
            onClick={() => showToast('Open Social or E-commerce Studio to schedule campaign assets.')}
          >
            New campaign
          </Button>
        </div>
      </div>

      {/* Timeline Banner (Crimson / Gold / Blue — AA contrast) */}
      <section aria-label="Campaign timeline" className="bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[16px] p-5 flex flex-col gap-3">
        <div className="flex justify-between text-[12px] font-semibold text-[var(--color-text-muted)]">
          <span>1 {monthName.split(' ')[0]}</span>
          {isCurrentMonth && (
            <span className="text-[var(--color-primary)]">
              {todayDay} {monthName.split(' ')[0]} (Today)
            </span>
          )}
          <span>{totalDays} {monthName.split(' ')[0]}</span>
        </div>

        <div className="relative rounded-[12px] bg-[var(--color-surface-alt)] border border-[var(--color-line)] p-3 flex flex-col gap-2 overflow-hidden">
          {todayPct !== null && (
            <div
              aria-hidden="true"
              className="absolute top-0 bottom-0 w-0.5 bg-[var(--color-primary)] z-10"
              style={{ left: `${todayPct}%` }}
            />
          )}

          {campaigns.map((c) => {
            const leftPct = ((c.startDay - 1) / totalDays) * 100;
            const widthPct = Math.max(18, ((c.endDay - c.startDay + 1) / totalDays) * 100);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCampaignId(c.id)}
                className="relative h-8 rounded-[8px] text-[12px] font-semibold px-3 flex items-center text-left cursor-pointer hover:opacity-95 transition-opacity min-h-[32px]"
                style={{
                  backgroundColor: c.bg,
                  color: c.fg,
                  marginLeft: `${Math.min(leftPct, 100 - widthPct)}%`,
                  width: `${Math.min(widthPct, 100)}%`,
                }}
              >
                <span className="truncate">
                  {c.name} ({c.readyCount}/{c.totalCount})
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: Grid + Detail Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          aria-label="Month grid"
          className="lg:col-span-8 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[16px] overflow-x-auto"
        >
          {viewMode === 'list' ? (
            <div className="divide-y divide-[var(--color-line)]">
              {campaigns.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCampaignId(c.id)}
                  className="w-full p-4 flex items-center justify-between gap-4 hover:bg-[var(--color-bg)] text-left cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: c.bg }} />
                    <div className="min-w-0">
                      <span className="text-[14px] font-semibold text-[var(--color-text)] block truncate">
                        {c.name}
                      </span>
                      <span className="text-[12px] text-[var(--color-text-muted)]">
                        Day {c.startDay}–{c.endDay} {monthName.split(' ')[0]} · {c.channels.join(', ')}
                      </span>
                    </div>
                  </div>
                  <Badge variant={c.readyCount === c.totalCount ? 'ok' : 'warn'} size="sm">
                    {c.readyCount}/{c.totalCount} ready
                  </Badge>
                </button>
              ))}
            </div>
          ) : (
            <div className="min-w-[600px]">
              <div className="grid grid-cols-7 border-b border-[var(--color-line)] bg-[var(--color-surface-alt)] text-center text-[12px] font-semibold text-[var(--color-text-muted)] py-2.5">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {leadingBlanks.map((b) => (
                  <div
                    key={`blank-${b}`}
                    className="min-h-[88px] border-r border-b border-[var(--color-line)] bg-[var(--color-bg)]/60"
                  />
                ))}
                {days.map((day) => {
                  const isToday = isCurrentMonth && day === todayDay;
                  const starting = campaigns.filter((c) => c.startDay === day);
                  return (
                    <div
                      key={day}
                      className={`min-h-[88px] p-2 border-r border-b border-[var(--color-line)] flex flex-col gap-1 ${
                        isToday ? 'bg-[var(--color-primary-tint)]/50' : ''
                      }`}
                    >
                      <span
                        className={`text-[12px] w-6 h-6 rounded-full flex items-center justify-center ${
                          isToday
                            ? 'bg-[var(--color-primary)] text-white font-bold'
                            : 'text-[var(--color-text)] font-medium'
                        }`}
                      >
                        {day}
                      </span>
                      {starting.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedCampaignId(c.id)}
                          className="text-[11px] font-semibold px-1.5 py-0.5 rounded-[6px] truncate text-left cursor-pointer"
                          style={{ backgroundColor: c.bg, color: c.fg }}
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Campaign Details Drawer */}
        <aside className="lg:col-span-4 bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[16px] p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--color-line)]">
            <div className="flex flex-col gap-1 min-w-0">
              <span className="text-[12px] font-semibold text-[var(--color-text-muted)]">
                Selected campaign
              </span>
              <h2 className="text-[18px] font-heading font-bold text-[var(--color-text)] m-0 leading-snug">
                {activeCampaign.name}
              </h2>
            </div>
            <Badge
              variant={activeCampaign.readyCount === activeCampaign.totalCount ? 'ok' : 'scheduled'}
              size="sm"
            >
              {activeCampaign.readyCount}/{activeCampaign.totalCount}
            </Badge>
          </div>

          <p className="text-[13px] text-[var(--color-text-muted)] m-0 leading-relaxed">
            {activeCampaign.notes}
          </p>

          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wide">
              SKUs
            </span>
            <div className="flex flex-wrap gap-1.5">
              {activeCampaign.skus.map((sku) => (
                <Badge key={sku} variant="neutral" size="sm">
                  {sku}
                </Badge>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-[var(--color-text-muted)] uppercase tracking-wide">
              Channels
            </span>
            <ul className="m-0 pl-4 text-[13px] text-[var(--color-text)] flex flex-col gap-1">
              {activeCampaign.channels.map((ch) => (
                <li key={ch}>{ch}</li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t border-[var(--color-line)]">
            <Button
              variant="secondary"
              fullWidth
              icon={<ShoppingCart className="w-4 h-4" />}
              onClick={() => navigate('/studio')}
            >
              Open E-commerce Studio
            </Button>
            <Button
              variant="accent"
              fullWidth
              icon={<Megaphone className="w-4 h-4" />}
              onClick={() => navigate('/studio/social')}
            >
              Open Social Media Studio
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
