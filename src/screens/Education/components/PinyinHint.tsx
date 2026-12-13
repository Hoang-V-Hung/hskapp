import type { PropsWithChildren } from 'react';

import { useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';

import { useProfilePreference } from '@/hooks/useProfilePreference';
import { useTheme } from '@/theme';

import { getUser } from '@/services/storage';

export function PinyinHint({ children }: PropsWithChildren) {
  const { fonts } = useTheme();
  const [visible] = useProfilePreference(
    getUser<{ id: number }>()?.id,
    'showPinyin',
  );
  const [revealed, setRevealed] = useState(false);
  if (visible || revealed) return children;
  return (
    <TouchableOpacity
      accessibilityRole="button"
      hitSlop={6}
      onPress={() => {
        setRevealed(true);
      }}
      style={{ alignSelf: 'center', paddingVertical: 5 }}
    >
      <Text style={[fonts.blueAccent, fonts.weight_700, { fontSize: 14 }]}>
        Hiện pinyin
      </Text>
    </TouchableOpacity>
  );
}
