import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, typography } from '@/design/tokens';

type FamilyPhotoProps = {
  /** photo_uri from a family_entities row, e.g. 'seed/sunita.jpg'. */
  uri?: string | null;
  /** Person's name — drives the initials placeholder and the a11y label. */
  name: string;
  size?: number;
};

/** URIs the app can actually load. Bare seed paths ('seed/sunita.jpg') can't. */
const LOADABLE_URI = /^(https?:|file:|data:|content:|asset:)/i;

/**
 * A family member's photo, with a graceful fallback.
 *
 * The seed data references files like 'seed/sunita.jpg' that are not bundled
 * yet (see assets/seed/README.md). Rather than failing to load, this shows an
 * initials tile until a real photo URI is supplied.
 */
export function FamilyPhoto({ uri, name, size = 96 }: FamilyPhotoProps) {
  const [failed, setFailed] = useState(false);
  const canLoad = !!uri && LOADABLE_URI.test(uri) && !failed;
  const initial = name.trim().charAt(0).toUpperCase() || '?';

  const box = { width: size, height: size, borderRadius: Math.round(size / 8) };

  if (canLoad) {
    return (
      <Image
        source={{ uri: uri! }}
        onError={() => setFailed(true)}
        style={[styles.image, box]}
        contentFit="cover"
        accessible
        accessibilityLabel={`Photo of ${name}`}
      />
    );
  }

  return (
    <View
      style={[styles.placeholder, box]}
      accessible
      accessibilityLabel={`Photo of ${name} not available yet`}
    >
      <Text style={[styles.initial, { fontSize: Math.round(size / 2.2) }]}>{initial}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: colors.surface,
  },
  placeholder: {
    backgroundColor: colors.slate,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontFamily: typography.fontFamilyBold,
    color: colors.surface,
  },
});
