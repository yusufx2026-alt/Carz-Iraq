import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { cn } from '@/utils/cn';

const SCREEN_WIDTH = Dimensions.get('window').width;

export interface CarouselProps<T> {
  data: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  keyExtractor: (item: T, index: number) => string;
  /** Milliseconds between auto-advances. 0 or omitted disables autoplay. */
  autoPlayInterval?: number;
  itemWidth?: number;
  className?: string;
}

/**
 * A full-width, swipeable, auto-advancing carousel with pagination dots --
 * the one thing nothing in this app had before (not even a domain-specific
 * one). Built on FlatList's own paging rather than a third-party carousel
 * library, matching this codebase's existing "hand-roll it with primitives
 * we already have" convention. RTL needs no special-casing: a horizontal
 * FlatList's scroll direction already follows I18nManager.isRTL the same
 * way every other flex-row layout in this app does.
 */
export function Carousel<T>({
  data,
  renderItem,
  keyExtractor,
  autoPlayInterval = 0,
  itemWidth = SCREEN_WIDTH,
  className,
}: CarouselProps<T>) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isInteracting, setIsInteracting] = useState(false);
  const listRef = useRef<FlatList<T>>(null);
  const indexRef = useRef(0);

  const advance = useCallback(() => {
    if (data.length === 0) return;
    const nextIndex = (indexRef.current + 1) % data.length;
    listRef.current?.scrollToIndex({ index: nextIndex, animated: true });
  }, [data.length]);

  useEffect(() => {
    if (!autoPlayInterval) return;
    const interval = setInterval(() => {
      if (!isInteracting) advance();
    }, autoPlayInterval);
    return () => clearInterval(interval);
  }, [autoPlayInterval, isInteracting, advance]);

  const handleMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / itemWidth);
    indexRef.current = index;
    setActiveIndex(index);
  };

  if (data.length === 0) return null;

  return (
    <View className={className}>
      <FlatList
        ref={listRef}
        data={data}
        keyExtractor={keyExtractor}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScrollBeginDrag={() => setIsInteracting(true)}
        onScrollEndDrag={() => setIsInteracting(false)}
        onMomentumScrollEnd={handleMomentumScrollEnd}
        getItemLayout={(_data, index) => ({
          length: itemWidth,
          offset: itemWidth * index,
          index,
        })}
        renderItem={({ item, index }) => (
          <View style={{ width: itemWidth }}>{renderItem(item, index)}</View>
        )}
      />
      {data.length > 1 && (
        <View className="mt-3 flex-row justify-center gap-1.5">
          {data.map((item, index) => (
            <View
              key={keyExtractor(item, index)}
              className={cn(
                'h-1.5 rounded-full',
                index === activeIndex ? 'w-4 bg-primary' : 'w-1.5 bg-border',
              )}
            />
          ))}
        </View>
      )}
    </View>
  );
}
