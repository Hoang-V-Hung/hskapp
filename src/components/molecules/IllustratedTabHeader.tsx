import type { ReactNode } from 'react';

import { Image, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useStudyLayout } from '@/hooks/useStudyLayout';
import { useTheme } from '@/theme';
import accountArt from '@/theme/assets/images/account-headers.png';

const headerSize = {
  compact: { fontSize: 23, lineHeight: 28 },
  regular: { fontSize: 29, lineHeight: 34 },
};

export function IllustratedTabHeader({
  children,
  subtitle = undefined,
  title,
}: {
  readonly children: ReactNode;
  readonly subtitle?: string;
  readonly title: string;
}) {
  const { compact, tall } = useStudyLayout();
  const { colors, fonts, layout } = useTheme();
  const size = compact ? headerSize.compact : headerSize.regular;
  return (
    <View
      style={[
        layout.row,
        layout.itemsCenter,
        {
          alignSelf: 'center',
          marginVertical: 5,
          maxWidth: 540,
          paddingLeft: 20,
          paddingRight: 11,
          width: '100%',
        },
        tall && { marginBottom: 15, marginTop: 17 },
      ]}
    >
      <View style={layout.flex_1}>
        <Text
          accessibilityLabel={title.replace('\n', ' ')}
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
          {title}
        </Text>
        {subtitle ? (
          <Text
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            numberOfLines={1}
            style={[
              fonts.inkNavy,
              { fontSize: 12, marginTop: 4, width: '111%' },
            ]}
          >
            {subtitle}
          </Text>
        ) : undefined}
        <Svg height={16} viewBox="0 0 126 16" width={126}>
          <Path
            d="M1 13Q8 7 59 3Q74 4 64 6L13 15L18 11ZM77 5Q101 3 124 8Q102 6 77 5"
            fill={subtitle ? colors.studySky : colors.studyLilac}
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
        {children}
      </View>
    </View>
  );
}

// Source rectangles on the shared transparent 1254 px sheet, including shadows.
const sheetSize = 1254;
const frames = {
  profile: {
    height: 586,
    title: 'Tài khoản\nngười dùng',
    width: 940,
    x: 155,
    y: 668,
  },
  statistics: {
    height: 666,
    title: 'Thống kê\nhọc tập',
    width: 975,
    x: 138,
    y: 0,
  },
};
const full = 100;
const percent = (ratio: number): `${number}%` => `${ratio * full}%`;

function AccountHeader({ page }: { readonly page: keyof typeof frames }) {
  const { height, title, width, x, y } = frames[page];
  return (
    <IllustratedTabHeader title={title}>
      <View
        pointerEvents="none"
        style={{
          aspectRatio: width / height,
          overflow: 'hidden',
          width: '100%',
        }}
      >
        <Image
          accessible={false}
          resizeMode="stretch"
          source={accountArt}
          style={{
            height: percent(sheetSize / height),
            left: percent(-x / width),
            position: 'absolute',
            top: percent(-y / height),
            width: percent(sheetSize / width),
          }}
        />
      </View>
    </IllustratedTabHeader>
  );
}

const profileSpacing = { gap: 13, inset: 12, textInset: 8 };
const statisticsSpacing = { gap: 12, inset: 16, textInset: 4 };

export function AccountSections({
  children,
  compact = false,
  page,
}: {
  readonly children: ReactNode;
  readonly compact?: boolean;
  readonly page: keyof typeof frames;
}) {
  const { fonts } = useTheme();
  const profile = page === 'profile';
  const spacing = profile ? profileSpacing : statisticsSpacing;
  return (
    <>
      <AccountHeader page={page} />
      <View
        style={{
          gap: spacing.gap,
          paddingHorizontal: compact ? profileSpacing.inset : spacing.inset,
        }}
      >
        <Text
          style={[
            fonts.inkMuted,
            {
              fontSize: 14,
              lineHeight: 20,
              paddingHorizontal: spacing.textInset,
            },
            compact && fonts.size_12,
          ]}
        >
          {profile
            ? 'Quản lý hồ sơ và tùy chọn học tập của bạn.'
            : 'Toàn bộ hành trình học của bạn, tính đến hôm nay.'}
        </Text>
        {children}
      </View>
    </>
  );
}
