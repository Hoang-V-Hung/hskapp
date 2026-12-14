import { useEffect, useState } from 'react';
import {
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Paths } from '@/navigation/paths';
import type { RootScreenProps } from '@/navigation/types';
import { useTheme } from '@/theme';
import currentLevelIllustration from '@/theme/assets/images/survey_1.png';
import targetLevelIllustration from '@/theme/assets/images/survey_2.png';

import { Logo } from '@/components/atoms';
import { SafeScreen } from '@/components/templates';

import { useUpdateStudyGoals } from '@/services/auth';
import { surveyStudyGoals } from '@/services/auth/survey';
import { AppAlert } from '@/services/feedback/appAlert';
import {
  getSurveyData,
  getUser,
  isAuthenticated,
  saveSurveyData,
  setCompletedSurvey,
  setPendingSurvey,
} from '@/services/storage';

import { DailyTimeQuestion } from './components/DailyTimeQuestion';
import { SurveyPaginator } from './components/SurveyPaginator';
import { levels, SurveyQuestion } from './components/SurveyQuestion';

const levelQuestions = [
  {
    compactTitle: true,
    extra: 'Người mới bắt đầu',
    field: 'currentLevel',
    image: currentLevelIllustration,
    title: 'Trình độ HSK hiện tại của bạn là gì?',
  },
  {
    field: 'targetLevel',
    image: targetLevelIllustration,
    title: 'Bạn mong muốn đạt trình độ\nHSK nào?',
  },
] as const;
const totalSteps = levelQuestions.length + 1;

const sizes = {
  artworkRatio: 0.78,
  gutterRatio: 0.055,
  logoRatio: 0.125,
  maxArtworkRatio: 0.45,
  maxLogo: 60,
  maxWidth: 520,
  minControlsHeight: 290,
  minImageHeight: 160,
  shortHeight: 610,
};

