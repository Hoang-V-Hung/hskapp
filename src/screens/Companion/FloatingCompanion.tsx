/* eslint-disable no-magic-numbers -- Touch thresholds and layout dimensions in points. */
import type { Art } from '@/services/companions';

import { useIsFocused } from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';
import {
  AppState,
  type GestureResponderEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';

import { Paths } from '@/navigation/paths';
import type { RootTabParamList } from '@/navigation/types';
import { useReducedMotion } from '@/navigation/useReducedMotion';
import { useScreenBackHandler } from '@/navigation/useScreenBackHandler';
import { useTheme } from '@/theme';

import { StudyIcon, type StudyIconName } from '@/components/atoms/StudyIcon';

import { petArt } from '@/services/companions';

import { Label, ui } from './Controls';
import { SpiritArtwork } from './SpiritArt';
import { TouchReaction } from './TouchReaction';
import { usePetCatalog, usePetOverview } from './useGarden';

type OpenGarden = (page?: 'feed') => void;
type Point = { x: number; y: number };

export function FloatingCompanion({
  bottom,
  hidden,
  onOpen,
  tab,
  top,
}: {
  readonly bottom: number;
  readonly hidden: boolean;
  readonly onOpen: OpenGarden;
  readonly tab: keyof RootTabParamList;
  readonly top: number;
}) {
  const focused = useIsFocused();
  const { colors } = useTheme();
  const [active, setActive] = useState(
    () => AppState.currentState === 'active',
  );
  const [position, setPosition] = useState<Point>();
  const [parked, setParked] = useState(false);
  const visible = focused && active && !hidden;
  // Home and the game lobby already fetch this query.
  const observeOnly = tab === Paths.Home || tab === Paths.Game;
  const { data } = usePetOverview(1, visible && !observeOnly);
  const pet = data?.companions.find((item) => item.active);
  const { data: catalog } = usePetCatalog(
    data?.catalogVersion,
    visible && !!pet && !parked,
  );
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      setActive(state === 'active');
    });
    return () => {
      sub.remove();
    };
  }, []);
  if (!visible || !pet || !data) return;
  return (
    <View
      pointerEvents="box-none"
      style={[
        StyleSheet.absoluteFill,
        { bottom: bottom + 6, left: 6, right: 6, top: top + 6 },
      ]}
    >
      {parked ? (
        <Pressable
          accessibilityLabel={'Hiện ' + pet.design.species.name}
          accessibilityRole="button"
          hitSlop={6}
          onPress={() => {
            setParked(false);
          }}
          style={{
            alignItems: 'center',
            backgroundColor: colors.blueTint,
            borderColor: colors.blueBorder,
            borderRadius: 20,
            borderWidth: 1,
            height: 40,
            justifyContent: 'center',
            position: 'absolute',
            right: -4,
            top: '45%',
            width: 40,
          }}
        >
          <StudyIcon name="paw" size={21} />
        </Pressable>
      ) : (
        <Buddy
          art={petArt(pet, catalog)}
          defaultTop={tab === Paths.Home ? 151 : 38}
          fed={data.hasFedToday}
          key={pet.id}
          name={pet.design.species.name}
          onHide={() => {
            setParked(true);
          }}
          onOpen={onOpen}
          place={setPosition}
          position={position}
          tab={tab}
        />
      )}
    </View>
  );
}

