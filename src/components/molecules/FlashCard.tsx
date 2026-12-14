import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import Svg, { Line, Path, Polygon, Polyline } from 'react-native-svg';

import { useTheme } from '@/theme';

interface FlashCardProps {
  character: string;
  currentIndex: number;
  onExpand?: () => void;
  onNext?: () => void;
  onPlayAudio?: () => void;
  onPrev?: () => void;
  totalCards: number;
  translation: string;
}

const ExpandIcon = ({ color }: { color: string }) => (
  <Svg
    fill="none"
    height={24}
    stroke={color}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    viewBox="0 0 24 24"
    width={24}
  >
    <Polyline points="15 3 21 3 21 9" />
    <Polyline points="9 21 3 21 3 15" />
    <Line x1="21" x2="14" y1="3" y2="10" />
    <Line x1="3" x2="10" y1="21" y2="14" />
    <Polyline points="21 15 21 21 15 21" />
    <Polyline points="3 9 3 3 9 3" />
    <Line x1="21" x2="14" y1="21" y2="14" />
    <Line x1="3" x2="10" y1="3" y2="10" />
  </Svg>
);

const SpeakerIcon = ({ color }: { color: string }) => (
  <Svg
    fill="none"
    height={28}
    stroke={color}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    viewBox="0 0 24 24"
    width={28}
  >
    <Polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
    <Path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
  </Svg>
);

const FlashCard = ({
  character,
  currentIndex,
  onExpand,
  onNext,
  onPlayAudio,
  onPrev,
  totalCards,
  translation,
}: FlashCardProps) => {
  const { colors, fonts, layout } = useTheme();

  return (
    <View
      style={[
        {
          backgroundColor: '#FFFFFF',
          borderColor: colors.gray200,
          borderRadius: 16,
          borderWidth: 1,
          elevation: 2,
          maxWidth: 500, // Max width for tablets
          minHeight: 450,
          padding: 24,
          shadowColor: '#000',
          shadowOffset: { height: 2, width: 0 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          width: '100%', // Responsive width
        },
      ]}
    >
      {/* Header */}
      <View
        style={[
          layout.row,
          layout.justifyBetween,
          layout.itemsCenter,
          { marginBottom: 60 },
        ]}
      >
        <TouchableOpacity onPress={onExpand} style={{ padding: 8 }}>
          <ExpandIcon color="#33c9fc" />
        </TouchableOpacity>

        <Text
          style={[fonts.weight_400, { color: colors.gray800, fontSize: 20 }]}
        >
          {currentIndex}/{totalCards}
        </Text>

        <TouchableOpacity onPress={onPlayAudio} style={{ padding: 8 }}>
          <SpeakerIcon color="#33c9fc" />
        </TouchableOpacity>
      </View>

      {/* Body */}
      <View
        style={[
          layout.itemsCenter,
          { flex: 1, justifyContent: 'center', marginBottom: 80 },
        ]}
      >
        <Text
          style={[
            fonts.bold,
            {
              color: '#333333',
              fontSize: 100,
              marginBottom: 24,
            },
          ]}
        >
          {character}
        </Text>
        <Text
          style={[
            fonts.weight_400,
            {
              color: '#555555',
              fontSize: 32,
            },
          ]}
        >
          {translation}
        </Text>
      </View>

      <View style={[layout.row, { gap: 16 }]}>
        {[
          { label: 'Thẻ trước', onPress: onPrev, points: '15 18 9 12 15 6' },
          { label: 'Thẻ tiếp', onPress: onNext, points: '9 18 15 12 9 6' },
        ].map(({ label, onPress, points }) => (
          <TouchableOpacity
            accessibilityLabel={label}
            accessibilityRole="button"
            key={label}
            onPress={onPress}
            style={[
              layout.flex_1,
              layout.itemsCenter,
              layout.justifyCenter,
              {
                borderColor: colors.gray200,
                borderRadius: 8,
                borderWidth: 1,
                paddingVertical: 12,
              },
            ]}
          >
            <Svg
              fill="none"
              height={32}
              stroke="#33c9fc"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={3}
              viewBox="0 0 24 24"
              width={32}
            >
              <Polyline points={points} />
            </Svg>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

export default FlashCard;
