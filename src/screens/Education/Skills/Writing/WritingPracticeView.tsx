// @refresh reset
import { PinyinHint } from '../../components/PinyinHint';
import {
  readLearningDraft,
  clearLearningDraft,
  useLearningDraft,
} from '@/services/offline/drafts';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  practiceContent,
  PracticeHint,
  PracticeProgress,
  PracticeNumber,
  PracticePanel,
} from '../../components/PracticeUI';
import { StudyIcon } from '@/components/atoms/StudyIcon';
import { PracticeHeader } from '../../components/PracticeHeader';
import { useStudyTimer } from '@/hooks/useStudyTimer';
import { useScreenBackHandler } from '@/navigation/useScreenBackHandler';
import React, { useCallback, useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, TouchableOpacity } from 'react-native';
import { AppAlert } from '@/services/feedback/appAlert';
import Svg, { Path } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { ms, hs, vs, useTheme } from '@/theme';
import {
  SubmitConfirmModal,
  QuestionGridModal,
} from '@/screens/Education/components';
import { vocabularyApi } from '@/services/vocabulary';
import { recordVocabularyProgress } from '@/services/analytics/recording';

export interface WritingPracticeWord {
  id: string;
  character: string;
  pinyin: string;
  meaning: string;
}
import { PRELOADED_CHAR_DATA } from './writingCharData';
import { orderWritingWords } from './flashcardSession';
import {
  getWritingCharacters,
  getWritingGridLayout,
} from './writingCharacters';
import { WRITING_WEBVIEW_SOURCE } from './writingDocument';

interface Props {
  hskLevel: number;
  topic: string;
  wordOrder?: string[];
  onBack: () => void;
  onSubmit: (result: any) => void;
}

