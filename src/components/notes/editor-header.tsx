import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { Spacing } from '@/constants/theme';

type Props = {
  isNew: boolean;
  onSave: () => void;
  onDelete?: () => void;
  canSave: boolean;
};

export function EditorHeader({ isNew, onSave, onDelete, canSave }: Props) {
  const theme = useTheme();

  return (
    <ThemedView
      style={[styles.container, { borderBottomColor: theme.backgroundElement }]}>
      <Pressable onPress={() => router.back()} style={styles.iconButton} hitSlop={8}>
        <SymbolView
          name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
          size={22}
          tintColor={theme.text}
        />
      </Pressable>

      <ThemedText type="small" style={styles.label}>
        {isNew ? 'New Note' : 'Edit Note'}
      </ThemedText>

      <View style={styles.actions}>
        {!isNew && onDelete && (
          <Pressable onPress={onDelete} style={styles.iconButton} hitSlop={8}>
            <SymbolView
              name={{ ios: 'trash', android: 'delete', web: 'delete' }}
              size={22}
              tintColor={theme.text}
            />
          </Pressable>
        )}
        <Pressable
          onPress={onSave}
          disabled={!canSave}
          style={[styles.iconButton, !canSave && styles.disabled]}
          hitSlop={8}>
          <SymbolView
            name={{ ios: 'checkmark', android: 'done', web: 'done' }}
            size={22}
            tintColor={canSave ? theme.text : theme.textSecondary}
          />
        </Pressable>
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  label: {
    flex: 1,
    textAlign: 'center',
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  iconButton: {
    padding: Spacing.two,
  },
  disabled: {
    opacity: 0.4,
  },
});
