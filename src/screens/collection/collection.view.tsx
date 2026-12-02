import { useCallback, useMemo } from 'react';
import { ActivityIndicator, FlatList, Text, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CARD_ASPECT_RATIO, CARD_MARGIN, CardThumb } from '../../components/CardThumb';
import { COLORS } from '../../constants/colors';
import { SPACING } from '../../constants/spacing';
import { Card } from '../../network/types';
import { styles } from './styles';
import { CollectionViewProps } from './type';

const COLUMNS = 3;

export function CollectionView({
  cards,
  ownedIds,
  ownedCount,
  totalCount,
  isLoading,
  onCardPress,
}: CollectionViewProps) {
  const { top, bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const renderItem = useCallback(({ item }: {item: Card}) => {

    const handleCardPress = () => onCardPress(item.id);
    return(
            <TouchableOpacity style={styles.cellWrapper} onPress={handleCardPress}>
              <CardThumb imageUrl={item.imageUrl} owned={ownedIds.has(item.id)} />
            </TouchableOpacity>
          )
  }, [onCardPress, ownedIds])

  const rowHeight = useMemo(() => {
    const gridWidth = width - SPACING.md * 2;
    const itemWidth = gridWidth / COLUMNS - CARD_MARGIN * 2;
    return itemWidth / CARD_ASPECT_RATIO + CARD_MARGIN * 2;
  }, [width]);

  const getItemLayout = useCallback(
    (_data: ArrayLike<Card> | null | undefined, index: number) => {
      const row = Math.floor(index / COLUMNS);
      return { length: rowHeight, offset: SPACING.md + row * rowHeight, index };
    },
    [rowHeight],
  );

  return (
    <View style={[styles.container, { paddingTop: top + SPACING.md }]}>
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>Collection</Text>
        <Text style={styles.countLabel}>
          Owned {ownedCount ?? '…'} / {totalCount}
        </Text>
      </View>

      {isLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator color={COLORS.text} />
        </View>
      ) : (
        <FlatList
          data={cards}
          keyExtractor={item => item.id}
          numColumns={COLUMNS}
          contentContainerStyle={[styles.grid, { paddingBottom: SPACING.xl + bottom }]}
          renderItem={renderItem}
          getItemLayout={getItemLayout}
        />
      )}
    </View>
  );
}