export const WritingPracticeView = ({ hskLevel, topic, wordOrder, onBack, onSubmit }: Props) => {
  const { colors } = useTheme();
  const [words, setWords] = useState<WritingPracticeWord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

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
        const ordered = orderWritingWords(fetchedWords, wordOrder);
        const draft = readLearningDraft(`writing:${hskLevel}:${topic}`);
        const validIds = new Set(ordered.map(word => word.id));
        setWords(ordered);
        setCurrentIndex(Math.max(0, Math.min(ordered.length - 1, draft.currentIndex || 0)));
        setStatuses(Object.fromEntries(Object.entries(draft.statuses || {}).filter(([id]) => validIds.has(id))));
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
  }, [hskLevel, topic, wordOrder]);

  const draftKey = `writing:${hskLevel}:${topic}`;
  const [currentIndex, setCurrentIndex] = useState(() => readLearningDraft(draftKey).currentIndex || 0);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showGridModal, setShowGridModal] = useState(false);
  const [statuses, setStatuses] = useState<Record<string, 'done' | 'skipped'>>(() => readLearningDraft(draftKey).statuses || {});
  useLearningDraft(draftKey, !isLoading && words.length > 0, { statuses, currentIndex });
  const [isDrawing, setIsDrawing] = useState(false);
  const [writingWidth, setWritingWidth] = useState(0);
  
  const webViewRef = useRef<WebView<object>>(null);
  const webViewReady = useRef(false);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const completedWord = useRef<string | null>(null);
  const currentWord = words[currentIndex];
  const currentWordRef = useRef<WritingPracticeWord | undefined>(currentWord);
  currentWordRef.current = currentWord;
  const writingCharacters = getWritingCharacters(currentWord?.character ?? '');
  const writingLayout = getWritingGridLayout(writingCharacters.length, writingWidth);

  const studyTimer = useStudyTimer(!isLoading && words.length > 0, 'practice_writing');
  const totalCount = words.length;
  const answeredCount = Object.keys(statuses).filter(k => statuses[k] === 'done').length;

  const gridItems = React.useMemo(() => words.map((w, idx) => ({
    id: w.id,
    index: idx + 1,
    isAnswered: statuses[w.id] === 'done',
    isCurrent: idx === currentIndex,
  })), [words, statuses, currentIndex]);

  const sendCurrentWord = useCallback(() => {
    const word = currentWordRef.current;
    if (!webViewReady.current || !word) return;
    const characters = getWritingCharacters(word.character);
    const data = Object.fromEntries(
      [...new Set(characters)]
        .filter(character => PRELOADED_CHAR_DATA[character])
        .map(character => [character, PRELOADED_CHAR_DATA[character]]),
    );
    const { columns, gap } = getWritingGridLayout(characters.length, 0);
    const payload = { wordId: word.id, word: word.character, characters, data, columns, gap };
    webViewRef.current?.injectJavaScript(
      `window.setWritingWord && window.setWritingWord(${JSON.stringify(payload)});true;`,
    );
  }, []);

  useEffect(() => {
    completedWord.current = null;
    setIsDrawing(false);
    sendCurrentWord();
    return () => {
      if (advanceTimer.current !== null) clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    };
  }, [currentWord?.id, sendCurrentWord]);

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
            setShowSubmitModal(true);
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
    setShowSubmitModal(false);
    onSubmit({ totalCount, answeredCount, statuses, words, durationInSeconds: studyTimer.takeSeconds() });
    clearLearningDraft(draftKey);
  };

  const handleExitPress = () => {
    AppAlert.confirm('Thoát bài luyện tập', 'Bạn có chắc chắn muốn thoát?', [
      { text: 'Hủy', style: 'cancel' },
      { text: 'Thoát', style: 'destructive', onPress: onBack },
    ]);
  };
  useScreenBackHandler(() => {
    if (isLoading || !currentWord) onBack();
    else handleExitPress();
    return true;
  });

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

  if (!currentWord) {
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
          Không có từ vựng nào trong chủ đề này.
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
      <PracticeHeader
        progressBar={
          <PracticeProgress completed={answeredCount} total={totalCount} />
        }
        title="Luyện tập kỹ năng viết"
        subtitle={`${answeredCount}/${totalCount} từ đã viết`}
        onBack={handleExitPress}
        onOpenGrid={() => setShowGridModal(true)}
        onSubmit={() => setShowSubmitModal(true)}
        submitLabel="Hoàn thành"
      />

      {/* Main Content */}
      <ScrollView
        style={{ flex: 1, backgroundColor: colors.primaryLight }}
        contentContainerStyle={practiceContent}
        scrollEnabled={!isDrawing}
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
            onTouchStart={() => setIsDrawing(true)}
            onTouchEnd={() => setIsDrawing(false)}
            onTouchCancel={() => setIsDrawing(false)}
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
            <TouchableOpacity
              accessibilityRole="button"
              onPress={handleClear}
              style={{
                flex: 1,
                minHeight: 44,
                gap: 6,
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
                paddingHorizontal: 4,
                borderRadius: 10,
                backgroundColor: colors.primaryLight,
              }}
            >
              <Svg height={ms(20)} viewBox="0 0 24 24" width={ms(20)}>
                <Path
                  d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"
                  fill="none"
                  stroke={colors.inkMuted}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
              <Text
                style={{
                  fontSize: ms(14),
                  color: colors.inkMuted,
                  fontWeight: '600',
                }}
              >
                Xoá nét
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              accessibilityRole="button"
              onPress={handleAnimate}
              style={{
                flex: 1,
                minHeight: 44,
                gap: 6,
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
                paddingHorizontal: 4,
                borderRadius: 10,
                backgroundColor: colors.blueTint,
              }}
            >
              <Svg height={ms(20)} viewBox="0 0 24 24" width={ms(20)}>
                <Path
                  d="M5 3l14 9-14 9V3z"
                  fill="none"
                  stroke={colors.blueAccent}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </Svg>
              <Text
                style={{
                  fontSize: ms(14),
                  color: colors.blueAccent,
                  fontWeight: '600',
                }}
              >
                Hướng dẫn
              </Text>
            </TouchableOpacity>
          </View>
        </PracticePanel>
      </ScrollView>

      {/* Bottom Navigation */}
      <View
        style={{
          flexDirection: 'row',
          paddingHorizontal: hs(16),
          paddingVertical: vs(10),
          borderTopWidth: 1,
          borderTopColor: colors.fieldBorder,
          backgroundColor: colors.white,
        }}
      >
        <TouchableOpacity
          accessibilityRole="button"
          onPress={handlePrev}
          disabled={currentIndex === 0}
          style={{
            flex: 1,
            paddingVertical: vs(12),
            alignItems: 'center',
            borderRadius: ms(8),
            borderWidth: 1,
            borderColor: colors.fieldBorder,
            marginRight: hs(8),
            opacity: currentIndex === 0 ? 0.7 : 1,
          }}
        >
          <Text
            style={{
              color: colors.inkMuted,
              fontSize: ms(16),
              fontWeight: '700',
            }}
          >
            Từ trước
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          accessibilityRole="button"
          onPress={
            currentIndex === words.length - 1
              ? () => setShowSubmitModal(true)
              : handleNext
          }
          style={{
            flex: 1,
            paddingVertical: vs(12),
            alignItems: 'center',
            borderRadius: ms(8),
            backgroundColor: colors.primaryAction,
            marginLeft: hs(8),
          }}
        >
          <Text
            style={{ color: colors.white, fontSize: ms(16), fontWeight: '700' }}
          >
            {currentIndex === words.length - 1 ? 'Hoàn thành' : 'Từ tiếp'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Grid Modal */}
      <QuestionGridModal
        visible={showGridModal}
        onClose={() => setShowGridModal(false)}
        title="Danh sách từ vựng"
        items={gridItems}
        showLegend={false}
        onSelectItem={(_item, idx) => {
          setShowGridModal(false);
          setCurrentIndex(idx);
        }}
      />

      {/* Submit Modal */}
      <SubmitConfirmModal
        visible={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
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
    </SafeAreaView>
  );
};
