// @refresh reset
import type { WritingSubmission } from './WritingPracticeResultView';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';

import { useStudyTimer } from '@/hooks/useStudyTimer';
import { hs, ms, useTheme, vs } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';
import {
  QuestionGridModal,
  SubmitConfirmModal,
} from '@/screens/Education/components';

import { recordVocabularyProgress } from '@/services/analytics/recording';
import { AppAlert } from '@/services/feedback/appAlert';
import {
  clearLearningDraft,
  readLearningDraft,
  useLearningDraft,
} from '@/services/offline/drafts';

import { PinyinHint } from '../../components/PinyinHint';
import { usePracticeDialogs, usePracticeExit } from '../../components/practiceControls';
import { PracticeHeader } from '../../components/PracticeHeader';
import { PracticeScreen, PracticeStatus } from '../../components/PracticeScreen';
import {
  PracticeAction,
  practiceContent,
  PracticeHint,
  PracticeNumber,
  PracticePanel,
} from '../../components/PracticeUI';
import { useWritingWords, type WritingPracticeWord } from './useWritingWords';
import {
  getWritingCharacters,
  getWritingGridLayout,
} from './writingCharacters';
import { PRELOADED_CHAR_DATA } from './writingCharData';
import { WRITING_WEBVIEW_SOURCE } from './writingDocument';

interface Props {
  hskLevel: number;
  topic: string;
  wordOrder?: string[];
  onBack: () => void;
  onSubmit: (result: WritingSubmission) => void;
}

