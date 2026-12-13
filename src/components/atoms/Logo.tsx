import { Image, Text, View } from 'react-native';

import { useTheme } from '@/theme';
import mascot from '@/theme/assets/images/tricehsk-mascot.png';

type LogoProps = {
  readonly size?: number;
  readonly variant?: 'brand' | 'light' | 'primary';
};

const brandName = 'TriceHSK';
const sizes = {
  brandRatio: 0.48,
  defaultSize: 56,
  minText: 16,
  nameRatio: 0.36,
};

function Logo({ size = sizes.defaultSize, variant = 'primary' }: LogoProps) {
  const { fonts, layout } = useTheme();
  const branded = variant === 'brand';
  const nameRatio = branded ? sizes.brandRatio : sizes.nameRatio;

  return (
    <View
      accessibilityLabel={brandName}
      accessibilityRole="image"
      accessible
      style={[layout.row, layout.itemsCenter, { gap: branded ? 4 : 8 }]}
    >
      <Image
        accessible={false}
        resizeMode="contain"
        source={mascot}
        style={{ height: size, width: size }}
      />
      <Text
        allowFontScaling={false}
        style={[
          branded
            ? fonts.inkNavy
            : variant === 'light'
              ? fonts.white
              : fonts.ink,
          fonts.weight_800,
          {
            fontSize: Math.max(sizes.minText, size * nameRatio),
            includeFontPadding: false,
            letterSpacing: -0.5,
          },
        ]}
      >
        {branded ? (
          <>
            Trice<Text style={fonts.primary}>HSK</Text>
          </>
        ) : (
          brandName
        )}
      </Text>
    </View>
  );
}

export default Logo;
