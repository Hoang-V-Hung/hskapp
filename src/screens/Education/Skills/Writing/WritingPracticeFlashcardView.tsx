import type { FlashcardRating } from './flashcardSession';

import React, { useReducer, useRef, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useTheme } from '@/theme';

import { ScreenHeader } from '@/components/molecules';

import { recordVocabularyProgress } from '@/services/analytics/recording';

import { PracticeScreen, PracticeStatus } from '../../components/PracticeScreen';
import {
  PracticeAction,
  practiceContent,
  PracticeNumber,
  PracticePanel,
  PracticeProgress,
} from '../../components/PracticeUI';
import {
  createFlashcardSession,
  flashcardSessionReducer,
  getFlashcardWordIds,
  getWritingWordOrder,
} from './flashcardSession';
import { useWritingWords, type WritingPracticeWord } from './useWritingWords';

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
  const [session, dispatch] = useReducer(flashcardSessionReducer, [], createFlashcardSession);
  const [showMeaning, setShowMeaning] = useState(false);
  const finished = useRef(false);
  const lastRating = useRef<string | null>(null);

  const resetSession = React.useCallback((items: WritingPracticeWord[]) => {
    dispatch({ type: 'reset', wordIds: items.map(word => word.id) });
    finished.current = false;
    lastRating.current = null;
    setShowMeaning(false);
  }, []);
  const {words, isLoading} = useWritingWords(hskLevel, topic, resetSession);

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
  if (isLoading || !word) {
    return <PracticeStatus loading={isLoading} onBack={onBack} emptyMessage="Không có từ vựng nào." />;
  }

  return (
    <PracticeScreen markActivity={studyTimer.markActivity}>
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
              <PracticeAction disabled={session.index === 0} label="Từ trước" onPress={handlePrev} variant="light" />
              <PracticeAction disabled={isLastCard} label="Từ tiếp" onPress={handleNext} variant="light" />
            </View>
          )}
        </PracticePanel>
        <View style={[layout.row, { gap: 12 }]}>
          <PracticeAction disabled={!meaningVisible} label={isComplete ? 'Ôn lại' : 'Chưa nhớ'} variant="outline"
            onPress={() => {
              if (!isComplete) {
                rateWord('unknown');
                return;
              }
              lastRating.current = null;
              dispatch({ type: 'reset', wordIds: session.wordIds });
              setShowMeaning(false);
            }}
          />
          <PracticeAction disabled={!meaningVisible} label={isComplete ? 'Tập viết ngay' : 'Đã nhớ'}
             onPress={isComplete ? finishFlashcards : () => rateWord('remembered')} />
        </View>
      </ScrollView>
    </PracticeScreen>
  );
};
