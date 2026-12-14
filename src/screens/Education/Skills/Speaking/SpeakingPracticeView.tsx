// @refresh reset
import { StudyIcon } from '@/components/atoms/StudyIcon';
import type {
  VoiceRecorderEvent,
  VoiceRecorderHandle,
} from '@/services/audio/VoiceRecorder';
import type { PronunciationAssessment } from '@/services/education/pronunciation';

import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AppState,
  PermissionsAndroid,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useStudyTimer } from '@/hooks/useStudyTimer';
import { hs, ms, useControlSizes, useTheme, vs } from '@/theme';

import IconButton from '@/components/atoms/IconButton';
import {
  QuestionGridModal,
  SubmitConfirmModal,
} from '@/screens/Education/components';

import { useAudioPlayback } from '@/services/audio/AudioProvider';
import { VoiceRecorder } from '@/services/audio/VoiceRecorder';
import { MAX_VOICE_RECORDING_MS } from '@/services/audio/voiceRecordingDocument';
import { educationApi } from '@/services/education/api';
import { assessPronunciation } from '@/services/education/pronunciation';
import { transformQuestionToSpeaking } from '@/services/education/transformers';
import { AppAlert } from '@/services/feedback/appAlert';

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
import {
  SpeakingPracticeQuestion,
  SpeakingPracticeResult,
  SpeakingReview,
} from '../../types';
import { SpeakingAssessmentFeedback } from './SpeakingAssessmentFeedback';

interface Props {
  hskLevel: number;
  topic: string;
  onBack: () => void;
  onSubmit: (result: SpeakingPracticeResult, review: SpeakingReview[]) => void;
}

type RecordState = 'idle' | 'preparing' | 'recording' | 'processing' | 'result';
type Recording = { durationMs: number; bytes: number; status: 'pending' | 'graded' | 'error'; assessment?: PronunciationAssessment; error?: string };

