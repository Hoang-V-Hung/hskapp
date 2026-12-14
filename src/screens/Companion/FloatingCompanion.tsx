/* eslint-disable no-magic-numbers -- Touch thresholds and layout dimensions in points. */
import type { Art } from '@/services/companions';

import { useIsFocused } from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';
import {
  AppState,
  type GestureResponderEvent,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

import { Paths } from '@/navigation/paths';
import type { RootTabParamList } from '@/navigation/types';
import { useReducedMotion } from '@/navigation/useReducedMotion';
import { useScreenBackHandler } from '@/navigation/useScreenBackHandler';
import { useTheme } from '@/theme';

import { StudyIcon } from '@/components/atoms/StudyIcon';

import { petArt } from '@/services/companions';

import { Action, ui } from './Controls';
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
  const [active, setActive] = useState(
    () => AppState.currentState === 'active',
  );
  const [position, setPosition] = useState<Point>();
  const [minimized, setMinimized] = useState(false);
  const visible = focused && active && !hidden;
  // Home and the game lobby already fetch this query.
  const observeOnly = tab === Paths.Home || tab === Paths.Game;
  const { data } = usePetOverview(1, visible && !observeOnly);
  const pet = data?.companions.find((item) => item.active);
  const { data: catalog } = usePetCatalog(
    data?.catalogVersion,
    visible && !!pet,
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
      <Buddy
        art={petArt(pet, catalog)}
        defaultTop={tab === Paths.Home ? 151 : 38}
        fed={data.hasFedToday}
        key={pet.id}
        minimized={minimized}
        name={pet.design.species.name}
        onMinimize={setMinimized}
        onOpen={onOpen}
        place={setPosition}
        position={position}
        tab={tab}
      />
    </View>
  );
}

function Buddy({
  art,
  defaultTop,
  fed,
  minimized,
  name,
  onMinimize,
  onOpen,
  place,
  position,
  tab,
}: {
  readonly art: Art;
  readonly defaultTop: number;
  readonly fed: boolean;
  readonly minimized: boolean;
  readonly name: string;
  readonly onMinimize: (value: boolean) => void;
  readonly onOpen: OpenGarden;
  readonly place: (value: Point) => void;
  readonly position: Point | undefined;
  readonly tab: keyof RootTabParamList;
}) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const [bounds, setBounds] = useState({ height: 0, width: 0 });
  const [tools, setTools] = useState(false);
  const [lastTab, setLastTab] = useState(tab);
  if (lastTab !== tab) {
    setLastTab(tab);
    setTools(false);
  }
  useEffect(() => {
    if (!tools) return;
    const timer = setTimeout(() => {
      setTools(false);
    }, 5500);
    return () => {
      clearTimeout(timer);
    };
  }, [tools]);
  useScreenBackHandler(() => {
    setTools(false);
    return true;
  }, tools);
  const size = minimized ? 46 : 110;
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
  const stripWidth = Math.min(238, bounds.width);
  return (
    <View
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
      {bounds.width > 0 && (
        <View
          onMoveShouldSetResponderCapture={({ nativeEvent }) =>
            Math.hypot(
              nativeEvent.pageX - start.current.x,
              nativeEvent.pageY - start.current.y,
            ) > (minimized ? 12 : 42)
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
          {minimized ? (
            <Pressable
              accessibilityLabel={'Hiện ' + name}
              accessibilityRole="button"
              onPress={() => {
                onMinimize(false);
              }}
              style={[
                ui.raised,
                { backgroundColor: colors.white, borderRadius: size / 2 },
              ]}
            >
              <SpiritArtwork animate={!reduced} art={art} size={size} />
            </Pressable>
          ) : (
            <TouchReaction
              art={art}
              enabled
              hint="Chạm để chơi, vuốt để âu yếm, kéo để di chuyển, giữ để hiện các nút chăm sóc"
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
          )}
        </View>
      )}
      {tools && !minimized ? (
        <View
          pointerEvents="box-none"
          style={[
            ui.line,
            {
              gap: 6,
              justifyContent: 'center',
              left: Math.max(
                0,
                Math.min(
                  bounds.width - stripWidth,
                  left + (size - stripWidth) / 2,
                ),
              ),
              position: 'absolute',
              top:
                top + size + 48 > bounds.height
                  ? Math.max(0, top - 46)
                  : top + size,
              width: stripWidth,
            },
          ]}
        >
          <Action
            disabled={fed}
            onPress={() => {
              open('feed');
            }}
            outline
            small
            title={fed ? 'Đã cho ăn' : 'Cho ăn'}
          />
          <Action
            onPress={() => {
              open();
            }}
            small
            title="Vào vườn"
          />
          <Pressable
            accessibilityLabel="Thu gọn linh thú"
            accessibilityRole="button"
            onPress={() => {
              setTools(false);
              onMinimize(true);
            }}
            style={[
              ui.raised,
              {
                alignItems: 'center',
                backgroundColor: colors.white,
                borderColor: colors.blueBorder,
                borderRadius: 20,
                borderWidth: 1,
                height: 40,
                justifyContent: 'center',
                width: 40,
              },
            ]}
          >
            <StudyIcon name="down" size={18} />
          </Pressable>
        </View>
      ) : undefined}
    </View>
  );
}
function clamp(fraction: number) {
  return Math.max(0, Math.min(fraction, 1));
}
