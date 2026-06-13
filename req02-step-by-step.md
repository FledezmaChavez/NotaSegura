# REQ-02 — Step-by-Step Explanation

This document walks through every file created or modified to implement REQ-02 (Create a note). It is written for someone new to React Native and Expo — every concept is explained as it appears.

---

## What REQ-02 needs to work

To let a user create a note, four things must exist:

1. **A place to store notes in memory** — the store.
2. **A navigator that can move between screens** — the layout.
3. **A button on the list screen to open the editor** — the FAB.
4. **The editor screen itself** — where the user types and saves.

We will go through each one in order.

---

## 1. The Store — `src/store/notes-store.tsx`

### What is a store?

A "store" is a central place that holds data your whole app can read and change. Think of it as a shared whiteboard — any screen can look at it or write on it.

In React, the standard way to build a store is with two built-in tools:

- **`useReducer`** — manages a list of notes and knows how to add, update, or delete them.
- **`createContext` + `useContext`** — makes that list available to every screen without passing it down manually through every component.

### The data shape — `Note` type

```ts
export type Note = {
  id: string;
  title: string;
  content: string;
  createdAt: number; // milliseconds since epoch (Date.now())
  updatedAt: number;
};
```

This describes what a single note looks like. TypeScript uses this as a contract — if you try to create a note without a `title`, the compiler will tell you immediately.

### The reducer — what is it?

A reducer is a pure function that takes the current state and an action, and returns the new state. It never mutates — it always returns a fresh copy.

```ts
type Action =
  | { type: 'CREATE'; payload: { title: string; content: string } }
  | { type: 'UPDATE'; payload: { id: string; title: string; content: string } }
  | { type: 'DELETE'; payload: { id: string } };
```

This says: there are exactly three things you can do to notes. The `|` means "or". TypeScript will warn you if you try to dispatch something that is not on this list.

```ts
function reducer(state: Note[], action: Action): Note[] {
  switch (action.type) {
    case 'CREATE': {
      const now = Date.now();
      return [
        { id: crypto.randomUUID(), ...action.payload, createdAt: now, updatedAt: now },
        ...state,
      ];
    }
    ...
  }
}
```

On CREATE:
- `Date.now()` returns the current time as a number (milliseconds). This is used as the timestamp.
- `crypto.randomUUID()` generates a unique string ID like `"f47ac10b-58cc-4372-a567-0e02b2c3d479"`. No two notes will ever have the same ID.
- `[newNote, ...state]` places the new note at the front of the array (most recent first).

### The Context — making data global

```ts
const NotesContext = createContext<NotesContextValue | null>(null);
```

Think of Context as a pipe that runs from a parent component all the way down to any child, no matter how deep, without passing props at each level. We create the pipe here, but it starts empty (`null`).

```ts
export function NotesProvider({ children }: { children: ReactNode }) {
  const [raw, dispatch] = useReducer(reducer, []);
  ...
  return (
    <NotesContext.Provider value={{ notes, createNote, updateNote, deleteNote }}>
      {children}
    </NotesContext.Provider>
  );
}
```

`NotesProvider` is a component that wraps its children and puts the store into the pipe. Any component inside it can read from the pipe. The initial state is `[]` (empty array — no notes on launch).

```ts
const notes = useMemo(
  () => [...raw].sort((a, b) => b.updatedAt - a.updatedAt),
  [raw]
);
```

`useMemo` recomputes only when `raw` changes. It sorts notes so the most recently modified one is always at the top. `b.updatedAt - a.updatedAt` is descending order (larger number = more recent).

### The hook — how screens read the store

```ts
export function useNotes() {
  const ctx = useContext(NotesContext);
  if (!ctx) throw new Error('useNotes must be used within NotesProvider');
  return ctx;
}
```

Any screen calls `const { notes, createNote } = useNotes()` and gets access to the store. The guard (`if (!ctx)`) throws a clear error if someone forgets to wrap the app with `NotesProvider`.

---

## 2. The Layout — `src/app/_layout.tsx`

### What is a layout file?

In expo-router, `_layout.tsx` is the root configuration file for navigation. It runs before any screen renders. Think of it as the frame around a painting — every screen is painted inside this frame.

### Before (tabs)

```tsx
<ThemeProvider value={...}>
  <AnimatedSplashOverlay />
  <AppTabs />          {/* ← two tabs at the bottom */}
</ThemeProvider>
```

The original app had two tabs (Home and Explore) side by side at the bottom.

### After (stack + store)

