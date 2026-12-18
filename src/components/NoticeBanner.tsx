import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';

interface NoticeBannerProps {
  tone: 'info' | 'error';
  message: string;
}

export function NoticeBanner({ tone, message }: NoticeBannerProps) {
  const isError = tone === 'error';
  return (
    <View style={[styles.banner, isError ? styles.error : styles.info]}>
      <Text style={[styles.text, isError ? styles.errorText : styles.infoText]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  info: {
    backgroundColor: colors.infoBackground,
  },
  error: {
    backgroundColor: colors.dangerBackground,
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
  },
  infoText: {
    color: colors.infoText,
  },
  errorText: {
    color: colors.dangerText,
  },
});
