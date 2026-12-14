import type { ReactNode } from 'react';
import type { ModalProps, StyleProp, ViewStyle } from 'react-native';

import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

type Props = {
  readonly animationType?: ModalProps['animationType'];
  readonly children: ReactNode;
  readonly onClose: () => void;
  readonly overlayStyle?: StyleProp<ViewStyle>;
  readonly panelStyle: StyleProp<ViewStyle>;
  readonly shadeOpacity?: number;
  readonly testID?: string;
  readonly visible: boolean;
};

export function DialogFrame({
  animationType = 'fade',
  children,
  onClose,
  overlayStyle = undefined,
  panelStyle,
  shadeOpacity = undefined,
  testID = undefined,
  visible,
}: Props) {
  const { backgrounds, layout } = useTheme();
  return (
    <Modal
      animationType={animationType}
      onRequestClose={onClose}
      transparent
      visible={visible}
    >
      <View
        style={[
          layout.flex_1,
          layout.itemsCenter,
          layout.justifyCenter,
          shadeOpacity == undefined && backgrounds.popupShade,
          overlayStyle,
        ]}
      >
        <Pressable
          accessible={false}
          onPress={onClose}
          style={[
            StyleSheet.absoluteFill,
            shadeOpacity != undefined && [
              backgrounds.mediaBackground,
              { opacity: shadeOpacity },
            ],
          ]}
          testID={testID ? testID + '-backdrop' : undefined}
        />
        <View
          accessibilityViewIsModal
          style={[
            backgrounds.dialogBackground,
            { maxHeight: '80%' },
            panelStyle,
          ]}
          testID={testID ? testID + '-dialog' : undefined}
        >
          {children}
        </View>
      </View>
    </Modal>
  );
}