```tsx
<NotesProvider>
  <ThemeProvider value={...}>
    <AnimatedSplashOverlay />
    <Stack screenOptions={{ headerShown: false }} />
  </ThemeProvider>
</NotesProvider>
```

Two changes:

**`<NotesProvider>` wraps everything.**
Now every screen inside the app can call `useNotes()` and it will find the store. If this wrapper were missing, `useNotes()` would throw the guard error above.

**`<Stack>` replaces `<AppTabs>`.**
A Stack navigator works like a stack of cards. You push a new screen on top, you pop it off to go back. This is the right model for notes: list → editor → back to list. A tab bar would mean both screens are always "alive" side by side — that doesn't match the flow.

`screenOptions={{ headerShown: false }}` hides the default navigation bar on every screen. Each screen will draw its own custom header instead (like `EditorHeader`).

---

## 3. The FAB — `src/components/notes/fab.tsx` and `fab.web.tsx`

### What is a FAB?

FAB stands for Floating Action Button — the circular `+` button that floats over the content, usually at the bottom right. It is the primary call-to-action.

### Why two files?

Expo resolves platform-specific files automatically:

- On a phone (iOS or Android), it imports `fab.tsx`
- On a browser, it imports `fab.web.tsx`

You never write an `if (Platform.OS === 'web')` — you just have two files and Expo picks the right one.

The difference between them is the bottom offset:

**Native (`fab.tsx`)**
```ts
bottom: insets.bottom + BottomTabInset + Spacing.three,
```

On a phone the screen has a "safe area" at the bottom (the home indicator bar on iPhone, the gesture area on Android). `useSafeAreaInsets()` gives you that measurement. Without it, the FAB would be hidden under the home bar.

**Web (`fab.web.tsx`)**
```ts
bottom: Spacing.four,
```

Browsers don't have a home bar, so the FAB just sits a fixed distance from the bottom edge.

### The button itself

```tsx
<Pressable
  onPress={onPress}
  style={[styles.fab, { backgroundColor: theme.text }]}>
  <SymbolView name={{ ios: 'plus', android: 'add', web: 'add' }} size={24} tintColor={theme.background} />
</Pressable>
```

- `Pressable` is a React Native component that responds to taps. It replaces `TouchableOpacity` in modern React Native.
- `SymbolView` (from `expo-symbols`) renders a platform icon: SF Symbol `plus` on iOS, Material Icon `add` on Android/web.
- `theme.text` as background and `theme.background` as icon color gives an inverted pill that works in both light and dark mode.
- `position: 'absolute'` in the style sheet takes the button out of the normal flow and lets it float over content.

---

## 4. The Editor Header — `src/components/notes/editor-header.tsx`

### What it does

This is the custom top bar of the editor screen. It replaces the default Stack header (which we hid with `headerShown: false`). It has three zones:

```
[ ← back ]   [ New Note / Edit Note ]   [ 🗑 ] [ ✓ ]
```

### Props

```ts
type Props = {
  isNew: boolean;    // true when creating, false when editing
  onSave: () => void;
  onDelete?: () => void;  // optional — not shown when creating
  canSave: boolean;  // false when both fields are empty
};
```

The `?` on `onDelete` means it can be `undefined`. When it is undefined (create mode), the delete button is not rendered at all.

### Save button disabled state

```tsx
<Pressable
  onPress={onSave}
  disabled={!canSave}
  style={[styles.iconButton, !canSave && styles.disabled]}>
```

`disabled={!canSave}` makes the button untappable. `!canSave && styles.disabled` applies `opacity: 0.4` to make it look greyed out. Both effects together fulfill the spec: "Save button disabled when both fields are empty."

### Back navigation

```tsx
<Pressable onPress={() => router.back()}>
```

`router.back()` from expo-router pops the current screen off the stack, returning to the previous screen (the notes list).

---

## 5. The Editor Screen — `src/app/note/[id].tsx`

### What is a dynamic route?

The filename `[id]` is a dynamic segment. The brackets tell expo-router: "this screen can receive any value in that position of the URL."

- Navigate to `/note/new` → `id` is `"new"`
- Navigate to `/note/f47ac10b-...` → `id` is `"f47ac10b-..."`

One file handles both create and edit modes.

### Reading the route parameter

```ts
const { id } = useLocalSearchParams<{ id: string }>();
const isNew = id === 'new';
```

`useLocalSearchParams` is the expo-router hook that reads the URL segment. We use `id === 'new'` as the flag to decide which mode we are in. No extra state needed.

### Loading existing content (edit mode)

