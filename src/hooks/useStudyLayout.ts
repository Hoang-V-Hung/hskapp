import { useWindowDimensions } from 'react-native';

const compactWidth = 360;
const tallRatio = 1.88;

export function useStudyLayout() {
  const { fontScale, height, width } = useWindowDimensions();
  return {
    compact: width < compactWidth,
    fontScale,
    tall: height / width > tallRatio,
    width,
  };
}
