import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import type { PronunciationAssessment } from '@/services/education/pronunciation';
import { hs, ms, vs, useTheme } from '@/theme';

export function SpeakingAssessmentFeedback({
  assessment,
  pending,
  error,
  onRetry,
}: {
  assessment?: PronunciationAssessment;
  pending: boolean;
  error?: string;
  onRetry: () => void;
}) {
  const { colors } = useTheme();
  if (pending)
    return (
      <View style={{ alignItems: 'center', marginBottom: vs(16) }}>
        <ActivityIndicator color={colors.primaryAction} />
        <Text
          style={{
            color: colors.inkMuted,
            fontSize: ms(14),
            marginTop: vs(8),
            textAlign: 'center',
          }}
        >
          Đang phân tích bản ghi. Bạn vẫn có thể nghe lại giọng của mình.
        </Text>
      </View>
    );
  if (!assessment)
    return (
      <View style={{ alignItems: 'center', marginBottom: vs(16) }}>
        <Text
          accessibilityLiveRegion="polite"
          style={{
            color: colors.inkMuted,
            fontSize: ms(14),
            lineHeight: vs(22),
            textAlign: 'center',
          }}
        >
          {error || 'Bản ghi chưa được chấm.'}
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={onRetry}
          style={{ paddingHorizontal: hs(16), paddingVertical: vs(12) }}
        >
          <Text
            style={{
              color: colors.primaryAction,
              fontSize: ms(14),
              fontWeight: '700',
            }}
          >
            Thử chấm lại
          </Text>
        </TouchableOpacity>
      </View>
    );
  const metrics: [string, null | number][] = [
    ['Phát âm', assessment.accuracyScore],
    ['Trôi chảy', assessment.fluencyScore],
    ['Đọc đủ câu', assessment.completenessScore],
  ];
  if (assessment.provider === 'toneperfect') {
    metrics.push(
      ['Thanh điệu', assessment.toneScore],
      ['Thanh mẫu', assessment.initialScore],
      ['Vận mẫu', assessment.finalScore],
    );
  }
  return (
    <View style={{ width: '100%', marginBottom: vs(16), gap: vs(12) }}>
      <View
        style={{
          borderTopWidth: 1,
          borderBottomWidth: 1,
          borderColor: colors.fieldBorder,
          paddingVertical: vs(12),
          gap: vs(8),
        }}
      >
        {assessment.provider === 'toneperfect' && (
          <Text style={{ color: colors.primaryAction, fontSize: ms(13), fontWeight: '700' }}>
            TonePerfect · Tiếng Trung
          </Text>
        )}
        {metrics.filter(([, value]) => typeof value === 'number').map(([label, value]) => (
          <View
            key={label}
            style={{ flexDirection: 'row', justifyContent: 'space-between' }}
          >
            <Text style={{ color: colors.inkMuted, fontSize: ms(14) }}>
              {label}
            </Text>
            <Text
              style={{
                color: colors.inkNavy,
                fontSize: ms(14),
                fontWeight: '600',
              }}
            >
              {value}/100
            </Text>
          </View>
        ))}
      </View>
      {!!assessment.recognizedText && (
        <Text
          style={{
            fontSize: ms(14),
            lineHeight: vs(22),
            color: colors.inkNavy,
          }}
        >
          Nội dung nhận diện: {assessment.recognizedText}
        </Text>
      )}
      <Text
        style={{ fontSize: ms(14), lineHeight: vs(22), color: colors.inkNavy }}
      >
        {assessment.feedback}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: hs(8) }}>
        {assessment.words.map((word, index) => (
          <View
            key={`${index}:${word.word}`}
            style={{
              borderWidth: 1,
              borderColor: colors.fieldBorder,
              borderRadius: ms(6),
              paddingHorizontal: hs(8),
              paddingVertical: vs(6),
            }}
          >
            <Text
              style={{
                fontSize: ms(16),
                color:
                  word.errorType === 'Uncertain' ||
                  word.errorType === 'Unassessed'
                    ? colors.inkMuted
                    : word.errorType === 'Omission' ||
                        word.errorType === 'Insertion' ||
                        word.errorType === 'Mispronunciation' ||
                        (assessment.provider === 'azure-speech' &&
                          (word.accuracyScore ?? 0) < 60)
                      ? colors.red500
                      : colors.success,
              }}
            >
              {word.word}
              {word.pinyin ? ' ' + word.pinyin : ''} ·{' '}
              {word.errorType === 'Omission'
                ? 'Đọc thiếu'
                : word.errorType === 'Insertion'
                  ? 'Đọc thêm'
                  : typeof word.accuracyScore === 'number'
                    ? `${word.accuracyScore}/100`
                    : 'Chưa chấm'}
            </Text>
            {typeof word.toneScore === 'number' &&
              word.errorType !== 'Omission' && (
                <Text
                  style={{
                    color: colors.inkMuted,
                    fontSize: ms(12),
                    marginTop: vs(3),
                  }}
                >
                  Thanh điệu {word.toneScore}/100
                </Text>
              )}
          </View>
        ))}
      </View>
    </View>
  );
}
