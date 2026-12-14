import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useControlSizes, useTheme } from '@/theme';

import IconButton from '@/components/atoms/IconButton';
import InputError from '@/components/atoms/InputError';
import PopupCloseIcon from '@/components/atoms/PopupCloseIcon';

import { examRewardLabel, petsApi, readyAt } from '@/services/companions';
import { ExamResponseMismatchError, examsApi } from '@/services/exams/api';
import {
  examSaleIssue,
  payosEnabled,
  pendingExamPayments,
  trackedExamPayments,
} from '@/services/exams/purchases';
import { transformBackendExamToApp } from '@/services/exams/transformers';
import { AppAlert } from '@/services/feedback/appAlert';
import { isOffline } from '@/services/offline/store';

import { LearningBackHeader, SectionTitle } from '../../components/LearningUI';
import { ExamResult, HskExam } from '../../types';
import ExamPurchaseModal from './ExamPurchaseModal';
import { HskExamCard } from './HskExamCard';

type Props = {
  readonly examResults?: Record<string, ExamResult>;
  readonly hskLevel: number;
  readonly onBack: () => void;
  readonly onSelectExam?: (examId: string, durationMin: number) => void;
  readonly onViewResult?: (examId: string) => void;
};

const dialogTitle = { lineHeight: 26, padding: 24 };
const maximumDuration = 180;

export function HskExamListView({
  examResults = undefined,
  hskLevel,
  onBack,
  onSelectExam = undefined,
  onViewResult = undefined,
}: Props) {
  return (
    <ExamList
      examResults={examResults}
      hskLevel={hskLevel}
      key={hskLevel}
      onBack={onBack}
      onSelectExam={onSelectExam}
      onViewResult={onViewResult}
    />
  );
}

