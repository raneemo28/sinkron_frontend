import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Alert } from 'react-native';
import { colors, spacing, typography } from '../../design-system/tokens';
import { getCategories, createCategory, updateCategory, deleteCategory } from '../../db/repositories/categoryRepository';
import { useTranslation } from 'react-i18next';

export default function CategoryManager() {
  const [categories, setCategories] = useState<any[]>([]);
  const [newName, setNewName] = useState('');
  const [editingCategory, setEditingCategory] = useState<any | null>(null);
  const [editName, setEditName] = useState('');
  const { t } = useTranslation();

  useEffect(() => {
    loadCategories();
  }, []);

  async function loadCategories() {
    const data = await getCategories();
    setCategories(data);
  }

  async function handleCreate() {
    if (!newName.trim()) return;
    await createCategory(newName.trim());
    setNewName('');
    await loadCategories();
  }

  function startEdit(category: any) {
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

  return (
    <View style={styles.container}>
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
            <View style={styles.item}>
              <View style={styles.itemInfo}>
                <Text style={styles.name}>{item.name}</Text>
              </View>
              <View style={styles.itemActions}>
                <TouchableOpacity style={styles.editBtn} onPress={() => startEdit(item)}>
                  <Text style={styles.editText}>{t('categories.edit')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.deleteBtn, item.hasHabits && styles.disabled]}
                  onPress={() => handleDelete(item.id, item.hasHabits)}
                  disabled={item.hasHabits}
                >
                  <Text style={styles.deleteText}>{t('common.delete')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.empty}>{t('categories.noCategoriesYet')}</Text>}
        />

      {editingCategory && (
        <View style={styles.editOverlay}>
          <View style={styles.editModal}>
            <Text style={styles.modalTitle}>{t('categories.editCategory')}</Text>
            <TextInput
              style={styles.input}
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
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.lg, position: 'relative' },
  header: { ...typography.h2, color: colors.textPrimary, marginBottom: spacing.md },
  createRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  input: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: spacing.md, backgroundColor: colors.surface, color: colors.textPrimary },
  addBtn: { width: 48, height: 48, borderRadius: 8, backgroundColor: colors.accentBlue, alignItems: 'center', justifyContent: 'center' },
  addText: { color: colors.textInverse, fontSize: 24, fontWeight: '600' },
  item: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing.md, backgroundColor: colors.surface, borderRadius: 8, marginBottom: spacing.sm },
  itemInfo: { flex: 1 },
  itemActions: { flexDirection: 'row', gap: spacing.sm },
  name: { fontSize: 16, fontWeight: '600', color: colors.textPrimary },
  editBtn: { paddingVertical: 8, paddingHorizontal: 12, backgroundColor: colors.accentBlue, borderRadius: 6 },
  editText: { color: colors.textInverse, fontSize: 14, fontWeight: '600' },
  deleteBtn: { paddingVertical: 8, paddingHorizontal: 12, backgroundColor: colors.accentRed, borderRadius: 6 },
  disabled: { opacity: 0.4 },
  deleteText: { color: colors.textInverse, fontSize: 14, fontWeight: '600' },
  empty: { textAlign: 'center', color: colors.textSecondary, marginTop: spacing.lg },
  editOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center', zIndex: 10 },
  editModal: { width: '85%', backgroundColor: colors.surface, borderRadius: 12, padding: spacing.lg },
  modalTitle: { ...typography.h3, color: colors.textPrimary, marginBottom: spacing.md },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.sm, marginTop: spacing.md },
  modalBtn: { paddingVertical: spacing.sm, paddingHorizontal: spacing.md, borderRadius: 8 },
  cancelBtn: { backgroundColor: colors.border },
  saveBtn: { backgroundColor: colors.accentBlue },
  cancelText: { color: colors.textPrimary, fontWeight: '600' },
  saveText: { color: colors.textInverse, fontWeight: '600' },
});