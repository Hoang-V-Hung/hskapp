import type { SurveyStepProps } from './SurveyQuestion';

import illustration from '@/theme/assets/images/survey_1.png';

import { levels, SurveyQuestion } from './SurveyQuestion';

export function SurveyStep1(props: SurveyStepProps) {
  return (
    <SurveyQuestion
      {...props}
      compactTitle
      extra="Người mới bắt đầu"
      image={illustration}
      options={levels}
      title="Trình độ HSK hiện tại của bạn là gì?"
    />
  );
}
