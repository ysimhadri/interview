import React, { useCallback, useRef, useState, useEffect } from 'react';
import { VariableSizeList as List, ListChildComponentProps } from 'react-window';
import AutoSizer from 'react-virtualized-auto-sizer';
import InfiniteLoader from 'react-window-infinite-loader';
import styled from 'styled-components';

interface VirtualizedListProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => React.ReactNode;
  itemHeight?: number | ((index: number) => number);
  hasNextPage?: boolean;
  isNextPageLoading?: boolean;
  loadNextPage?: () => Promise<void>;
  threshold?: number;
  overscan?: number;
  onScroll?: (scrollOffset: number) => void;
  emptyState?: React.ReactNode;
  loadingState?: React.ReactNode;
  estimatedItemSize?: number;
}

const Container = styled.div`
  height: 100%;
  width: 100%;
`;

const ListItem = styled.div<{ isLoading?: boolean }>`
  display: flex;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ isLoading, theme }) => 
    isLoading ? theme.colors.backgroundSecondary : theme.colors.background};
  
  &:hover {
    background: ${({ theme }) => theme.colors.hover};
  }
`;

const LoadingItem = styled(ListItem)`
  justify-content: center;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: ${({ theme }) => theme.colors.textSecondary};
`;

export function VirtualizedList<T extends { id: string | number }>({
  items,
  renderItem,
  itemHeight = 50,
  hasNextPage = false,
  isNextPageLoading = false,
  loadNextPage = async () => {},
  threshold = 15,
  overscan = 5,
  onScroll,
  emptyState = <EmptyState>No items to display</EmptyState>,
  loadingState = <LoadingItem isLoading>Loading...</LoadingItem>,
  estimatedItemSize = 50,
}: VirtualizedListProps<T>) {
  const listRef = useRef<List>(null);
  const itemHeightMap = useRef<Record<number, number>>({});
  const [isScrolling, setIsScrolling] = useState(false);

  // Calculate dynamic item heights
  const getItemHeight = useCallback(
    (index: number) => {
      if (typeof itemHeight === 'function') {
        return itemHeight(index);
      }
      return itemHeightMap.current[index] || itemHeight;
    },
    [itemHeight]
  );

  // Measure and store item heights for dynamic sizing
  const measureItem = useCallback((index: number, height: number) => {
    if (itemHeightMap.current[index] !== height) {
      itemHeightMap.current[index] = height;
      if (listRef.current) {
        listRef.current.resetAfterIndex(index);
      }
    }
  }, []);

  // Handle infinite loading
  const itemCount = hasNextPage ? items.length + 1 : items.length;
  
  const isItemLoaded = useCallback(
    (index: number) => !hasNextPage || index < items.length,
    [hasNextPage, items.length]
  );

  const loadMoreItems = useCallback(
    async (startIndex: number, stopIndex: number) => {
      if (!isNextPageLoading) {
        await loadNextPage();
      }
    },
    [isNextPageLoading, loadNextPage]
  );

  // Render individual list item
  const Row = useCallback(
    ({ index, style }: ListChildComponentProps) => {
      const measureRef = useRef<HTMLDivElement>(null);

      useEffect(() => {
        if (measureRef.current) {
          const height = measureRef.current.getBoundingClientRect().height;
          measureItem(index, height);
        }
      }, [index]);

      if (!isItemLoaded(index)) {
        return <div style={style}>{loadingState}</div>;
      }

      const item = items[index];
      if (!item) return null;

      return (
        <div ref={measureRef} style={style}>
          <ListItem>
            {isScrolling ? (
              <div>Loading...</div> // Placeholder during fast scrolling
            ) : (
              renderItem(item, index)
            )}
          </ListItem>
        </div>
      );
    },
    [items, isItemLoaded, loadingState, renderItem, isScrolling, measureItem]
  );

  // Handle scroll events
  const handleScroll = useCallback(
    ({ scrollOffset }: { scrollOffset: number }) => {
      onScroll?.(scrollOffset);
    },
    [onScroll]
  );

  // Optimize rendering during scrolling
  const handleScrollStart = useCallback(() => {
    setIsScrolling(true);
  }, []);

  const handleScrollStop = useCallback(() => {
    setIsScrolling(false);
  }, []);

  if (items.length === 0 && !isNextPageLoading) {
    return <>{emptyState}</>;
  }

  return (
    <Container>
      <AutoSizer>
        {({ height, width }) => (
          <InfiniteLoader
            isItemLoaded={isItemLoaded}
            itemCount={itemCount}
            loadMoreItems={loadMoreItems}
            threshold={threshold}
          >
            {({ onItemsRendered, ref }) => (
              <List
                ref={(list) => {
                  ref(list);
                  listRef.current = list;
                }}
                height={height}
                width={width}
                itemCount={itemCount}
                itemSize={getItemHeight}
                estimatedItemSize={estimatedItemSize}
                onItemsRendered={onItemsRendered}
                onScroll={handleScroll}
                overscanCount={overscan}
                useIsScrolling
                onScrollStart={handleScrollStart}
                onScrollStop={handleScrollStop}
              >
                {Row}
              </List>
            )}
          </InfiniteLoader>
        )}
      </AutoSizer>
    </Container>
  );
}

// Memoized version for performance
export const MemoizedVirtualizedList = React.memo(VirtualizedList) as typeof VirtualizedList;