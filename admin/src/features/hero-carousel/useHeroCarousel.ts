import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import {
  heroCarouselService,
  type TargetEntityOption,
} from '@/services/hero-carousel.service';
import type {
  HeroButtonActionEnum,
  HeroCarouselStats,
  HeroSlide,
  HeroSlideFilters,
  HeroSlideInsert,
  HeroSlideStatusEnum,
  HeroSlideUpdate,
} from '@/types/hero-carousel';

export function useHeroSlides(filters?: HeroSlideFilters) {
  return useQuery<HeroSlide[]>({
    queryKey: queryKeys.heroCarousel.list(filters),
    queryFn: () => heroCarouselService.listHeroSlides(filters),
  });
}

export function useHeroSlide(id?: string) {
  return useQuery<HeroSlide>({
    queryKey: queryKeys.heroCarousel.detail(id ?? ''),
    queryFn: () => heroCarouselService.getHeroSlide(id!),
    enabled: Boolean(id),
  });
}

export function useHeroCarouselStats() {
  return useQuery<HeroCarouselStats>({
    queryKey: queryKeys.heroCarousel.stats(),
    queryFn: () => heroCarouselService.getHeroCarouselStats(),
  });
}

export function useTargetEntities(action: HeroButtonActionEnum, query = '') {
  return useQuery<TargetEntityOption[]>({
    queryKey: queryKeys.heroCarousel.targetEntities(action, query),
    queryFn: () => heroCarouselService.searchTargetEntities(action, query),
    enabled: action !== 'NONE' && action !== 'OPEN_URL' && action !== 'VIEW_SEARCH',
  });
}

export function useCreateHeroSlide() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: HeroSlideInsert) => heroCarouselService.createHeroSlide(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.heroCarousel.all() });
    },
  });
}

export function useUpdateHeroSlide() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: HeroSlideUpdate }) =>
      heroCarouselService.updateHeroSlide(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.heroCarousel.all() });
    },
  });
}

export function useUpdateHeroSlideStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: HeroSlideStatusEnum }) =>
      heroCarouselService.updateHeroSlideStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.heroCarousel.all() });
    },
  });
}

export function useReorderHeroSlides() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (slideIds: string[]) => heroCarouselService.reorderHeroSlides(slideIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.heroCarousel.all() });
    },
  });
}

export function useDeleteHeroSlide() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, forceDelete }: { id: string; forceDelete?: boolean }) =>
      heroCarouselService.deleteHeroSlide(id, forceDelete),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.heroCarousel.all() });
    },
  });
}

export function useUploadHeroImage() {
  return useMutation({
    mutationFn: ({ file, folder }: { file: File; folder?: 'desktop' | 'mobile' }) =>
      heroCarouselService.uploadHeroImage(file, folder),
  });
}
