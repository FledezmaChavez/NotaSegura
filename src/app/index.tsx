import { router, type Href } from 'expo-router';
import { FlatList, Pressable, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FAB } from '@/components/notes/fab';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { type Note, useNotes } from '@/store/notes-store';

function NoteRow({ note }: { note: Note }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/note/[id]', params: { id: note.id } } as unknown as Href)}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement }]}>
      <ThemedText numberOfLines={1} style={styles.rowTitle}>
        {note.title || 'Untitled'}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
        {note.content || '—'}
      </ThemedText>
    </Pressable>
  );
}

export default function NotesScreen() {
  const { notes } = useNotes();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ThemedText type="subtitle" style={styles.heading}>
          Notes
        </ThemedText>
        <FlatList
          data={notes}
          keyExtractor={n => n.id}
          renderItem={({ item }) => <NoteRow note={item} />}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <ThemedText themeColor="textSecondary" style={styles.empty}>
              No notes yet
            </ThemedText>
          }
        />
      </SafeAreaView>
      <FAB onPress={() => router.push('/note/new' as Href)} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, maxWidth: MaxContentWidth, alignSelf: 'center', width: '100%' },
  heading: { paddingHorizontal: Spacing.three, paddingTop: Spacing.three, paddingBottom: Spacing.two },
  list: { gap: Spacing.one, paddingHorizontal: Spacing.three, paddingBottom: 80 },
  row: {
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: Spacing.half,
  },
  rowTitle: { fontWeight: '600' },
  empty: { textAlign: 'center', marginTop: Spacing.six },
});
