import { StyleSheet, Text, View } from 'react-native';

const styles = StyleSheet.create({
  artwork: {
    flexShrink: 0,
    height: 64,
    width: 98,
  },
  compact: {
    height: 56,
    transform: [{ scale: 0.86 }],
    width: 85,
  },
  ideogram: {
    color: '#104980',
    fontSize: 28,
    fontWeight: '800',
  },
  ideogramTile: {
    backgroundColor: '#FFF4D9',
    borderColor: '#FFE7A6',
    right: 2,
    top: 16,
    transform: [{ rotate: '13deg' }],
  },
  latin: {
    color: '#0B365C',
    fontSize: 16,
    fontWeight: '800',
  },
  latinTile: {
    backgroundColor: '#A3EAF6',
    borderColor: '#76D0E6',
    right: 46,
    top: 5,
    transform: [{ rotate: '-14deg' }],
  },
  tile: {
    alignItems: 'center',
    borderRadius: 11,
    borderWidth: 1,
    height: 43,
    justifyContent: 'center',
    position: 'absolute',
    width: 48,
  },
});

export default function AuthArtwork({
  compact,
}: {
  readonly compact: boolean;
}) {
  return (
    <View
      accessibilityElementsHidden
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[styles.artwork, compact && styles.compact]}
    >
      <View style={[styles.tile, styles.latinTile]}>
        <Text allowFontScaling={false} style={styles.latin}>
          HSK
        </Text>
      </View>
      <View style={[styles.tile, styles.ideogramTile]}>
        <Text allowFontScaling={false} style={styles.ideogram}>
          学
        </Text>
      </View>
    </View>
  );
}
