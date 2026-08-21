import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import {
  type ActiveHeroSlide,
  heroCarouselService,
} from '@/services/heroCarousel.service';
import { useLocaleStore } from '@/stores/localeStore';

export function useActiveHeroSlides() {
  const language = useLocaleStore((state) => state.language);

  return useQuery<ActiveHeroSlide[]>({
    queryKey: queryKeys.heroCarousel.active(language),
    queryFn: () => heroCarouselService.getActiveSlides(language),
    staleTime: 1000 * 60 * 5, // 5 minutes fresh
  });
}

export function useRecordHeroEvent() {
  return useMutation({
    mutationFn: ({
      slideId,
      eventType,
      userId,
    }: {
      slideId: string;
      eventType: 'IMPRESSION' | 'CLICK';
      userId?: string | null;
    }) => heroCarouselService.recordEvent(slideId, eventType, userId),
  });
}
