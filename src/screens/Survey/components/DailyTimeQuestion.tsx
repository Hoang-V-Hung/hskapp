import type { SurveyStepProps } from './SurveyQuestion';

import { useState } from 'react';
import DatePicker from 'react-native-date-picker';

import { useTheme } from '@/theme';
import illustration from '@/theme/assets/images/survey_3.png';

import { SurveyQuestion } from './SurveyQuestion';

const initialMinutes = 15;
const minutesPerHour = 60;
export function DailyTimeQuestion({ onNext, ...props }: SurveyStepProps) {
  const { colors } = useTheme();
  const [showOtherPicker, setShowOtherPicker] = useState(false);
  const [date, setDate] = useState(() => {
    const initialDate = new Date();
    initialDate.setHours(0, initialMinutes, 0, 0);
    return initialDate;
  });

  return (
    <>
      <SurveyQuestion
        {...props}
        extra="Khác"
        image={illustration}
        onExtra={() => {
          setShowOtherPicker(true);
        }}
        onNext={onNext}
        options={['15 phút', '30 phút', '45 phút']}
        title={
          'Mỗi ngày, bạn dự định dành bao\u00A0nhiêu phút\u00A0để luyện tập?'
        }
      />
      <DatePicker
        buttonColor={colors.primaryAction}
        cancelText="Hủy"
        confirmText="Xác nhận"
        date={date}
        locale="vi-VN"
        modal
        mode="time"
        onCancel={() => {
          setShowOtherPicker(false);
        }}
        onConfirm={(selectedDate) => {
          setShowOtherPicker(false);
          setDate(selectedDate);
          const hours = selectedDate.getHours();
          const minutes = selectedDate.getMinutes();
          const totalMinutes = hours * minutesPerHour + minutes;

          if (totalMinutes === 0) {
            onNext('0 phút');
          } else {
            let duration = '';
            if (hours > 0) duration += `${hours} giờ `;
            if (minutes > 0) duration += `${minutes} phút`;
            onNext(duration.trim());
          }
        }}
        open={showOtherPicker}
        title="Chọn thời gian luyện tập"
      />
    </>
  );
}
