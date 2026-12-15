import type { Prompt } from './useGarden';
import type { GestureResponderEvent } from 'react-native';

import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import ConfirmationDialog from '@/components/molecules/ConfirmationDialog';

import { formatLT } from '@/services/companions';

import { Label, ui } from './Controls';

export function GardenConfirmation({
  onClose,
  onConfirm,
  prompt,
}: {
  readonly onClose: () => void;
  readonly onConfirm: (quantity: number) => void;
  readonly prompt: Prompt;
}) {
  const { colors } = useTheme();
  const [quantity, setQuantity] = useState(1);
  const { button, message, offer, title } = prompt;
  return (
    <ConfirmationDialog
      buttons={[
        { onPress: onClose, secondary: true, text: 'Hủy' },
        {
          onPress: () => {
            onConfirm(quantity);
          },
          text: button,
        },
      ]}
      message={message}
      onClose={onClose}
      title={title}
      visible
    >
      {!!offer && (
        <View style={styles.summary}>
          <View style={ui.spread}>
            <Label>Đơn giá</Label>
            <Label bold>
              {formatLT(offer.price)} / {offer.unit}
            </Label>
          </View>
          <View style={ui.spread}>
            <Label>Số dư</Label>
            <Label bold>{formatLT(offer.balance)}</Label>
          </View>
          <View style={[styles.picker, { backgroundColor: colors.blueTint }]}>
            <View style={ui.spread}>
              <StepButton
                direction={-1}
                disabled={quantity <= 1}
                onPress={() => {
                  setQuantity((value) => Math.max(1, value - 1));
                }}
              />
              <View style={ui.fill}>
                <Label center size={13}>
                  Số lượng
                </Label>
                <Label bold center color={colors.primaryAction} size={21}>
                  {quantity} {offer.unit}
                </Label>
              </View>
              <StepButton
                direction={1}
                disabled={quantity >= offer.limit}
                onPress={() => {
                  setQuantity((value) => Math.min(offer.limit, value + 1));
                }}
              />
            </View>
            {offer.limit > 1 ? (
              <QuantitySlider
                maximum={offer.limit}
                onChange={setQuantity}
                value={quantity}
              />
            ) : (
              <Label center size={13}>
                {offer.balance < offer.price
                  ? 'Cần có ưu đãi để đủ số dư thanh toán.'
                  : `Số dư chỉ đủ mua 1 ${offer.unit} theo giá niêm yết.`}
              </Label>
            )}
          </View>
          <View style={ui.spread}>
            <Label bold size={16}>
              {offer.discount ? 'Tạm tính' : 'Tổng tiền'}
            </Label>
            <Label bold color={colors.blueAccent} size={19}>
              {formatLT(offer.price * quantity)}
            </Label>
          </View>
          {offer.discount || offer.limit > 1 ? (
            <Label center size={13}>
              {offer.discount
                ? 'Mỗi phần được thanh toán và xét ưu đãi riêng.'
                : 'Các món được thanh toán lần lượt. Nếu đơn bị gián đoạn, bạn vẫn giữ các món đã mua.'}
            </Label>
          ) : undefined}
        </View>
      )}
    </ConfirmationDialog>
  );
}

const pressedOpacity = 0.75;
function StepButton({
  direction,
  disabled,
  onPress,
}: {
  readonly direction: -1 | 1;
  readonly disabled: boolean;
  readonly onPress: () => void;
}) {
  const { colors } = useTheme();
  const increase = direction === 1;
  return (
    <Pressable
      accessibilityLabel={increase ? 'Tăng số lượng' : 'Giảm số lượng'}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.step,
        {
          backgroundColor:
            increase && !disabled ? colors.primaryAction : colors.white,
          borderColor: disabled ? colors.gray100 : colors.primaryAction,
          opacity: pressed ? pressedOpacity : 1,
        },
      ]}
    >
      <Label
        bold
        color={
          disabled
            ? colors.gray200
            : increase
              ? colors.white
              : colors.primaryAction
        }
        size={23}
      >
        {increase ? '+' : '−'}
      </Label>
    </Pressable>
  );
}

const radius = 11;
function QuantitySlider({
  maximum,
  onChange,
  value,
}: {
  readonly maximum: number;
  readonly onChange: (quantity: number) => void;
  readonly value: number;
}) {
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const travel = Math.max(0, width - 2 * radius);
  const position = ((value - 1) / (maximum - 1)) * travel;
  const select = ({ nativeEvent }: GestureResponderEvent) => {
    if (!travel || !Number.isFinite(nativeEvent.locationX)) return;
    const fraction = Math.max(
      0,
      Math.min(1, (nativeEvent.locationX - radius) / travel),
    );
    onChange(1 + Math.round(fraction * (maximum - 1)));
  };
  return (
    <View>
      <View
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        accessibilityLabel="Số lượng mua"
        accessibilityRole="adjustable"
        accessibilityValue={{ max: maximum, min: 1, now: value }}
        accessible
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'increment')
            onChange(Math.min(maximum, value + 1));
          if (nativeEvent.actionName === 'decrement')
            onChange(Math.max(1, value - 1));
        }}
        onLayout={({ nativeEvent }) => {
          setWidth(nativeEvent.layout.width);
        }}
        onResponderGrant={select}
        onResponderMove={select}
        onResponderTerminationRequest={() => false}
        onStartShouldSetResponder={() => true}
        style={styles.slider}
      >
        <View
          pointerEvents="none"
          style={[styles.track, { backgroundColor: colors.blueBorder }]}
        >
          <View
            style={[
              styles.fill,
              { backgroundColor: colors.blueAccent, width: position },
            ]}
          />
          <View
            style={[
              styles.thumb,
              {
                backgroundColor: colors.white,
                borderColor: colors.blueAccent,
                left: position - radius,
              },
            ]}
          />
        </View>
      </View>
      <View style={ui.spread}>
        <Label size={13}>1</Label>
        <Pressable
          accessibilityRole="button"
          hitSlop={8}
          onPress={() => {
            onChange(maximum);
          }}
        >
          <Label bold color={colors.blueAccent} size={13}>
            Tối đa {maximum}
          </Label>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { borderRadius: 3, height: 6 },
  picker: { borderRadius: 16, gap: 2, padding: 12 },
  slider: { height: 44, justifyContent: 'center', paddingHorizontal: radius },
  step: {
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    height: 44,
    justifyContent: 'center',
    width: 44,
  },
  summary: { gap: 12, marginTop: 16 },
  thumb: {
    borderRadius: radius,
    borderWidth: 3,
    height: radius * 2,
    position: 'absolute',
    width: radius * 2,
  },
  track: { borderRadius: 3, height: 6, justifyContent: 'center' },
});
