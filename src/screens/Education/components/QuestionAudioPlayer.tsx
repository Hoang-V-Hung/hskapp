import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { ms, useControlSizes, useTheme } from '@/theme';

import IconButton from '@/components/atoms/IconButton';

import { audioTime, useAudioPlayback } from '@/services/audio/AudioProvider';

const seekSeconds = 5;
const regular = { disabled: 0.45, fontSize: 12, gap: 4 };
const highlighted = { disabled: 0.8, fontSize: 14, gap: 7 };

export function QuestionAudioPlayer({
  label,
  prominent = false,
  seekable = false,
  textColor = undefined,
  url = undefined,
}: {
  readonly label: string;
  readonly prominent?: boolean;
  readonly seekable?: boolean;
  readonly textColor?: string;
  readonly url?: null | string;
}) {
  const audio = useAudioPlayback(url);
  const handlePlay = audio.toggle;
  const style = prominent ? highlighted : regular;
  const fontSize = prominent ? style.fontSize : ms(style.fontSize);
  const { colors } = useTheme();
  const sizes = useControlSizes();
  const labelColor = textColor ?? colors.primaryAction;
  return (
    <View
      style={{
        alignItems: 'center',
        flex: prominent && seekable ? undefined : 1,
        flexDirection: 'row',
        gap: style.gap,
        minWidth: 0,
      }}
    >
      <IconButton
        accessibilityLabel={`${audio.playing ? 'Tạm dừng' : 'Phát'} audio ${label}`}
        accessibilityState={{ busy: audio.loading }}
        color={prominent ? colors.white : colors.dialogAction}
        onPress={handlePlay}
        renderIcon={(size, color) =>
          audio.loading ? (
            <ActivityIndicator color={color} size="small" />
          ) : (
            <Svg height={size} viewBox="0 0 24 24" width={size}>
              <Path
                d={
                  audio.playing
                    ? 'M6 4h4v16H6zM14 4h4v16h-4z'
                    : 'M7 4l13 8-13 8V4z'
                }
                fill={color}
              />
            </Svg>
          )
        }
        style={{
          backgroundColor: prominent ? colors.primary : colors.accentLightBlue,
          borderRadius: sizes.touchTarget / 2,
        }}
      />
      <View style={{ flex: 1, gap: 6, minWidth: 0, paddingHorizontal: 4 }}>
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={{
            color: labelColor,
            fontSize,
            fontVariant: ['tabular-nums'],
          }}
        >
          {audioTime(audio.position)} / {audioTime(audio.duration)}
        </Text>
        <View
          style={{
            backgroundColor: prominent ? colors.fieldBorder : colors.gray100,
            borderRadius: 2,
            height: prominent ? 5 : 4,
            overflow: 'hidden',
          }}
        >
          <View
            style={{
              backgroundColor: colors.dialogAction,
              height: '100%',
              width: `${audio.progress}%`,
            }}
          />
        </View>
      </View>
      {seekable
        ? [-seekSeconds, seekSeconds].map((offset) => (
            <TouchableOpacity
              accessibilityLabel={`${offset < 0 ? 'Lùi' : 'Tiến'} ${seekSeconds} giây audio ${label}`}
              accessibilityRole="button"
              disabled={!audio.duration}
              key={offset}
              onPress={() => {
                audio.seek(offset);
              }}
              style={{
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: sizes.touchTarget,
                minWidth: sizes.touchTarget,
                opacity: audio.duration ? 1 : style.disabled,
              }}
            >
              <Text
                style={{
                  ...(prominent && {
                    backgroundColor: colors.blueTint,
                    borderRadius: 16,
                    overflow: 'hidden',
                    paddingVertical: 5,
                    textAlign: 'center',
                    width: sizes.touchTarget,
                  }),
                  color: prominent ? colors.blueAccent : labelColor,
                  fontSize,
                  fontWeight: '600',
                }}
              >
                {offset > 0 ? '+' : ''}
                {offset}s
              </Text>
            </TouchableOpacity>
          ))
        : undefined}
    </View>
  );
}
