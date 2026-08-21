import {
  Archive,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Calendar,
  Clock,
  Copy,
  Edit,
  Eye,
  Globe,
  GripVertical,
  Image as ImageIcon,
  Layers,
  MousePointerClick,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { HeroSlideFormModal } from '@/components/hero-carousel/HeroSlideFormModal';
import { HeroSlidePreviewModal } from '@/components/hero-carousel/HeroSlidePreviewModal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Input } from '@/components/ui/input';
import { LoadingState } from '@/components/ui/loading-state';
import { StatCard } from '@/components/ui/stat-card';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/toast';
import {
  useCreateHeroSlide,
  useDeleteHeroSlide,
  useHeroCarouselStats,
  useHeroSlides,
  useReorderHeroSlides,
  useUpdateHeroSlideStatus,
} from '@/features/hero-carousel/useHeroCarousel';
import type {
  HeroSlide,
  HeroSlideFilters,
  HeroSlideStatusEnum,
} from '@/types/hero-carousel';
import { formatDate } from '@/utils/date';

export function HeroCarouselPage() {
  const { t } = useTranslation();

  // Filters state
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<HeroSlideStatusEnum | 'ALL'>('ALL');

  // Modals state
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState<HeroSlide | null>(null);
  const [previewSlide, setPreviewSlide] = useState<HeroSlide | null>(null);
  const [deleteConfirmSlide, setDeleteConfirmSlide] = useState<HeroSlide | null>(null);

  // Queries & Mutations
  const filters: HeroSlideFilters = useMemo(
    () => ({ search, status: statusFilter }),
    [search, statusFilter],
  );

  const { data: slides, isLoading, isError, refetch } = useHeroSlides(filters);
  const { data: stats } = useHeroCarouselStats();
  const updateStatusMutation = useUpdateHeroSlideStatus();
  const reorderMutation = useReorderHeroSlides();
  const deleteMutation = useDeleteHeroSlide();
  const createMutation = useCreateHeroSlide();

  const handleToggleStatus = (slide: HeroSlide) => {
    const newStatus: HeroSlideStatusEnum =
      slide.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';

    updateStatusMutation.mutate(
      { id: slide.id, status: newStatus },
      {
        onSuccess: () => {
          toast.success(
            'Status Updated',
            `Slide is now ${newStatus === 'ACTIVE' ? 'Live' : 'Hidden'}.`,
          );
        },
      },
    );
  };

  const handleMoveOrder = (index: number, direction: 'up' | 'down') => {
    if (!slides) return;
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= slides.length) return;

    const reordered = [...slides];
    const temp = reordered[index];
    reordered[index] = reordered[targetIndex];
    reordered[targetIndex] = temp;

    const ids = reordered.map((s) => s.id);
    reorderMutation.mutate(ids, {
      onSuccess: () => {
        toast.success('Reordered', 'Carousel slide order updated.');
      },
    });
  };

  const handleDuplicate = (slide: HeroSlide) => {
    const { id, created_at, updated_at, impressions_count, clicks_count, ...rest } =
      slide;

    createMutation.mutate(
      {
        ...rest,
        title_en: `${slide.title_en} (Copy)`,
        title_ar: `${slide.title_ar} (نسخة)`,
        status: 'DRAFT',
        display_order: (slides?.length ?? 0) + 1,
      },
      {
        onSuccess: () => {
          toast.success('Duplicated', 'Slide duplicated as draft.');
        },
      },
    );
  };

  const handleDelete = (force = false) => {
    if (!deleteConfirmSlide) return;
    deleteMutation.mutate(
      { id: deleteConfirmSlide.id, forceDelete: force },
      {
        onSuccess: () => {
          toast.success('Removed', 'Slide archived / removed.');
          setDeleteConfirmSlide(null);
        },
      },
    );
  };

  const getStatusBadge = (status: HeroSlideStatusEnum) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge variant="success">Active</Badge>;
      case 'SCHEDULED':
        return <Badge variant="warning">Scheduled</Badge>;
      case 'DRAFT':
        return <Badge variant="neutral">Draft</Badge>;
      case 'INACTIVE':
        return <Badge variant="outline">Inactive</Badge>;
      case 'EXPIRED':
        return <Badge variant="error">Expired</Badge>;
      default:
        return <Badge variant="neutral">{status}</Badge>;
    }
  };

  return (
    <div className="flex flex-col gap-6 p-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Hero Carousel Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Author, schedule, localize, and monitor high-conversion promotional slides for the Customer App.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingSlide(null);
            setFormModalOpen(true);
          }}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Create Slide
        </Button>
      </div>

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4 lg:grid-cols-7">
        <StatCard
          label="Total Slides"
          value={stats?.totalSlides ?? 0}
          icon={Layers}
        />
        <StatCard
          label="Active Live"
          value={stats?.activeSlides ?? 0}
          icon={Sparkles}
          variant="success"
        />
        <StatCard
          label="Scheduled"
          value={stats?.scheduledSlides ?? 0}
          icon={Calendar}
          variant="warning"
        />
        <StatCard
          label="Drafts"
          value={stats?.draftSlides ?? 0}
          icon={Clock}
        />
        <StatCard
          label="Total Views"
          value={(stats?.totalImpressions ?? 0).toLocaleString()}
          icon={Eye}
        />
        <StatCard
          label="Total Clicks"
          value={(stats?.totalClicks ?? 0).toLocaleString()}
          icon={MousePointerClick}
        />
        <StatCard
          label="Average CTR"
          value={`${stats?.averageCtr ?? 0}%`}
          icon={BarChart3}
        />
      </div>

      {/* Filters Bar */}
      <Card className="flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search slides by title in English or Arabic..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* Status Tabs */}
          <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
            {(['ALL', 'ACTIVE', 'SCHEDULED', 'DRAFT', 'INACTIVE', 'EXPIRED'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                    statusFilter === st
                      ? 'bg-card text-primary shadow-xs'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {st === 'ALL' ? 'All' : st.charAt(0) + st.slice(1).toLowerCase()}
                </button>
              ),
            )}
          </div>
        </div>
      </Card>

      {/* Slide Table / List */}
      {isLoading ? (
        <LoadingState message="Loading hero carousel slides..." />
      ) : isError ? (
        <ErrorState message="Failed to load hero slides." onRetry={refetch} />
      ) : !slides || slides.length === 0 ? (
        <EmptyState
          title="No Hero Carousel Slides Found"
          description="Create your first promotional carousel banner to engage car buyers on the Customer App home screen."
          actionLabel="Create Slide"
          onAction={() => {
            setEditingSlide(null);
            setFormModalOpen(true);
          }}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {slides.map((slide, index) => {
            const ctr =
              slide.impressions_count > 0
                ? ((slide.clicks_count / slide.impressions_count) * 100).toFixed(1)
                : '0.0';

            return (
              <Card
                key={slide.id}
                className="flex flex-col items-start justify-between gap-4 p-4 transition hover:border-primary/40 md:flex-row md:items-center"
              >
                {/* Reorder and Thumbnail */}
                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => handleMoveOrder(index, 'up')}
                      className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30"
                      title="Move Up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-xs font-bold text-muted-foreground">
                      #{slide.display_order}
                    </span>
                    <button
                      type="button"
                      disabled={index === slides.length - 1}
                      onClick={() => handleMoveOrder(index, 'down')}
                      className="rounded p-1 text-muted-foreground hover:bg-muted disabled:opacity-30"
                      title="Move Down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Thumbnail */}
                  <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-xl border border-border bg-neutral-900">
                    <img
                      src={slide.image_url}
                      alt={slide.title_en}
                      className="h-full w-full object-cover"
                    />
                    {slide.mobile_image_url && (
                      <div className="absolute bottom-1 right-1 rounded bg-black/70 px-1 py-0.5 text-[9px] font-bold text-white">
                        +Mobile
                      </div>
                    )}
                  </div>

                  {/* Titles & Info */}
                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-foreground">{slide.title_en}</span>
                      <span className="text-xs text-muted-foreground" dir="rtl">
                        ({slide.title_ar})
                      </span>
                    </div>

                    {slide.subtitle_en && (
                      <span className="text-xs font-medium text-amber-500">
                        {slide.subtitle_en}
                      </span>
                    )}

                    <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Globe className="h-3 w-3" />
                        {slide.title_ku ? 'EN • AR • KU' : 'EN • AR'}
                      </span>

                      {slide.start_at && (
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {formatDate(slide.start_at)}
                          {slide.end_at ? ` → ${formatDate(slide.end_at)}` : ''}
                        </span>
                      )}

                      <span>Action: <strong className="text-foreground">{slide.button_action}</strong></span>
                    </div>
                  </div>
                </div>

                {/* Right: Metrics, Status Toggle, & Actions */}
                <div className="flex w-full flex-wrap items-center justify-between gap-4 md:w-auto md:justify-end">
                  {/* Performance Metrics Pills */}
                  <div className="flex items-center gap-3 rounded-xl bg-muted/50 px-3 py-1.5 border border-border/60">
                    <div className="flex flex-col items-center">
                      <span className="text-[10px] uppercase text-muted-foreground">Views</span>
                      <span className="text-xs font-bold">{slide.impressions_count.toLocaleString()}</span>
                    </div>
                    <div className="h-5 w-[1px] bg-border" />
                    <div className="flex flex-col items-center">
                      <span className="text-[10px] uppercase text-muted-foreground">Clicks</span>
                      <span className="text-xs font-bold">{slide.clicks_count.toLocaleString()}</span>
                    </div>
                    <div className="h-5 w-[1px] bg-border" />
                    <div className="flex flex-col items-center">
                      <span className="text-[10px] uppercase text-muted-foreground">CTR</span>
                      <span className="text-xs font-bold text-primary">{ctr}%</span>
                    </div>
                  </div>

                  {/* Status & Quick Toggle */}
                  <div className="flex items-center gap-2">
                    {getStatusBadge(slide.status)}
                    <Switch
                      checked={slide.status === 'ACTIVE'}
                      onCheckedChange={() => handleToggleStatus(slide)}
                      aria-label="Toggle Active"
                    />
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setPreviewSlide(slide)}
                      title="Live Preview"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditingSlide(slide);
                        setFormModalOpen(true);
                      }}
                      title="Edit"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDuplicate(slide)}
                      title="Duplicate"
                    >
                      <Copy className="h-4 w-4" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteConfirmSlide(slide)}
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Form Modal */}
      {formModalOpen && (
        <HeroSlideFormModal
          isOpen={formModalOpen}
          onClose={() => {
            setFormModalOpen(false);
            setEditingSlide(null);
          }}
          slide={editingSlide}
        />
      )}

      {/* Preview Modal */}
      {previewSlide && (
        <HeroSlidePreviewModal
          isOpen={Boolean(previewSlide)}
          onClose={() => setPreviewSlide(null)}
          slide={previewSlide}
        />
      )}

      {/* Delete / Archive Confirmation Dialog */}
      {deleteConfirmSlide && (
        <Dialog
          isOpen={Boolean(deleteConfirmSlide)}
          onClose={() => setDeleteConfirmSlide(null)}
          title="Delete or Archive Hero Slide"
          size="md"
        >
          <div className="flex flex-col gap-4">
            <p className="text-sm text-foreground">
              Are you sure you want to remove the slide{' '}
              <strong>"{deleteConfirmSlide.title_en}"</strong>?
            </p>

            <div className="rounded-xl bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-400">
              <strong>Delete Protection:</strong> If this slide has past impression and click history, it is recommended to archive it to retain analytics integrity.
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setDeleteConfirmSlide(null)}>
                Cancel
              </Button>
              <Button
                variant="outline"
                onClick={() => handleDelete(false)}
                className="text-amber-600 border-amber-500/30 hover:bg-amber-500/10"
              >
                Archive (Set Inactive)
              </Button>
              <Button
                variant="destructive"
                onClick={() => handleDelete(true)}
              >
                Permanently Delete
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}