function ExamList({
  examResults = undefined,
  hskLevel,
  onBack,
  onSelectExam = undefined,
  onViewResult = undefined,
}: Props) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const controlSizes = useControlSizes();
  // Align the icon with the first line, regardless of how many lines the title wraps to.
  const closeButtonTop =
    dialogTitle.padding +
    (dialogTitle.lineHeight * fontScale - controlSizes.touchTarget) / 2;
  const [fullList, setFullList] = useState<HskExam[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const generation = useRef(0);
  const requestInFlight = useRef(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState(false);

  const [selectedExam, setSelectedExam] = useState<HskExam>();
  const [purchase, setPurchase] = useState<
    { id: number; visible: boolean } | undefined
  >(() => {
    const saved = payosEnabled ? pendingExamPayments(hskLevel)[0] : undefined;
    return saved ? { id: saved.examId, visible: !saved.state } : undefined;
  });
  const [ticket, setTicket] = useState<number>();
  const [reward, setReward] = useState<{ id: string; label: string }>();
  const paidId = purchase?.visible ? purchase.id : undefined;
  useEffect(() => {
    if (!paidId || isOffline()) return;
    const controller = new AbortController();
    void petsApi
      .overview(1, controller.signal)
      .then((garden) => {
        if (controller.signal.aborted) return;
        const pet = garden.companions.find((item) => item.active);
        const available =
          pet?.design.species.skill === 'exam' &&
          pet.tier !== 'baby' &&
          readyAt(pet, Date.parse(garden.serverNow));
        setTicket(available ? paidId : undefined);
      })
      .catch(() => {
        /* A missing pet service must not prevent normal checkout. */
      });
    return () => {
      controller.abort();
    };
  }, [paidId]);
  useEffect(() => {
    if (!selectedExam || isOffline()) return;
    const controller = new AbortController();
    const { id } = selectedExam;
    void petsApi
      .examReward(Number(id), controller.signal)
      .then((outcome) => {
        if (controller.signal.aborted) return;
        setReward({ id, label: examRewardLabel(outcome) });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setReward({
            id,
            label: 'Chưa thể kiểm tra lượt thưởng. Bạn vẫn có thể làm bài.',
          });
      });
    return () => {
      controller.abort();
    };
  }, [selectedExam]);
  const closePurchase = useCallback(() => {
    setTicket(undefined);
    setPurchase(undefined);
  }, []);
  const returnToList = useCallback(() => {
    setPurchase((current) =>
      current?.visible ? { ...current, visible: false } : current,
    );
  }, []);
  const refreshedExams = useRef(new Map<string, HskExam>());
  const updateExam = useCallback((detail: HskExam) => {
    refreshedExams.current.set(detail.id, detail);
    setFullList((list) =>
      list.map((item) => (item.id === detail.id ? detail : item)),
    );
  }, []);
  const [examTime, setExamTime] = useState<string>('');
  const [examTimeError, setExamTimeError] = useState<string>();

  const loadPage = useCallback(
    async (nextPage: number, requestGeneration: number) => {
      requestInFlight.current = true;
      try {
        const response = await examsApi.getExams({
          hskLevel,
          limit: 10,
          page: nextPage,
        });
        if (generation.current !== requestGeneration) return;
        const exams = response.data.map(
          (exam) =>
            refreshedExams.current.get(String(exam.id)) ??
            transformBackendExamToApp(exam, true),
        );
        setFullList((previous) =>
          nextPage === 1 ? exams : [...previous, ...exams],
        );
        setPage(nextPage);
        setTotalPages(response.totalPages);
      } catch (error) {
        if (generation.current === requestGeneration)
          AppAlert.error(
            'Không thể tải đề thi',
            error instanceof ExamResponseMismatchError
              ? error.message
              : 'Vui lòng kiểm tra kết nối và thử lại.',
          );
      } finally {
        if (generation.current === requestGeneration) {
          requestInFlight.current = false;
          setIsLoading(false);
          setIsLoadingMore(false);
          setRefreshing(false);
        }
      }
    },
    [hskLevel],
  );

  useEffect(() => {
    const requestGeneration = ++generation.current;
    void loadPage(1, requestGeneration);
    return () => {
      generation.current += 1;
    };
  }, [loadPage]);

  const handlePressExam = (item: HskExam) => {
    if (
      item.access?.canAttempt !== true &&
      payosEnabled &&
      item.totalQuestions &&
      !item.unsupportedSkills?.length
    ) {
      if (isOffline())
        AppAlert.info(
          'Đang ngoại tuyến',
          'Kết nối mạng để kiểm tra hoặc mua đề này.',
        );
      else setPurchase({ id: Number(item.id), visible: true });
      return;
    }
    const problem = examSaleIssue(item);
    if (problem || !item.access?.canAttempt) {
      AppAlert.warning(
        'Chưa thể làm đề',
        problem ?? 'Đề thi chưa được mở khóa.',
      );
      return;
    }
    setReward({
      id: item.id,
      label: isOffline()
        ? 'Đang ngoại tuyến · Chưa thể kiểm tra lượt thưởng.'
        : 'Đang kiểm tra lượt thưởng…',
    });
    setSelectedExam(item);
    setExamTimeError(undefined);
    setExamTime(item.timeLimit.toString());
  };

  const handleStartExam = () => {
    if (selectedExam) {
      const duration = Number(examTime);
      if (
        !/^\d+$/.test(examTime) ||
        !Number.isInteger(duration) ||
        duration < 1 ||
        duration > maximumDuration
      ) {
        setExamTimeError('Vui lòng nhập thời gian từ 1 đến 180 phút.');
        return;
      }
      onSelectExam?.(selectedExam.id, duration);
      setSelectedExam(undefined);
    }
  };

  const handleLoadMore = () => {
    if (!requestInFlight.current && page < totalPages) {
      setIsLoadingMore(true);
      void loadPage(page + 1, generation.current);
    }
  };

  const orders = new Map(
    trackedExamPayments(hskLevel).map(
      (order) => [order.examId, order.state ?? 'pending'] as const,
    ),
  );
  const refreshList = () => {
    if (refreshing) return;
    setRefreshing(true);
    refreshedExams.current.clear();
    void loadPage(1, ++generation.current);
  };

  // Keep the server's numbering even when a checkout moves a row between sections.
  const rows = React.useMemo(() => {
    const numbered = fullList.map((item, index) => ({
      item,
      ordinal: index + 1,
    }));
    const sample =
      numbered.find(({ item }) => /đề mẫu/i.test(item.name)) ??
      numbered.find(({ item }) => item.access?.isFree);
    const remaining = numbered.filter((row) => row !== sample);
    const purchased = remaining.filter(({ item }) => item.access?.isPurchased);
    const other = remaining.filter(({ item }) => !item.access?.isPurchased);
    return [
      ...(sample ? [{ ...sample, featured: true, heading: undefined }] : []),
      ...purchased.map((row, index) => ({
        ...row,
        featured: false,
        heading: index === 0 ? 'Đề thi đã mua' : undefined,
      })),
      ...other.map((row, index) => ({
        ...row,
        featured: false,
        heading:
          index === 0
            ? purchased.length > 0
              ? 'Đề thi khác'
              : 'Danh sách đề thi'
            : undefined,
      })),
    ];
  }, [fullList]);

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={{ backgroundColor: colors.studyPaper, flex: 1 }}
    >
      <LearningBackHeader
        onBack={onBack}
        title={`HSK ${hskLevel} · Đề thi thử`}
      />

      {isLoading && !purchase ? (
        <View
          style={{ alignItems: 'center', flex: 1, justifyContent: 'center' }}
        >
          <ActivityIndicator color={colors.studyBlue} size="large" />
        </View>
      ) : (
        <FlatList
          contentContainerStyle={{ paddingBottom: 20, paddingHorizontal: 12 }}
          data={rows}
          keyExtractor={({ item }) => item.id}
          ListEmptyComponent={
            isLoading ? undefined : (
              <View
                style={{ alignItems: 'center', gap: 12, paddingVertical: 44 }}
              >
                <Text style={{ color: colors.inkMuted }}>
                  Chưa có đề thi để hiển thị.
                </Text>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={refreshList}
                  style={{ padding: 12 }}
                >
                  <Text style={{ color: colors.studyBlue, fontWeight: '700' }}>
                    Tải lại
                  </Text>
                </TouchableOpacity>
              </View>
            )
          }
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.5}
          onRefresh={refreshList}
          refreshing={refreshing}
          renderItem={({ item: { featured, heading, item, ordinal } }) => (
            <>
              {heading ? <SectionTitle title={heading} /> : undefined}
              <HskExamCard
                featured={featured}
                item={item}
                onHistoryPress={() => onViewResult?.(item.id)}
                onPress={() => {
                  handlePressExam(item);
                }}
                order={orders.get(Number(item.id))}
                ordinal={ordinal}
                result={examResults?.[item.id]}
              />
            </>
          )}
          showsVerticalScrollIndicator={false}
          style={{ alignSelf: 'center', flex: 1, maxWidth: 560, width: '100%' }}
        />
      )}

      {purchase ? (
        <ExamPurchaseModal
          ticketAvailable={ticket === purchase.id}
          examId={purchase.id}
          key={purchase.id}
          level={hskLevel}
          listedExam={fullList.find((item) => Number(item.id) === purchase.id)}
          onClose={closePurchase}
          onExamChange={updateExam}
          onReturnToList={returnToList}
          visible={purchase.visible}
        />
      ) : undefined}

      {isLoadingMore ? (
        <View
          style={{
            alignItems: 'center',
            alignSelf: 'center',
            backgroundColor: 'rgba(17, 24, 39, 0.92)',
            borderRadius: 24,
            bottom: 24,
            flexDirection: 'row',
            paddingHorizontal: 16,
            paddingVertical: 10,
            position: 'absolute',
          }}
        >
          <ActivityIndicator
            color={colors.white}
            size="small"
            style={{ marginRight: 8 }}
          />
          <Text
            style={{ color: colors.white, fontSize: 14, fontWeight: '700' }}
          >
            Đang tải thêm...
          </Text>
        </View>
      ) : undefined}

      {/* Time Selection Modal */}
      <Modal
        animationType="fade"
        onRequestClose={() => {
          setSelectedExam(undefined);
        }}
        transparent
        visible={!!selectedExam}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => {
              Keyboard.dismiss();
            }}
            style={{
              alignItems: 'center',
              backgroundColor: 'rgba(0,0,0,0.5)',
              flex: 1,
              justifyContent: 'center',
            }}
          >
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => {}}
              style={{
                backgroundColor: colors.dialogBackground,
                borderRadius: 16,
                maxHeight: '90%',
                maxWidth: 420,
                position: 'relative',
                width: '80%',
              }}
            >
              <View
                style={{
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'center',
                  paddingHorizontal: 56,
                  paddingVertical: dialogTitle.padding,
                }}
              >
                <Text
                  accessibilityRole="header"
                  lineBreakStrategyIOS="standard"
                  style={{
                    color: colors.dialogText,
                    flex: 1,
                    fontSize: 18,
                    fontWeight: '700',
                    includeFontPadding: false,
                    lineHeight: dialogTitle.lineHeight,
                    minWidth: 0,
                    textAlign: 'center',
                  }}
                  textBreakStrategy="balanced"
                >
                  {selectedExam?.name}
                </Text>
                <IconButton
                  accessibilityLabel="Đóng chọn thời gian làm bài"
                  onPress={() => {
                    Keyboard.dismiss();
                    setSelectedExam(undefined);
                  }}
                  renderIcon={() => <PopupCloseIcon />}
                  style={{
                    position: 'absolute',
                    right: 8,
                    top: closeButtonTop,
                  }}
                />
              </View>
              <ScrollView
                bounces={false}
                contentContainerStyle={{
                  paddingBottom: 28,
                  paddingHorizontal: 24,
                }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                style={{ flexGrow: 0, flexShrink: 1 }}
              >
                {reward && reward.id === selectedExam?.id ? (
                  <Text
                    style={{
                      color: colors.blueAccent,
                      fontSize: 14,
                      marginBottom: 12,
                    }}
                  >
                    {reward.label}
                  </Text>
                ) : undefined}
                <Text
                  style={{
                    color: colors.dialogText,
                    fontSize: 14,
                    fontWeight: '700',
                    marginBottom: 8,
                  }}
                >
                  Thời gian (phút)
                </Text>

                <TextInput
                  keyboardType="numeric"
                  onChangeText={(value) => {
                    setExamTime(value);
                    setExamTimeError(undefined);
                  }}
                  style={{
                    backgroundColor: colors.dialogBackground,
                    borderColor: examTimeError
                      ? colors.red500
                      : colors.dialogBorder,
                    borderRadius: 8,
                    borderWidth: 1.5,
                    color: colors.dialogText,
                    fontSize: 16,
                    fontWeight: '600',
                    marginBottom: 4,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                  }}
                  value={examTime}
                />
                <InputError message={examTimeError} />
                <Text
                  style={{
                    color: colors.dialogText,
                    fontSize: 14,
                    marginBottom: 28,
                  }}
                >
                  Từ 1 đến 180 phút
                </Text>

                <TouchableOpacity
                  onPress={handleStartExam}
                  style={{
                    alignItems: 'center',
                    backgroundColor: colors.studyBlue,
                    borderRadius: 8,
                    paddingVertical: 14,
                  }}
                >
                  <Text
                    style={{
                      color: colors.white,
                      fontSize: 16,
                      fontWeight: '700',
                    }}
                  >
                    Bắt đầu làm bài
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            </TouchableOpacity>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}
