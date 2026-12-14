import { useCallback, useState } from 'react';

import { useScreenBackHandler } from '@/navigation/useScreenBackHandler';

import { AppAlert } from '@/services/feedback/appAlert';

const prompts = {
  exam: [
    'Thoát bài thi HSK',
    'Bạn có chắc chắn muốn thoát? Kết quả làm bài hiện tại sẽ không được lưu.',
  ],
  practice: [
    'Thoát bài luyện tập',
    'Bạn có chắc chắn muốn thoát? Kết quả hiện tại sẽ không được lưu.',
  ],
  speaking: [
    'Thoát luyện tập',
    'Bạn có chắc muốn thoát? Kết quả hiện tại sẽ không được lưu.',
  ],
  writing: ['Thoát bài luyện tập', 'Bạn có chắc chắn muốn thoát?'],
} as const;

export function usePracticeDialogs() {
  const [dialog, setDialog] = useState<'grid' | 'submit'>();
  const closeDialog = useCallback(() => {
    setDialog(undefined);
  }, []);
  const openGrid = useCallback(() => {
    setDialog('grid');
  }, []);
  const openSubmit = useCallback(() => {
    setDialog('submit');
  }, []);
  return {
    closeDialog,
    gridDialog: { onClose: closeDialog, visible: dialog === 'grid' },
    openGrid,
    openSubmit,
    submitDialog: { onClose: closeDialog, visible: dialog === 'submit' },
  };
}

export function usePracticeExit(
  onBack: () => void,
  confirm: boolean,
  mode: keyof typeof prompts = 'practice',
) {
  const exit = () => {
    if (!confirm) {
      onBack();
      return;
    }
    const [title, message] = prompts[mode];
    AppAlert.confirm(title, message, [
      { style: 'cancel', text: 'Hủy' },
      { onPress: onBack, style: 'destructive', text: 'Thoát' },
    ]);
  };
  useScreenBackHandler(() => {
    exit();
    return true;
  });
  return exit;
}