export default function Survey({ navigation }: RootScreenProps<Paths.Survey>) {
  const { backgrounds, colors, components, fonts, layout } = useTheme();
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const frameWidth = Math.min(
    width - insets.left - insets.right,
    sizes.maxWidth,
  );
  const available = height - insets.top - insets.bottom;
  const verticalPadding =
    available < sizes.shortHeight
      ? { paddingBottom: 16, paddingTop: 8 }
      : { paddingBottom: 44, paddingTop: 14 };
  const userId = getUser<{ id: number | string }>()?.id;
  const studyGoalsMutation = useUpdateStudyGoals();
  const [step, setStep] = useState(1);
  const [answers, setAnswers] = useState(
    () =>
      (userId == undefined ? undefined : getSurveyData(userId)) ?? {
        currentLevel: '',
        dailyTime: '',
        targetLevel: '',
      },
  );

  useEffect(() => {
    if (!isAuthenticated() || userId == undefined) {
      navigation.reset({
        index: 0,
        routes: [{ name: Paths.Login }],
      });
    }
  }, [navigation, userId]);

  const finishSurvey = (finalAnswers: typeof answers) => {
    if (
      !isAuthenticated() ||
      userId == undefined ||
      studyGoalsMutation.isPending
    )
      return;

    saveSurveyData(userId, finalAnswers);
    const finish = () => {
      if (getUser<{ id: number | string }>()?.id !== userId) return;
      setPendingSurvey(userId, false);
      setCompletedSurvey(userId);
      navigation.reset({ index: 0, routes: [{ name: Paths.MainTabs }] });
    };
    const goals = surveyStudyGoals(finalAnswers);
    if (Object.keys(goals).length === 0) {
      finish();
      return;
    }
    setPendingSurvey(userId, true);
    studyGoalsMutation.mutate(goals, {
      onError: (error) => {
        AppAlert.error(
          'Chưa lưu được khảo sát',
          `${error instanceof Error ? error.message : 'Vui lòng thử lại.'} Câu trả lời đã được giữ lại trên thiết bị.`,
        );
      },
      onSuccess: finish,
    });
  };

  const handleNext = (key: keyof typeof answers, value: string) => {
    if (studyGoalsMutation.isPending) return;
    const nextAnswers = { ...answers, [key]: value };
    setAnswers(nextAnswers);

    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      finishSurvey(nextAnswers);
    }
  };

  const handleSkip = () => {
    if (
      !isAuthenticated() ||
      userId == undefined ||
      studyGoalsMutation.isPending
    )
      return;
    saveSurveyData(userId, answers);
    setPendingSurvey(userId, Object.keys(surveyStudyGoals(answers)).length > 0);
    setCompletedSurvey(userId);
    navigation.reset({ index: 0, routes: [{ name: Paths.MainTabs }] });
  };

  if (!isAuthenticated() || userId == undefined) return undefined;

  const pending = studyGoalsMutation.isPending;
  const levelQuestion = levelQuestions.at(step - 1);
  const shared = {
    disabled: pending,
    frameWidth,
    imageHeight: Math.min(
      frameWidth * sizes.artworkRatio,
      available * sizes.maxArtworkRatio,
      Math.max(sizes.minImageHeight, available - sizes.minControlsHeight),
    ),
  };

  return (
    <SafeScreen style={backgrounds.white}>
      <StatusBar barStyle="dark-content" />
      <ScrollView
        contentContainerStyle={[
          layout.itemsCenter,
          layout.justifyCenter,
          { flexGrow: 1 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            layout.fullWidth,
            {
              flexGrow: 1,
              maxWidth: sizes.maxWidth,
              ...verticalPadding,
            },
          ]}
        >
          <View
            style={[
              layout.row,
              layout.itemsCenter,
              { paddingHorizontal: frameWidth * sizes.gutterRatio },
            ]}
          >
            <View style={[layout.flex_1, layout.itemsStart]}>
              {step > 1 && (
                <TouchableOpacity
                  accessibilityLabel="Quay lại"
                  accessibilityRole="button"
                  disabled={pending}
                  onPress={() => {
                    setStep(step - 1);
                  }}
                  style={[
                    layout.itemsCenter,
                    layout.justifyCenter,
                    { height: 44, marginLeft: -10, width: 44 },
                  ]}
                >
                  <Svg fill="none" height={24} viewBox="0 0 24 24" width={24}>
                    <Path
                      d="m16 4-8 8 8 8"
                      stroke={colors.inkNavy}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.75}
                    />
                  </Svg>
                </TouchableOpacity>
              )}
            </View>
            <Logo
              size={Math.min(frameWidth * sizes.logoRatio, sizes.maxLogo)}
              variant="brand"
            />
            <View style={[layout.flex_1, layout.itemsEnd]}>
              <TouchableOpacity
                accessibilityRole="button"
                disabled={pending}
                onPress={handleSkip}
                style={[layout.justifyCenter, { minHeight: 44 }]}
              >
                <Text
                  style={[
                    components.surveyAction,
                    fonts.primary,
                    fonts.alignRight,
                  ]}
                >
                  Bỏ qua
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          <View style={{ flexGrow: 1.2, minHeight: 16 }} />
          {levelQuestion ? (
            <SurveyQuestion
              {...shared}
              {...levelQuestion}
              key={levelQuestion.field}
              onNext={(value) => {
                handleNext(levelQuestion.field, value);
              }}
              options={levels}
              selected={answers[levelQuestion.field]}
            />
          ) : (
            <DailyTimeQuestion
              {...shared}
              onNext={(value) => {
                handleNext('dailyTime', value);
              }}
              selected={answers.dailyTime}
            />
          )}
          <View style={{ flexGrow: 1.6, minHeight: 22 }} />
          <SurveyPaginator currentStep={step} totalSteps={totalSteps} />
        </View>
      </ScrollView>
    </SafeScreen>
  );
}
