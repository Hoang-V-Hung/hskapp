import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '@/theme';

import { LearningArt } from './LearningArt';
import { useStudyLayout } from './LearningUI';

const headerSize = {
  compact: { fontSize: 23, lineHeight: 28 },
  regular: { fontSize: 29, lineHeight: 34 },
};

export function EducationHeader({ exams }: { readonly exams: boolean }) {
  const { compact, tall } = useStudyLayout();
  const { colors, fonts, layout } = useTheme();
  const size = compact ? headerSize.compact : headerSize.regular;
  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        { marginLeft: 20, marginRight: 11, marginVertical: 5 },
        tall && { marginBottom: 15, marginTop: 17 },
      ]}
    >
      <View style={layout.flex_1}>
        <Text
          accessibilityRole="header"
          adjustsFontSizeToFit
          minimumFontScale={0.72}
          numberOfLines={2}
          style={[
            fonts.inkNavy,
            fonts.weight_900,
            size,
            { includeFontPadding: false, letterSpacing: -0.8 },
          ]}
        >
          {'Học & Luyện\ntập HSK'}
        </Text>
        <Svg height={16} viewBox="0 0 126 16" width={126}>
          <Path
            d="M1 13Q8 7 59 3Q74 4 64 6L13 15L18 11ZM77 5Q101 3 124 8Q102 6 77 5"
            fill={colors.studyLilac}
          />
        </Svg>
      </View>
      <View
        style={{
          aspectRatio: 1.46,
          justifyContent: 'center',
          maxWidth: 196,
          width: '51%',
        }}
      >
        <LearningArt
          art={exams ? 'clipboard' : 'skills'}
          style={{ width: '100%' }}
        />
      </View>
    </View>
  );
}
export default EducationHeader;
