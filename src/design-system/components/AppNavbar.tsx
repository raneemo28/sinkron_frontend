import React from 'react';
import { View, Text, TouchableOpacity, Image, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing } from '../tokens';
import { useTranslation } from 'react-i18next';

interface AppNavbarProps {
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  backgroundColor?: string;
  titleColor?: string;
  iconSource?: any;
}

export function AppNavbar({
  title,
  showBack = false,
  onBack,
  rightSlot,
  backgroundColor = colors.primary,
  titleColor = colors.textInverse,
  iconSource = require('../../../assets/icon.png'),
}: AppNavbarProps) {
  const insets = useSafeAreaInsets();
  const { i18n } = useTranslation();
  const backArrow = i18n.language === 'ar' ? '→' : '←';

  return (
    <View style={[styles.navbar, { paddingTop: insets.top, paddingBottom: spacing.md, backgroundColor }]}>
      {showBack ? (
        <TouchableOpacity style={styles.navBack} onPress={onBack}>
          <Text style={[styles.navBackText, { color: titleColor }]}>{backArrow}</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.navBack} />
      )}
      <View style={styles.navbarTitleRow}>
        <Image source={iconSource} style={styles.navIcon} />
        {title && <Text style={[styles.navbarTitle, { color: titleColor }]}>{title}</Text>}
      </View>
      <View style={styles.navMenu}>{rightSlot}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  navbar: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  navBack: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  navBackText: { fontSize: 20, fontWeight: 'bold' },
  navIcon: { width: 24, height: 24, resizeMode: 'contain' },
  navbarTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1, justifyContent: 'center' },
  navbarTitle: { fontSize: 18, fontWeight: 'bold' },
  navMenu: { width: 32, alignItems: 'flex-end', justifyContent: 'center' },
});
