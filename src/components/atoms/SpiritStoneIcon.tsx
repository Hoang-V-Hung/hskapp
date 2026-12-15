import { Image } from 'react-native';

import stone from '@/theme/assets/images/companions/linh-thach-xanh-ice.webp';

export function SpiritStoneIcon({ size }: { readonly size: number }) {
  return (
    <Image
      accessible={false}
      fadeDuration={0}
      resizeMode="contain"
      source={stone}
      style={{ height: size, width: size }}
    />
  );
}
