import React, { useReducer, useRef, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { AppAlert } from '@/services/feedback/appAlert';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  practiceContent,
  PracticePanel,
  PracticeProgress,
  PracticeNumber,
} from '../../components/PracticeUI';
import type { WritingPracticeWord } from './WritingPracticeView';
import { ScreenHeader } from '@/components/molecules';
import { ms, vs, useTheme } from '@/theme';
import { vocabularyApi } from '@/services/vocabulary';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { recordVocabularyProgress } from '@/services/analytics/recording';
import {
  createFlashcardSession,
  flashcardSessionReducer,
  getFlashcardWordIds,
  getWritingWordOrder,
} from './flashcardSession';
import type { FlashcardRating } from './flashcardSession';

interface Props {
  hskLevel: number;
  topic: string;
  onBack: () => void;
  onFinishFlashcards: (wordOrder: string[]) => void;
}

export const WritingPracticeFlashcardView = ({
  hskLevel,
  topic,
  onBack,
  onFinishFlashcards,
}: Props) => {
  const { backgrounds, colors, fonts, layout } = useTheme();
  const [words, setWords] = useState<WritingPracticeWord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [session, dispatch] = useReducer(flashcardSessionReducer, [], createFlashcardSession);
  const [showMeaning, setShowMeaning] = useState(false);
  const finished = useRef(false);
  const lastRating = useRef<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    const fetchWords = async () => {
      try {
        setIsLoading(true);
        const vocabularies = await vocabularyApi.getAllForPractice({ hskLevel, topic });
        if (cancelled) return;
        const fetchedWords: WritingPracticeWord[] = vocabularies.map(v => ({
          id: v.id.toString(),
          character: v.hanzi,
          pinyin: v.pinyin,
          meaning: v.meaning,
        }));
        setWords(fetchedWords);
        dispatch({ type: 'reset', wordIds: fetchedWords.map(word => word.id) });
        finished.current = false;
        lastRating.current = null;
        setShowMeaning(false);
      } catch (err) {
        if (!cancelled) {
          setWords([]);
          AppAlert.error('Không thể tải từ vựng', 'Vui lòng kiểm tra kết nối và mở lại bài luyện.');
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    fetchWords();
    return () => { cancelled = true; };
  }, [hskLevel, topic]);

  const cardIds = getFlashcardWordIds(session);
  const word = words.find(item => item.id === cardIds[session.index]);
  const isComplete = session.phase === 'complete';
  const studyTimer = useStudyTimer(!isLoading && words.length > 0 && !isComplete, 'vocabulary_review');
  const finishFlashcards = () => {
    if (finished.current) return;
    finished.current = true;
    studyTimer.takeSeconds();
    onFinishFlashcards(getWritingWordOrder(session));
  };
  const rateWord = (rating: FlashcardRating) => {
    if (!word || !showMeaning) return;
    const marker = `${session.phase}:${word.id}`;
    if (lastRating.current === marker) return;
    lastRating.current = marker;
    recordVocabularyProgress(Number(word.id), rating);
    dispatch({ type: 'rate', wordId: word.id, phase: session.phase, rating });
    setShowMeaning(false);
  };
  const handleNext = () => {
    setShowMeaning(false);
    dispatch({ type: 'move', direction: 1 });
  };

  const handlePrev = () => {
    setShowMeaning(false);
    dispatch({ type: 'move', direction: -1 });
  };

  const toggleMeaning = () => {
    setShowMeaning(!showMeaning);
  };

  const isLastCard = session.index === cardIds.length - 1;
  const meaningVisible = showMeaning || isComplete;
  const total = isComplete ? session.wordIds.length : cardIds.length;
  const reviewed = isComplete
    ? total
    : Object.keys(
        session.phase === 'review' ? session.reviewRatings : session.ratings,
      ).length;
  const button = [
    layout.flex_1,
    layout.itemsCenter,
    layout.justifyCenter,
    { minHeight: 46, padding: 9, borderRadius: 10 },
  ];
  const outline = [
    ...button,
    backgrounds.white,
    { borderColor: colors.fieldBorder, borderWidth: 1 },
  ];

  if (isLoading) {
    return (
      <SafeAreaView
        edges={['top', 'left', 'right']}
        onTouchStart={studyTimer.markActivity}
        onTouchMove={studyTimer.markActivity}
        style={{
          flex: 1,
          backgroundColor: colors.white,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Text style={{ fontSize: ms(16), color: colors.inkMuted }}>
          Đang tải dữ liệu...
        </Text>
      </SafeAreaView>
    );
  }

  if (!word) {
    return (
      <SafeAreaView
        edges={['top', 'left', 'right']}
        onTouchStart={studyTimer.markActivity}
        onTouchMove={studyTimer.markActivity}
        style={{
          flex: 1,
          backgroundColor: colors.white,
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Text
          style={{
            fontSize: ms(16),
            color: colors.inkMuted,
            marginBottom: vs(16),
          }}
        >
          Không có từ vựng nào.
        </Text>
        <TouchableOpacity
          onPress={onBack}
          style={{
            padding: ms(12),
            backgroundColor: colors.primaryAction,
            borderRadius: ms(8),
          }}
        >
          <Text style={{ color: colors.white, fontWeight: 'bold' }}>
            Quay lại
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      onTouchStart={studyTimer.markActivity}
      onTouchMove={studyTimer.markActivity}
      style={{ flex: 1, backgroundColor: colors.white }}
    >
      <ScreenHeader
        title={
          isComplete
            ? 'Đã ôn xong bài'
            : session.phase === 'review'
              ? 'Ôn lại từ chưa nhớ'
              : 'Ôn từ trước khi viết'
        }
        subtitle={`${reviewed}/${total} từ đã ôn`}
        titleColor={colors.inkNavy}
        titleNumberOfLines={2}
        titleStyle={{ fontSize: 17 }}
        onBack={onBack}
        rightElement={
          <TouchableOpacity
            accessibilityRole="button"
            onPress={finishFlashcards}
            style={[
              backgrounds.primaryAction,
              layout.justifyCenter,
              { paddingHorizontal: 14, minHeight: 44, borderRadius: 9 },
            ]}
          >
            <Text style={[fonts.white, fonts.weight_700]}>
              {isComplete ? 'Tập viết' : 'Bỏ qua'}
            </Text>
          </TouchableOpacity>
        }
      />
      <View style={{ paddingHorizontal: 15, paddingBottom: 10 }}>
        <PracticeProgress completed={reviewed} total={total} />
      </View>
      <ScrollView
        style={backgrounds.primaryLight}
        contentContainerStyle={practiceContent}
      >
        <PracticePanel>
          <TouchableOpacity
            accessibilityRole="button"
            activeOpacity={0.9}
            onPress={toggleMeaning}
            disabled={isComplete}
          >
            <View style={[layout.row, layout.itemsCenter, { gap: 10 }]}>
              <PracticeNumber index={session.index + 1} />
              <Text style={[fonts.weight_700, fonts.size_16, fonts.inkNavy]}>
                Từ vựng HSK {hskLevel}
              </Text>
            </View>
            <View
              style={[
                layout.itemsCenter,
                layout.justifyCenter,
                { gap: 12, minHeight: 270, paddingVertical: 24 },
              ]}
            >
              <Text
                style={[
                  fonts.alignCenter,
                  fonts.inkNavy,
                  fonts.weight_600,
                  { fontSize: word.character.length > 4 ? 42 : 60 },
                ]}
              >
                {word.character}
              </Text>
              {meaningVisible ? (
                <>
                  <Text
                    style={[
                      fonts.primaryAction,
                      fonts.size_20,
                      fonts.alignCenter,
                    ]}
                  >
                    {word.pinyin}
                  </Text>
                  <Text
                    style={[fonts.inkMuted, fonts.size_16, fonts.alignCenter]}
                  >
                    {word.meaning}
                  </Text>
                </>
              ) : (
                <Text style={[fonts.inkMuted, fonts.size_16]}>
                  Chạm để xem nghĩa
                </Text>
              )}
            </View>
          </TouchableOpacity>
          {!isComplete && (
            <View style={[layout.row, { gap: 12 }]}>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={session.index === 0}
                onPress={handlePrev}
                style={[
                  ...button,
                  backgrounds.primaryLight,
                  session.index === 0 && { opacity: 0.5 },
                ]}
              >
                <Text style={[fonts.inkNavy, fonts.weight_700]}>Từ trước</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={isLastCard}
                onPress={handleNext}
                style={[
                  ...button,
                  backgrounds.primaryLight,
                  isLastCard && { opacity: 0.5 },
                ]}
              >
                <Text style={[fonts.inkNavy, fonts.weight_700]}>Từ tiếp</Text>
              </TouchableOpacity>
            </View>
          )}
        </PracticePanel>
        <View
          style={[
            layout.row,
            { gap: 12 },
            !meaningVisible && { opacity: 0.55 },
          ]}
        >
          <TouchableOpacity
            accessibilityRole="button"
            disabled={!meaningVisible}
            style={outline}
            onPress={() => {
              if (!isComplete) {
                rateWord('unknown');
                return;
              }
              lastRating.current = null;
              dispatch({ type: 'reset', wordIds: session.wordIds });
              setShowMeaning(false);
            }}
          >
            <Text style={[fonts.inkNavy, fonts.weight_700, fonts.size_16]}>
              {isComplete ? 'Ôn lại' : 'Chưa nhớ'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            disabled={!meaningVisible}
            style={[...button, backgrounds.primaryAction]}
            onPress={
              isComplete ? finishFlashcards : () => rateWord('remembered')
            }
          >
            <Text style={[fonts.white, fonts.weight_700, fonts.size_16]}>
              {isComplete ? 'Tập viết ngay' : 'Đã nhớ'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};
