import { Text, View } from 'react-native';

import { ms, useTheme, vs } from '@/theme';

import { QuestionAudioPlayer } from './QuestionAudioPlayer';

const normal = { gap: 10, padding: 12, title: 13 };
const highlighted = { gap: 11, padding: 13, title: 15 };

export function SharedAudioEnd() {
  const { colors } = useTheme();
  return <View style={{ backgroundColor: colors.secondary, height: 1 }} />;
}

export function SharedAudioHeader({
  label,
  onHeight,
  prominent = false,
  url,
}: {
  readonly label: string;
  readonly onHeight: (height: number) => void;
  readonly prominent?: boolean;
  readonly url: string;
}) {
  const style = prominent ? highlighted : normal;
  const { colors, variant } = useTheme();
  const textColor =
    !prominent && variant === 'dark'
      ? colors.accentLightBlue
      : colors.primaryAction;
  return (
    <View
      onLayout={(event) => {
        onHeight(event.nativeEvent.layout.height);
      }}
      style={{
        backgroundColor: prominent ? colors.primaryLight : colors.secondary,
        paddingBottom: prominent ? style.gap : vs(style.gap),
      }}
    >
      <View
        style={{
          backgroundColor: prominent ? colors.white : colors.surface,
          borderColor: prominent ? colors.fieldBorder : colors.gray100,
          borderRadius: ms(normal.padding),
          borderWidth: 1,
          gap: vs(6),
          padding: prominent ? style.padding : ms(style.padding),
        }}
      >
        <Text
          accessibilityRole="header"
          style={{
            color: textColor,
            fontSize: prominent ? style.title : ms(style.title),
            fontWeight: '700',
          }}
        >
          Audio dùng chung · {label}
        </Text>
        <QuestionAudioPlayer
          label={`chung ${label.toLowerCase()}`}
          prominent={prominent}
          seekable
          textColor={textColor}
          url={url}
        />
      </View>
    </View>
  );
}
