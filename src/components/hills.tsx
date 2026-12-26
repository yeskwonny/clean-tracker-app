import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

// Green hills along the bottom edge, behind the screen's content.
export function Hills() {
  return (
    <View
      style={styles.wrap}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <Svg width="100%" height="100%" viewBox="0 0 390 190" preserveAspectRatio="none">
        <Path d="M0 46q96-34 200-16t190-12v172H0z" fill="#CBD5B3" />
        <G fill="#A8B98E">
          <Circle cx={8} cy={112} r={38} />
          <Circle cx={52} cy={122} r={32} />
          <Circle cx={88} cy={136} r={22} />
          <Circle cx={384} cy={108} r={36} />
          <Circle cx={342} cy={122} r={30} />
          <Circle cx={306} cy={136} r={20} />
          <Path d="M0 130h108v60H0zM288 130h102v60H288z" />
        </G>
        <Path d="M0 142q200-22 390 0v48H0z" fill="#BAC99F" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 190 },
});