export const SpeakingPracticeView = ({ hskLevel, topic, onBack, onSubmit }: Props) => {
  const { colors } = useTheme();
  const controlSizes = useControlSizes();
  const [questions, setQuestions] = useState<SpeakingPracticeQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [recordState, setRecordState] = useState<RecordState>('idle');
  const [recordTime, setRecordTime] = useState(0);
  const { closeDialog, gridDialog, openGrid, openSubmit, submitDialog } =
    usePracticeDialogs();

  const [recordings, setRecordings] = useState<Record<string, Recording>>({});
  const assessmentRequests = useRef(new Map<string, AbortController>());
  const cancelAssessments = useCallback(() => {
    assessmentRequests.current.forEach(controller => controller.abort());
    assessmentRequests.current.clear();
    setRecordings(previous => Object.fromEntries(Object.entries(previous).map(([id, recording]) => [id,
      recording.status === 'pending' ? { ...recording, status: 'error' as const, error: 'Đã dừng chấm khi rời bài luyện. Bạn có thể thử chấm lại.' } : recording,
    ])));
  }, []);
  const [playingRecordingId, setPlayingRecordingId] = useState<string | null>(null);
  const recorder = useRef<VoiceRecorderHandle>(null);
  const recordingsRef = useRef(recordings);
  recordingsRef.current = recordings;
  const recordingRequest = useRef(0);
  const focused = useIsFocused();
  const focusedRef = useRef(focused);
  focusedRef.current = focused;
  useFocusEffect(useCallback(() => () => {
    recordingRequest.current++;
    recorder.current?.cancel();
    cancelAssessments();
    setRecordState(previous => previous === 'preparing' || previous === 'recording' || previous === 'processing' ? 'idle' : previous);
  }, [cancelAssessments]));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') cancelAssessments();
    });
    return () => subscription.remove();
  }, [cancelAssessments]);

  const [isLoading, setIsLoading] = useState(true);
  const studyTimer = useStudyTimer(!isLoading && questions.length > 0, 'practice_speaking');

  useEffect(() => {
    let cancelled = false;
    const fetchQuestions = async () => {
      try {
        setIsLoading(true);
        const entries = await educationApi.getPracticeQuestions({ hskLevel, topic, skill: 'SPEAKING' });
        if (!cancelled) {
          setQuestions(entries.map(({ question, fallbackAudioUrl }) => transformQuestionToSpeaking(question, fallbackAudioUrl)));
          setCurrentIndex(0);
          setRecordings({});
          setRecordState('idle');
        }
      } catch (err) {
        if (!cancelled) { setQuestions([]); console.warn('Failed to fetch speaking questions', err); }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    fetchQuestions();
    return () => { cancelled = true; };
  }, [hskLevel, topic]);

  const currentQ = questions[currentIndex];
  const audio = useAudioPlayback(currentQ?.audioUrl);
  const totalCount = questions.length;
  const currentRecording = currentQ ? recordings[currentQ.id] : undefined;
  const isCapturing = recordState === 'preparing' || recordState === 'recording' || recordState === 'processing';
  const answeredCount = Object.keys(recordings).length;
  const remainingCount = totalCount - answeredCount;
  const gradedCount = Object.values(recordings).filter(recording => recording.assessment).length;
  const isGrading = Object.values(recordings).some(recording => recording.status === 'pending');

  const gradeRecording = async (questionId: string) => {
    const question = questions.find(item => item.id === questionId);
    if (!question || !recorder.current || !focusedRef.current) return;
    assessmentRequests.current.get(questionId)?.abort();
    const controller = new AbortController();
    assessmentRequests.current.set(questionId, controller);
    setRecordings(previous => previous[questionId] ? { ...previous,
      [questionId]: { ...previous[questionId], status: 'pending', assessment: undefined, error: undefined },
    } : previous);
    try {
      const exported = await recorder.current.exportAudio(questionId);
      if (controller.signal.aborted) return;
      const assessment = await assessPronunciation(exported, question.character, controller.signal);
      if (controller.signal.aborted || assessmentRequests.current.get(questionId) !== controller) return;
      setRecordings(previous => previous[questionId] ? { ...previous,
        [questionId]: { ...previous[questionId], status: 'graded', assessment, error: undefined },
      } : previous);
    } catch (error) {
      if (controller.signal.aborted || assessmentRequests.current.get(questionId) !== controller) return;
      setRecordings(previous => previous[questionId] ? { ...previous,
        [questionId]: { ...previous[questionId], status: 'error', error: error instanceof Error ? error.message : 'Chưa chấm được bản ghi. Vui lòng thử lại.' },
      } : previous);
    } finally {
      if (assessmentRequests.current.get(questionId) === controller) assessmentRequests.current.delete(questionId);
    }
  };

  const handleExit = usePracticeExit(onBack, !isLoading && questions.length > 0, 'speaking');

  const requestMicrophonePermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
          {
            title: 'Quyền truy cập Microphone',
            message: 'Ứng dụng cần quyền sử dụng micro để ghi âm và nghe lại giọng của bạn.',
            buttonNeutral: 'Hỏi lại sau',
            buttonNegative: 'Từ chối',
            buttonPositive: 'Đồng ý',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        console.warn(err);
        return false;
      }
    }
    // iOS requests microphone access when the recorder starts capturing.
    return true;
  };

  const startRecording = async () => {
    if (!currentQ || isCapturing) return;
    const request = ++recordingRequest.current;
    setRecordState('preparing');
    const hasPermission = await requestMicrophonePermission();
    if (recordingRequest.current !== request) return;
    if (!focusedRef.current || AppState.currentState !== 'active') {
      setRecordState(currentRecording ? 'result' : 'idle');
      return;
    }
    if (!hasPermission) {
      setRecordState(currentRecording ? 'result' : 'idle');
      AppAlert.warning('Không có quyền truy cập', 'Vui lòng cấp quyền Microphone trong cài đặt để tiếp tục.');
      return;
    }

    audio.stop();
    setRecordTime(0);
    recorder.current?.start(currentQ.id);
  };

  const stopRecording = () => {
    setRecordState('processing');
    recorder.current?.stop();
  };

  const handleRecorderEvent = (event: VoiceRecorderEvent) => {
    if (event.type === 'playback') {
      setPlayingRecordingId(event.playing ? event.questionId ?? null : null);
      return;
    }
    if (event.type === 'error') {
      if (event.operation === 'recording') setRecordState(currentRecording ? 'result' : 'idle');
      AppAlert.error(event.operation === 'playback' ? 'Không thể nghe lại' : 'Không thể ghi âm', event.message || 'Vui lòng thử lại.');
      return;
    }
    if (event.questionId !== currentQ?.id) return;
    if (event.type === 'started') setRecordState('recording');
    if (event.type === 'progress') setRecordTime(Math.floor((event.durationMs || 0) / 1000));
    if (event.type === 'saving') setRecordState('processing');
    if (event.type === 'saved' && Number(event.bytes) > 0) {
      setRecordings(previous => ({ ...previous, [event.questionId!]: { durationMs: event.durationMs || 0, bytes: event.bytes!, status: 'pending' } }));
      setRecordState('result');
      void gradeRecording(event.questionId!);
    }
    if (event.type === 'cancelled') setRecordState(currentRecording ? 'result' : 'idle');
  };

  const selectQuestion = (index: number) => {
    recordingRequest.current++;
    recorder.current?.cancel();
    audio.stop();
    setCurrentIndex(index);
    setRecordTime(0);
    setRecordState(recordingsRef.current[questions[index].id] ? 'result' : 'idle');
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      selectQuestion(currentIndex + 1);
    } else {
      // Auto open submit modal when clicking next on the last question
      openSubmit();
    }
  };

  const handleConfirmSubmit = () => {
    if (isCapturing || isGrading) return;
    closeDialog();
    recorder.current?.cancel();
    const scores = Object.values(recordings).flatMap((recording) =>
      recording.assessment ? [recording.assessment.score] : [],
    );
    onSubmit(
      {
        score: scores.length
          ? Math.round(
              (scores.reduce((sum, value) => sum + value, 0) / scores.length) *
                10,
            ) / 10
          : null,
        recordedCount: answeredCount,
        gradedCount: scores.length,
        totalCount,
        assessmentStatus:
          scores.length === totalCount
            ? 'graded'
            : scores.length
              ? 'partial'
              : 'ungraded',
        durationInSeconds: studyTimer.takeSeconds(),
      },
      questions.map(({ id, character, pinyin, meaning }) => ({
        id,
        character,
        pinyin,
        meaning,
        recorded: Boolean(recordings[id]),
        score: recordings[id]?.assessment?.score,
      })),
    );
  };

  const handleRetry = () => {
    if (currentQ) {
      assessmentRequests.current.get(currentQ.id)?.abort();
      assessmentRequests.current.delete(currentQ.id);
      setRecordings(previous => previous[currentQ.id]?.status === 'pending' ? { ...previous,
        [currentQ.id]: { ...previous[currentQ.id], status: 'error', error: 'Bạn có thể ghi âm lại hoặc thử chấm lại bản ghi này.' },
      } : previous);
    }
    recorder.current?.pausePlayback();
    setRecordState('idle');
    setRecordTime(0);
  };

  const gridItems = useMemo(() => {
    if (!gridDialog.visible) return [];
    return questions.map((q, index) => ({
      id: q.id,
      index: index + 1,
      isAnswered: recordings[q.id] !== undefined,
      isCurrent: index === currentIndex,
    }));
  }, [gridDialog.visible, questions, recordings, currentIndex]);

  if (isLoading || !currentQ) {
    return <PracticeStatus loading={isLoading} onBack={onBack} />;
  }

  return (
    <PracticeScreen markActivity={studyTimer.markActivity}>
      <PracticeHeader
        completed={answeredCount}
        total={totalCount}
        title="Luyện tập kỹ năng nói"
        subtitle={`${answeredCount}/${totalCount} câu đã ghi âm`}
        onBack={handleExit}
        onOpenGrid={openGrid}
        onSubmit={openSubmit}
        submitLabel="Hoàn thành"
        disabled={isCapturing || isGrading}
      />

      <ScrollView
        style={{ backgroundColor: colors.primaryLight }}
        contentContainerStyle={practiceContent}
        showsVerticalScrollIndicator={false}
      >
        <PracticeHint>
          Nghe mẫu, nhấn micro rồi đọc to.
        </PracticeHint>
        <PracticePanel>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <PracticeNumber index={currentIndex + 1} />
            <Text
              style={{
                flex: 1,
                fontSize: 16,
                fontWeight: '700',
                color: colors.inkNavy,
              }}
            >
              Luyện phát âm
            </Text>
            <Text style={{ color: colors.primaryAction, fontWeight: '600' }}>
              {gradedCount}/{totalCount} đã chấm
            </Text>
          </View>
          <View style={{ paddingVertical: 18, alignItems: 'center' }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                marginBottom: vs(8),
              }}
            >
              <Text
                style={{
                  flexShrink: 1,
                  textAlign: 'center',
                  fontSize: ms(currentQ.character.length > 6 ? 30 : 44),
                  fontWeight: '600',
                  color: colors.inkNavy,
                }}
              >
                {currentQ.character}
              </Text>
              <IconButton
                accessibilityLabel={
                  audio.playing ? 'Tạm dừng phát âm mẫu' : 'Nghe phát âm mẫu'
                }
                accessibilityState={{
                  busy: audio.loading,
                  disabled: isCapturing,
                }}
                disabled={isCapturing}
                onPress={() => {
                  recorder.current?.pausePlayback();
                  audio.toggle();
                }}
                style={{
                  marginLeft: hs(8),
                  backgroundColor: colors.blueTint,
                  borderRadius: 24,
                }}
                renderIcon={(size, color) => (
                  <Svg width={size} height={size} viewBox="0 0 24 24">
                    <Path
                      d="M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07"
                      fill="none"
                      stroke={color}
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </Svg>
                )}
              />
            </View>
            <PinyinHint key={currentQ.id}>
              <Text
                style={{
                  fontSize: ms(16),
                  color: colors.inkNavy,
                  marginBottom: vs(4),
                }}
              >
                {currentQ.pinyin}
              </Text>
            </PinyinHint>
            <Text
              style={{
                fontSize: ms(14),
                color: colors.inkMuted,
                marginBottom: vs(32),
              }}
            >
              {currentQ.meaning}
            </Text>

            {(recordState === 'idle' || recordState === 'recording') && (
              <View style={{alignItems:'center',marginTop:vs(16)}}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={recordState === 'idle' ? 'Bắt đầu ghi âm' : 'Dừng ghi âm'}
                  onPress={recordState === 'idle' ? startRecording : stopRecording}
                  style={{
                    width:controlSizes.recordButton,
                    height:controlSizes.recordButton,
                    borderRadius:controlSizes.recordButton/2,
                    backgroundColor:recordState === 'idle' ? colors.primary : colors.red500,
                    justifyContent:'center',
                    alignItems:'center',
                    marginBottom:vs(12),
                  }}>
                  {recordState === 'idle' ? <StudyIcon name="mic" size={controlSizes.icon} color={colors.white}/> : (
                  <View
                    style={{
                      width: ms(16),
                      height: ms(16),
                      backgroundColor: colors.white,
                      borderRadius: ms(4),
                    }}
                  />
                  )}
                </TouchableOpacity>
                {recordState === 'idle' ? (
                  <Text style={{fontSize:ms(14),color:colors.inkMuted}}>Nhấn để ghi âm</Text>
                ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <View
                    style={{
                      width: ms(8),
                      height: ms(8),
                      borderRadius: ms(4),
                      backgroundColor: colors.red500,
                      marginRight: hs(6),
                    }}
                  />
                  <Text style={{ fontSize: ms(14), color: colors.inkMuted }}>
                    Đang ghi âm... {recordTime}s /{' '}
                    {MAX_VOICE_RECORDING_MS / 1000}s – bấm để dừng
                  </Text>
                </View>
                )}
              </View>
            )}

            {/* State: PROCESSING */}
            {(recordState === 'preparing' || recordState === 'processing') && (
              <View style={{ alignItems: 'center', marginTop: vs(16) }}>
                <Text
                  style={{
                    fontSize: ms(14),
                    color: colors.primaryAction,
                    fontWeight: '600',
                  }}
                >
                  {recordState === 'preparing'
                    ? 'Đang mở micro...'
                    : 'Đang lưu bản ghi...'}
                </Text>
              </View>
            )}

            {/* State: RESULT */}
            {recordState === 'result' && currentRecording && (
              <View
                style={{
                  alignItems: 'center',
                  width: '100%',
                  marginTop: vs(8),
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    marginBottom: vs(16),
                  }}
                >
                  <Text
                    accessibilityLiveRegion="polite"
                    style={{
                      flexShrink: 1,
                      fontSize: ms(22),
                      color: currentRecording.assessment
                        ? colors.primaryAction
                        : colors.inkMuted,
                      fontWeight: '700',
                    }}
                  >
                    {currentRecording.assessment
                      ? `${currentRecording.assessment.score}/100`
                      : currentRecording.status === 'pending'
                        ? 'Đang chấm...'
                        : 'Chưa chấm được'}
                  </Text>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={
                      playingRecordingId === currentQ.id
                        ? 'Tạm dừng bản ghi'
                        : 'Nghe giọng bạn'
                    }
                    onPress={() => {
                      audio.stop();
                      recorder.current?.togglePlayback(currentQ.id);
                    }}
                    style={{
                      marginLeft: hs(16),
                      minWidth: controlSizes.touchTarget,
                      minHeight: controlSizes.touchTarget,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Svg
                      height={controlSizes.smallIcon}
                      viewBox="0 0 24 24"
                      width={controlSizes.smallIcon}
                    >
                      <Path
                        d="M11 5L6 9H2v6h4l5 4V5zM15.54 8.46a5 5 0 0 1 0 7.07"
                        fill="none"
                        stroke={
                          playingRecordingId === currentQ.id
                            ? colors.primaryAction
                            : colors.inkMuted
                        }
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </Svg>
                    <Text
                      style={{
                        fontSize: ms(10),
                        color: colors.inkMuted,
                        fontWeight: '500',
                      }}
                    >
                      Giọng bạn
                    </Text>
                  </TouchableOpacity>
                </View>
                <SpeakingAssessmentFeedback
                  assessment={currentRecording.assessment}
                  pending={currentRecording.status === 'pending'}
                  error={currentRecording.error}
                  onRetry={() => {
                    void gradeRecording(currentQ.id);
                  }}
                />

                {/* Buttons */}
                <View
                  style={{
                    flexDirection: 'row',
                    gap: hs(12),
                    width: '100%',
                    marginTop: vs(8),
                  }}
                >
                  <PracticeAction icon="repeat" label="Đọc lại" onPress={handleRetry} variant="outline" />
                  <PracticeAction disabled={currentIndex === totalCount - 1 && isGrading}
                     icon="arrow" label={currentIndex < totalCount - 1 ? 'Tiếp theo' : 'Hoàn thành'}
                     onPress={handleNext} />
                </View>
              </View>
            )}
          </View>
        </PracticePanel>
      </ScrollView>

      {/* Submit Confirm Modal */}
      <SubmitConfirmModal
        {...submitDialog}
        onConfirm={handleConfirmSubmit}
        title="Hoàn thành bài luyện nói?"
        confirmButtonText="Hoàn thành"
        remainingCount={remainingCount}
        remainingWarningText={`Bạn còn ${remainingCount} câu chưa ghi âm. ${gradedCount}/${totalCount} câu đã được chấm. Điểm trung bình chỉ tính các câu đã chấm.`}
      />

      {/* Grid Modal */}
      <QuestionGridModal
        {...gridDialog}
        title="Danh sách câu luyện nói"
        items={gridItems}
        onSelectItem={(_item, index) => {
          selectQuestion(index);
        }}
      />
      <VoiceRecorder ref={recorder} onEvent={handleRecorderEvent} />
    </PracticeScreen>
  );
};