```ts
const existing = isNew ? null : (notes.find(n => n.id === id) ?? null);
const [title, setTitle] = useState(existing?.title ?? '');
const [content, setContent] = useState(existing?.content ?? '');
```

- In create mode, `existing` is `null` and both inputs start empty.
- In edit mode, `notes.find(...)` looks up the note by id and pre-fills the inputs.
- `??` is the nullish coalescing operator: `existing?.title ?? ''` means "use the title if it exists, otherwise use an empty string."
- `useState` initializes with the found value. The editor is now pre-filled.

### The save guard

```ts
const canSave = title.trim().length > 0 || content.trim().length > 0;
```

`.trim()` removes leading and trailing whitespace. A note with only spaces is treated as empty. `||` means at least one field must have real content.

### Saving

```ts
const handleSave = () => {
  if (!canSave) return;
  if (isNew) {
    createNote(title.trim(), content.trim());
  } else if (existing) {
    updateNote(existing.id, title.trim(), content.trim());
  }
  router.back();
};
```

This calls the right store function depending on mode, then goes back to the list. Because `notes` in the store is sorted by `updatedAt` descending, the note will appear at the top of the list immediately.

### The inputs

```tsx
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
  multiline
  textAlignVertical="top"
/>
```

`value` + `onChangeText` is the "controlled input" pattern: React owns the value, the input is just a display. Every keystroke calls `setTitle` or `setContent`, which re-renders with the new text.

`multiline` allows the content field to accept newlines. `textAlignVertical="top"` keeps the cursor at the top on Android (by default it centers vertically in multiline inputs).

`KeyboardAvoidingView` wraps both inputs — when the keyboard opens on a phone, it pushes the inputs up so they are not hidden behind the keyboard.

---

## 6. The Notes List — `src/app/index.tsx`

### Connecting to the store

```ts
const { notes } = useNotes();
```

One line. `notes` is the sorted array from the store. When you save a new note, the store updates, React re-renders this component, and the list refreshes automatically.

### Rendering the list

```tsx
<FlatList
  data={notes}
  keyExtractor={n => n.id}
  renderItem={({ item }) => <NoteRow note={item} />}
  ListEmptyComponent={<ThemedText>No notes yet</ThemedText>}
/>
```

`FlatList` is React Native's efficient list component. Unlike a simple `map()`, it only renders items that are visible on screen (virtualization), which matters when there are many notes.

- `data` — the array to render.
- `keyExtractor` — gives each row a unique key (required for React to track which items changed).
- `renderItem` — what to render for each item.
- `ListEmptyComponent` — shown automatically when `data` is an empty array.

### Navigating to create

```tsx
<FAB onPress={() => router.push('/note/new' as Href)} />
```

`router.push` adds a new screen on top of the stack. The URL `/note/new` matches the `[id]` route and passes `id = "new"`.

The `as Href` cast is temporary: expo-router generates its route type definitions in `expo-env.d.ts` when you first run `expo start`. That file is not committed to git, so TypeScript does not know about the `/note/[id]` route yet. The cast silences the error until the file is generated on first launch.

### The NoteRow component

```tsx
function NoteRow({ note }: { note: Note }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/note/[id]', params: { id: note.id } } as unknown as Href)}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement }
      ]}>
      <ThemedText numberOfLines={1} style={styles.rowTitle}>
        {note.title || 'Untitled'}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
        {note.content || '—'}
      </ThemedText>
    </Pressable>
  );
}
```

`style={({ pressed }) => [...]}` is a Pressable feature — the style function receives the current press state and you can change appearance while pressed. This gives immediate visual feedback.

`numberOfLines={1}` truncates long text with an ellipsis so every row has the same height.

---

## How all the pieces connect

```
NotesProvider (layout)
│
│  holds: [Note, Note, Note, ...]
│  exposes: createNote / updateNote / deleteNote
│
├── index.tsx (list screen)
│     reads:  useNotes() → notes[]
│     action: FAB tap → router.push('/note/new')
│
└── note/[id].tsx (editor screen)
      reads:  useNotes() → finds existing note by id
      action: save → createNote() or updateNote() → router.back()
                                                         │
                                              list re-renders with new note at top
```

---

## How to test REQ-02

```
npm run web
```

1. The list opens empty ("No notes yet").
2. Tap the **+** button — the editor opens with both fields empty and the header reads "New Note".
3. Try tapping the checkmark without typing — it should be greyed out and do nothing.
4. Type a title (e.g. "My first note"), tap the checkmark.
5. You are back at the list. The new note appears at the top.
6. Tap the **+** again, type only in the content field (no title) — saving works because at least one field has content.
