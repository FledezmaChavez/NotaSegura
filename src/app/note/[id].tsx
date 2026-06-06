import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EditorHeader } from '@/components/notes/editor-header';
import { ThemedView } from '@/components/themed-view';
import { Fonts, Spacing } from '@/constants/theme'; // Fonts used in inline style
import { useTheme } from '@/hooks/use-theme';
import { useNotes } from '@/store/notes-store';

export default function NoteEditorScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const { notes, createNote, updateNote, deleteNote } = useNotes();
  const theme = useTheme();

  const existing = isNew ? null : (notes.find(n => n.id === id) ?? null);

  const [title, setTitle] = useState(existing?.title ?? '');
  const [content, setContent] = useState(existing?.content ?? '');

  const canSave = title.trim().length > 0 || content.trim().length > 0;

  const handleSave = async () => {
    if (!canSave) return;
    if (isNew) {
      await createNote(title.trim(), content.trim());
    } else if (existing) {
      await updateNote(existing.id, title.trim(), content.trim());
    }
    router.back();
  };

  const handleDelete = () => {
    if (existing) deleteNote(existing.id);
    router.back();
  };

  return (
    <ThemedView style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <SafeAreaView style={styles.safeArea}>
        <EditorHeader
          isNew={isNew}
          onSave={handleSave}
          onDelete={isNew ? undefined : handleDelete}
          canSave={canSave}
        />
        <KeyboardAvoidingView
          style={styles.keyboard}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <TextInput
            style={[styles.titleInput, { color: theme.text, fontFamily: Fonts?.sans }]}
            value={title}
            onChangeText={setTitle}
            placeholder="Title"
            placeholderTextColor={theme.textSecondary}
            returnKeyType="next"
          />
          <TextInput
            style={[styles.contentInput, { color: theme.text, fontFamily: Fonts?.sans }]}
            value={content}
            onChangeText={setContent}
            placeholder="Write your note…"
            placeholderTextColor={theme.textSecondary}
            multiline
            textAlignVertical="top"
          />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  keyboard: { flex: 1, paddingHorizontal: Spacing.three },
  titleInput: {
    fontSize: 24,
    fontWeight: '600',
    lineHeight: 32,
    paddingVertical: Spacing.three,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'transparent',
  },
  contentInput: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    paddingTop: Spacing.three,
  },
});