function Buddy({
  art,
  defaultTop,
  fed,
  name,
  onHide,
  onOpen,
  place,
  position,
  tab,
}: {
  readonly art: Art;
  readonly defaultTop: number;
  readonly fed: boolean;
  readonly name: string;
  readonly onHide: () => void;
  readonly onOpen: OpenGarden;
  readonly place: (value: Point) => void;
  readonly position: Point | undefined;
  readonly tab: keyof RootTabParamList;
}) {
  const reduced = useReducedMotion();
  const [bounds, setBounds] = useState({ height: 0, width: 0 });
  const [tools, setTools] = useState(false);
  const [lastTab, setLastTab] = useState(tab);
  if (lastTab !== tab) {
    setLastTab(tab);
    setTools(false);
  }
  useScreenBackHandler(() => {
    setTools(false);
    return true;
  }, tools);
  const size = 110;
  const dx = Math.max(0, bounds.width - size);
  const dy = Math.max(0, bounds.height - size);
  const left = position ? position.x * dx : dx;
  const top = position ? position.y * dy : Math.min(defaultTop, dy);
  // Let a short stroke reach TouchReaction. A longer drag moves the same
  // mounted animation, so it doesn't restart or get replaced by a thumbnail.
  const start = useRef({ left: 0, top: 0, x: 0, y: 0 });
  const move = ({ nativeEvent: { pageX, pageY } }: GestureResponderEvent) => {
    const origin = start.current;
    place({
      x: clamp((origin.left + pageX - origin.x) / Math.max(1, dx)),
      y: clamp((origin.top + pageY - origin.y) / Math.max(1, dy)),
    });
  };
  const open: OpenGarden = (page) => {
    setTools(false);
    onOpen(page);
  };

  return (
    <View
      accessibilityViewIsModal={tools}
      onAccessibilityEscape={() => {
        setTools(false);
      }}
      onLayout={({
        nativeEvent: {
          layout: { height, width },
        },
      }) => {
        setBounds({ height, width });
      }}
      pointerEvents="box-none"
      style={StyleSheet.absoluteFill}
      testID="floating-companion-area"
    >
      {tools ? (
        <Pressable
          accessibilityLabel="Đóng menu linh thú"
          accessibilityRole="button"
          onPress={() => {
            setTools(false);
          }}
          style={StyleSheet.absoluteFill}
        />
      ) : undefined}
      {bounds.width > 0 && (
        <View
          onMoveShouldSetResponderCapture={({ nativeEvent }) =>
            Math.hypot(
              nativeEvent.pageX - start.current.x,
              nativeEvent.pageY - start.current.y,
            ) > 42
          }
          onResponderGrant={(event) => {
            setTools(false);
            move(event);
          }}
          onResponderMove={move}
          onStartShouldSetResponderCapture={({ nativeEvent }) => {
            start.current = {
              left,
              top,
              x: nativeEvent.pageX,
              y: nativeEvent.pageY,
            };
            return false;
          }}
          style={{ left, position: 'absolute', top }}
        >
          <TouchReaction
            art={art}
            enabled
            hint="Chạm để chơi, vuốt để âu yếm, kéo để di chuyển. Nhấn giữ để cho ăn, xem chi tiết hoặc ẩn."
            key={art.key + (art.animation ?? art.image ?? '')}
            label={'Vuốt ve ' + name}
            onHold={() => {
              setTools((current) => !current);
            }}
            reduced={reduced}
            side={size}
            subject="pet"
          >
            <SpiritArtwork animate={!reduced} art={art} size={size} />
          </TouchReaction>
        </View>
      )}
      {tools ? (
        <BuddyMenu
          bounds={bounds}
          fed={fed}
          left={left}
          onHide={onHide}
          open={open}
          size={size}
          top={top}
        />
      ) : undefined}
    </View>
  );
}

function BuddyMenu({
  bounds,
  fed,
  left,
  onHide,
  open,
  size,
  top,
}: {
  readonly bounds: { height: number; width: number };
  readonly fed: boolean;
  readonly left: number;
  readonly onHide: () => void;
  readonly open: OpenGarden;
  readonly size: number;
  readonly top: number;
}) {
  const { colors } = useTheme();
  const [height, setHeight] = useState(148);
  const width = Math.min(bounds.width, 166);
  const gap = 4;
  const right = left + size + gap;
  const beside =
    left >= width + gap
      ? left - width - gap
      : right + width <= bounds.width
        ? right
        : undefined;
  const x = beside ?? left + (size - width) / 2;
  const y =
    beside === undefined
      ? top + size + gap + height <= bounds.height
        ? top + size + gap
        : top - height - gap
      : top + (size - height) / 2;
  return (
    <View
      onLayout={({ nativeEvent }) => {
        setHeight(nativeEvent.layout.height);
      }}
      style={[
        ui.raised,
        {
          backgroundColor: colors.white,
          borderColor: colors.blueBorder,
          borderRadius: 16,
          borderWidth: 1,
          left: Math.max(0, Math.min(x, bounds.width - width)),
          maxHeight: bounds.height,
          padding: 4,
          position: 'absolute',
          top: Math.max(0, Math.min(y, bounds.height - height)),
          width,
        },
      ]}
    >
      <ScrollView bounces={false}>
        <MenuItem
          disabled={fed}
          icon="bowl"
          onPress={() => {
            open('feed');
          }}
          title={fed ? 'Đã cho ăn' : 'Cho ăn'}
        />
        <MenuItem
          icon="info"
          onPress={() => {
            open();
          }}
          title="Xem chi tiết"
        />
        <MenuItem icon="eyeOff" onPress={onHide} title="Ẩn" />
      </ScrollView>
    </View>
  );
}

function clamp(fraction: number) {
  return Math.max(0, Math.min(fraction, 1));
}

function MenuItem({
  disabled = false,
  icon,
  onPress,
  title,
}: {
  readonly disabled?: boolean;
  readonly icon: StudyIconName;
  readonly onPress: () => void;
  readonly title: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityLabel={title}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        ui.line,
        {
          backgroundColor: pressed ? colors.blueTint : colors.white,
          borderRadius: 12,
          minHeight: 46,
          paddingHorizontal: 10,
          paddingVertical: 6,
        },
      ]}
    >
      <StudyIcon
        color={disabled ? colors.infoBlue : colors.blueAccent}
        name={icon}
        size={20}
      />
      <Label bold color={disabled ? colors.infoBlue : colors.inkNavy}>
        {title}
      </Label>
    </Pressable>
  );
}