export const WritingPracticeView = ({ hskLevel, topic, wordOrder, onBack, onSubmit }: Props) => {
  const { colors } = useTheme();
  const draftKey = `writing:${hskLevel}:${topic}`;
  const [currentIndex, setCurrentIndex] = useState(0);
  const { closeDialog, gridDialog, openGrid, openSubmit, submitDialog } =
    usePracticeDialogs();
  const [statuses, setStatuses] = useState<Record<string, 'done' | 'skipped'>>({});
  const restoreDraft = useCallback((ordered: WritingPracticeWord[]) => {
    const draft = readLearningDraft(draftKey);
    const validIds = new Set(ordered.map(word => word.id));
    setCurrentIndex(Math.max(0, Math.min(ordered.length - 1, draft.currentIndex || 0)));
    setStatuses(Object.fromEntries(Object.entries(draft.statuses || {}).filter(([id]) => validIds.has(id))));
  }, [draftKey]);
  const {words, isLoading} = useWritingWords(hskLevel, topic, restoreDraft, wordOrder);
  useLearningDraft(draftKey, !isLoading && words.length > 0, { statuses, currentIndex });
  const [drawingWordId, setDrawingWordId] = useState<string>();
  const [writingWidth, setWritingWidth] = useState(0);
  
  const webViewRef = useRef<WebView<object>>(null);
  const webViewReady = useRef(false);
  const sentWord = useRef<undefined | WritingPracticeWord>(undefined);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completedWord = useRef<string | null>(null);
  const currentWord = words[currentIndex];
  const currentWordRef = useRef<undefined | WritingPracticeWord>(currentWord);
  React.useLayoutEffect(() => {
    currentWordRef.current = currentWord;
  }, [currentWord]);
  const writingCharacters = getWritingCharacters(currentWord?.character ?? '');
  const writingLayout = getWritingGridLayout(writingCharacters.length, writingWidth);

  const studyTimer = useStudyTimer(!isLoading && words.length > 0, 'practice_writing');
  const totalCount = words.length;
  const answeredCount = Object.keys(statuses).filter(k => statuses[k] === 'done').length;

  const gridItems = React.useMemo(() => {
    if (!gridDialog.visible) return [];
    return words.map((w, idx) => ({
      id: w.id,
      index: idx + 1,
      isAnswered: statuses[w.id] === 'done',
      isCurrent: idx === currentIndex,
    }));
  }, [gridDialog.visible, words, statuses, currentIndex]);

  const sendCurrentWord = useCallback(() => {
    const word = currentWordRef.current;
    if (!webViewReady.current || !webViewRef.current || !word || sentWord.current === word) return;
    const characters = getWritingCharacters(word.character);
    const data = Object.fromEntries(
      [...new Set(characters)]
        .filter(character => PRELOADED_CHAR_DATA[character])
        .map(character => [character, PRELOADED_CHAR_DATA[character]]),
    );
    const { columns, gap } = getWritingGridLayout(characters.length, 0);
    const payload = { wordId: word.id, word: word.character, characters, data, columns, gap };
    sentWord.current = word;
    webViewRef.current.injectJavaScript(
      `window.setWritingWord && window.setWritingWord(${JSON.stringify(payload)});true;`,
    );
  }, []);

  useEffect(() => {
    completedWord.current = null;
    sendCurrentWord();
    return () => {
      if (advanceTimer.current !== null) clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    };
  }, [currentWord, sendCurrentWord]);

  const handleWebViewMessage = (event: any) => {
    try {
      const message = JSON.parse(event.nativeEvent.data);
      if (message.type === 'ready') {
        webViewReady.current = true;
        sendCurrentWord();
        return;
      }
      const word = currentWordRef.current;
      if (!word || message.wordId !== word.id) return;
      if (message.type === 'quizComplete') {
        const characterCount = getWritingCharacters(word.character).length;
        if (!characterCount || message.characterCount !== characterCount || completedWord.current === word.id) return;
        completedWord.current = word.id;
        recordVocabularyProgress(Number(word.id), 'studied');
        studyTimer.markActivity();
        setStatuses(previous => ({ ...previous, [word.id]: 'done' }));
        advanceTimer.current = setTimeout(() => {
          advanceTimer.current = null;
          if (currentWordRef.current?.id !== word.id) return;
          if (currentIndex < words.length - 1) {
            setCurrentIndex(index => index + 1);
          } else {
            openSubmit();
          }
        }, 1000);
      } else if (message.type === 'wordReset') {
        completedWord.current = null;
        if (advanceTimer.current !== null) clearTimeout(advanceTimer.current);
        advanceTimer.current = null;
        setStatuses(previous => {
          if (!previous[word.id]) return previous;
          const next = { ...previous };
          delete next[word.id];
          return next;
        });
      } else if (message.type === 'error') {
        console.warn('HanziWriter error:', message.error);
        AppAlert.error('Không thể tải nét chữ', message.error);
      }
    } catch (error) {
      console.warn('Error parsing WebView message', error);
    }
  };

  const handleNext = () => {
    if (currentIndex < words.length - 1) setCurrentIndex(prev => prev + 1);
  };

  const handlePrev = () => {
    if (currentIndex > 0) setCurrentIndex(prev => prev - 1);
  };

  const handleAnimate = () => {
    webViewRef.current?.injectJavaScript('animateChar(); true;');
  };

  const handleClear = () => {
    webViewRef.current?.injectJavaScript('clearCanvas(); true;');
  };

  const handleConfirmSubmit = () => {
    closeDialog();
    onSubmit({ totalCount, answeredCount, statuses, words, durationInSeconds: studyTimer.takeSeconds() });
    clearLearningDraft(draftKey);
  };

  const handleExit = usePracticeExit(onBack, !isLoading && !!currentWord, 'writing');

  if (isLoading || !currentWord) {
    return <PracticeStatus loading={isLoading} onBack={onBack} emptyMessage="Không có từ vựng nào trong chủ đề này." />;
  }

  return (
    <PracticeScreen markActivity={studyTimer.markActivity}>
      <PracticeHeader
        completed={answeredCount}
        total={totalCount}
        title="Luyện tập kỹ năng viết"
        subtitle={`${answeredCount}/${totalCount} từ đã viết`}
        onBack={handleExit}
        onOpenGrid={openGrid}
        onSubmit={openSubmit}
        submitLabel="Hoàn thành"
      />

      {/* Main Content */}
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.primaryLight }}
        contentContainerStyle={practiceContent}
        scrollEnabled={drawingWordId !== currentWord.id}
        showsVerticalScrollIndicator
        keyboardShouldPersistTaps="handled"
      >
        <PracticeHint>Viết theo thứ tự nét trong ô bên dưới.</PracticeHint>
        <PracticePanel>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <PracticeNumber index={currentIndex + 1} />
            <View style={{ flex: 1, alignItems: 'center', gap: 2 }}>
              <PinyinHint key={currentWord.id}>
                <Text
                  style={{
                    fontSize: ms(22),
                    fontWeight: '700',
                    color: colors.inkNavy,
                    textAlign: 'center',
                  }}
                >
                  {currentWord.pinyin}
                </Text>
              </PinyinHint>
              <Text
                style={{
                  fontSize: ms(16),
                  color: colors.inkMuted,
                  textAlign: 'center',
                }}
              >
                {currentWord.meaning}
              </Text>
            </View>
            <View style={{ width: 32 }}>
              {statuses[currentWord.id] === 'done' ? (
                <View accessible accessibilityLabel="Đã viết">
                  <StudyIcon name="check" color={colors.success} size={24} />
                </View>
              ) : undefined}
            </View>
          </View>
          <View
            onLayout={(event) =>
              setWritingWidth(event.nativeEvent.layout.width)
            }
            onTouchStart={() => setDrawingWordId(currentWord.id)}
            onTouchEnd={() => setDrawingWordId(undefined)}
            onTouchCancel={() => setDrawingWordId(undefined)}
            style={{
              width: '100%',
              alignSelf: 'center',
              maxWidth: writingCharacters.length === 1 ? 286 : 500,
              flexShrink: 0,
              backgroundColor: colors.white,
              overflow: 'hidden',
              ...(writingWidth > 0
                ? { height: writingLayout.height }
                : { aspectRatio: writingLayout.columns / writingLayout.rows }),
            }}
          >
            <WebView
              accessibilityLabel="Khung luyện viết"
              ref={webViewRef}
              originWhitelist={['*']}
              source={WRITING_WEBVIEW_SOURCE}
              style={{ flex: 1, backgroundColor: 'transparent' }}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              allowFileAccess={true}
              scrollEnabled={false}
              nestedScrollEnabled
              overScrollMode="never"
              bounces={false}
              onMessage={handleWebViewMessage}
              onLoadStart={() => {
                webViewReady.current = false;
                sentWord.current = undefined;
              }}
              onLoadEnd={() => {
                webViewReady.current = true;
                sendCurrentWord();
              }}
            />
          </View>

          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'center',
              gap: 10,
              marginTop: 4,
            }}
          >
            <PracticeAction icon="trash" label="Xoá nét" onPress={handleClear} variant="light" />
            <PracticeAction icon="play" label="Hướng dẫn" onPress={handleAnimate} variant="accent" />
          </View>
        </PracticePanel>
      </ScrollView>

      {/* Bottom Navigation */}
      <View
        style={{
          flexDirection: 'row',
          gap: hs(16),
          paddingHorizontal: hs(16),
          paddingVertical: vs(10),
          borderTopWidth: 1,
          borderTopColor: colors.fieldBorder,
          backgroundColor: colors.white,
        }}
      >
        <PracticeAction disabled={currentIndex === 0} label="Từ trước" onPress={handlePrev} variant="outline" />
        <PracticeAction label={currentIndex === words.length - 1 ? 'Hoàn thành' : 'Từ tiếp'}
          onPress={currentIndex === words.length - 1 ? openSubmit : handleNext} />
      </View>

      <QuestionGridModal
        {...gridDialog}
        title="Danh sách từ vựng"
        items={gridItems}
        showLegend={false}
        onSelectItem={(_item, idx) => {
          setCurrentIndex(idx);
        }}
      />

      {/* Submit Modal */}
      <SubmitConfirmModal
        {...submitDialog}
        onConfirm={handleConfirmSubmit}
        title="Hoàn thành bài luyện viết?"
        confirmButtonText="Hoàn thành"
        customMessage={
          <Text
            style={{
              fontSize: ms(16),
              color: colors.inkMuted,
              textAlign: 'center',
              lineHeight: vs(22),
            }}
          >
            Bạn đã luyện viết xong{' '}
            <Text style={{ fontWeight: '700', color: colors.inkNavy }}>
              {answeredCount}/{totalCount}
            </Text>{' '}
            từ.{'\n'}
            Bạn muốn xem kết quả ngay bây giờ?
          </Text>
        }
      />
    </PracticeScreen>
  );
};
