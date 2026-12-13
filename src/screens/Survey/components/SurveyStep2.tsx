import type { SurveyStepProps } from './SurveyQuestion';

import illustration from '@/theme/assets/images/survey_2.png';

import { levels, SurveyQuestion } from './SurveyQuestion';

export function SurveyStep2(props: SurveyStepProps) {
  return (
    <SurveyQuestion
      {...props}
      image={illustration}
      options={levels}
      title={'Bạn mong muốn đạt trình độ\nHSK nào?'}
    />
  );
}
