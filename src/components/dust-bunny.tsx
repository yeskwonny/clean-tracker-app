import { StyleSheet, View } from 'react-native';

// Placeholder dust bunny drawn with Views (grey round body, a few strands, two dot eyes)
// until the SVG asset from Figma lands (plan step 5).
export function DustBunny({ size = 40 }: { size?: number }) {
  const strand = { height: size * 0.28, top: -size * 0.12 };
  return (
    <View style={{ width: size, height: size }} accessible={false}>
      <View style={[styles.strand, strand, { left: size * 0.3, transform: [{ rotate: '-25deg' }] }]} />
      <View style={[styles.strand, strand, { left: size * 0.48 }]} />
      <View style={[styles.strand, strand, { left: size * 0.66, transform: [{ rotate: '25deg' }] }]} />
      <View style={[styles.body, { borderRadius: size / 2 }]}>
        <View style={styles.eyes}>
          <View style={[styles.eye, { width: size * 0.1, height: size * 0.1 }]} />
          <View style={[styles.eye, { width: size * 0.1, height: size * 0.1 }]} />
        </View>
      </View>
    </View>
  );
}

const GREY = '#B7BAC0';

const styles = StyleSheet.create({
  body: {
    ...StyleSheet.absoluteFill,
    backgroundColor: GREY,
    alignItems: 'center',
    justifyContent: 'center',
  },
  strand: {
    position: 'absolute',
    width: 2,
    borderRadius: 1,
    backgroundColor: GREY,
  },
  eyes: { flexDirection: 'row', gap: 6 },
  eye: { borderRadius: 99, backgroundColor: '#1F2023' },
});
