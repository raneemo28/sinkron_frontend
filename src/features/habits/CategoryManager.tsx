import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Alert, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radii, typography } from '../../design-system/tokens';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../../db/repositories/categoryRepository';
import { useTranslation } from 'react-i18next';

type CategoryManagerNavigation = { goBack: () => void };

type Category = {
  id: string;
  name: string;
  hasHabits?: boolean;
};

export default function CategoryManager({ navigation }: { navigation: CategoryManagerNavigation }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [newName, setNewName] = useState('');
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editName, setEditName] = useState('');
  const { t, i18n } = useTranslation();

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    const data = await getCategories();
    setCategories(data as Category[]);
  }

  async function handleCreate() {
    if (!newName.trim()) return;
    await createCategory(newName.trim());
    setNewName('');
    await loadCategories();
  }

  function startEdit(category: Category) {
    setEditingCategory(category);
    setEditName(category.name);
  }

  async function handleUpdate() {
    if (!editingCategory || !editName.trim()) return;
    await updateCategory(editingCategory.id, editName.trim());
    setEditingCategory(null);
    setEditName('');
    await loadCategories();
  }

  async function handleDelete(id: string, hasHabits: boolean) {
    if (hasHabits) {
      Alert.alert(t('categories.cannotDelete'), t('categories.cannotDeleteWithHabits'));
      return;
    }
    Alert.alert(t('categories.deleteCategory'), t('categories.deleteCategoryConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.delete'), style: 'destructive', onPress: async () => { await deleteCategory(id); await loadCategories(); } },
    ]);
  }

  const backArrow = i18n.language === 'ar' ? '→' : '←';

  return (
    <View style={styles.container}>
      <View style={styles.navbar}>
        <TouchableOpacity style={styles.navBack} onPress={navigation.goBack}>
          <Text style={styles.navBackText}>{backArrow}</Text>
        </TouchableOpacity>
        <View style={styles.navbarTitleRow}>
          <Image source={require('../../../assets/icon.png')} style={styles.navIcon} />
          <Text style={styles.navbarTitle}>{t('app.name', 'Sinkron')}</Text>
        </View>
        <View style={styles.navPlaceholder} />
      </View>

      <View style={styles.content}>
        <Text style={styles.header}>{t('categories.categories')}</Text>

        <View style={styles.createRow}>
          <TextInput
            style={styles.input}
            placeholder={t('categories.newCategoryName')}
            value={newName}
            onChangeText={setNewName}
            placeholderTextColor={colors.textSecondary}
          />
          <TouchableOpacity style={styles.addBtn} onPress={handleCreate}>
            <Text style={styles.addText}>+</Text>
          </TouchableOpacity>
        </View>

        <FlatList
          data={categories}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardInfo}>
                <Text style={styles.cardName}>{item.name}</Text>
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity style={styles.editBtn} onPress={() => startEdit(item)}>
                  <Ionicons name="pencil-outline" size={16} color={colors.textInverse} />
                  <Text style={styles.actionText}>{t('categories.edit')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.deleteBtn, item.hasHabits && styles.disabled]}
                  onPress={() => handleDelete(item.id, item.hasHabits ?? false)}
                  disabled={item.hasHabits}
                >
                  <Ionicons name="trash-outline" size={16} color={colors.textInverse} />
                  <Text style={styles.actionText}>{t('common.delete')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>{t('categories.noCategoriesYet')}</Text>}
          contentContainerStyle={styles.listContent}
        />

        {editingCategory && (
          <View style={styles.editOverlay}>
            <View style={styles.editModal}>
              <Text style={styles.modalTitle}>{t('categories.editCategory')}</Text>
              <TextInput
                style={styles.editInput}
                value={editName}
                onChangeText={setEditName}
                placeholder={t('categories.newCategoryName')}
                placeholderTextColor={colors.textSecondary}
              />
              <View style={styles.modalActions}>
                <TouchableOpacity style={[styles.modalBtn, styles.cancelBtn]} onPress={() => setEditingCategory(null)}>
                  <Text style={styles.cancelText}>{t('common.cancel')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.modalBtn, styles.saveBtn]} onPress={handleUpdate}>
                  <Text style={styles.saveText}>{t('common.save')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  navbar: {
    height: 56,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
  },
  navBack: { width: 32 },
  navBackText: { color: colors.textInverse, fontSize: 20, fontWeight: 'bold' },
  navIcon: { width: 24, height: 24, resizeMode: 'contain' },
  navbarTitleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  navbarTitle: { color: colors.textInverse, fontSize: 18, fontWeight: 'bold' },
  navPlaceholder: { width: 32 },
  content: { flex: 1, padding: spacing.lg },
  header: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.md },
  createRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  input: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, padding: spacing.md, backgroundColor: colors.surface, color: colors.textPrimary },
  editInput: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.md, padding: spacing.md, backgroundColor: colors.surface, color: colors.textPrimary, minHeight: 48 },
  addBtn: { width: 48, height: 48, borderRadius: radii.md, backgroundColor: colors.accentBlue, alignItems: 'center', justifyContent: 'center' },
  addText: { color: colors.textInverse, fontSize: 24, fontWeight: '600' },
  listContent: { paddingBottom: spacing.xl },
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.borderLight, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 16, fontWeight: '600', color: colors.textPrimary },
  cardActions: { flexDirection: 'row', gap: spacing.sm },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: colors.accentBlue, borderRadius: radii.sm },
  deleteBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: colors.accentRed, borderRadius: radii.sm },
  disabled: { opacity: 0.4 },
  actionText: { color: colors.textInverse, fontSize: 14, fontWeight: '600' },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing.xl },
  editOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  editModal: { width: '95%', backgroundColor: colors.surface, borderRadius: radii.lg, padding: spacing.xl },
  modalTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.md },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.md },
  modalBtn: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: radii.md },
  cancelBtn: { backgroundColor: colors.border },
  saveBtn: { backgroundColor: colors.accentBlue },
  cancelText: { color: colors.textPrimary, fontWeight: '600' },
  saveText: { color: colors.textInverse, fontWeight: '600' },
});
