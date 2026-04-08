import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { usePosts } from '../../App';

const MAX_BODY = 500;

export default function PostFormScreen({ navigation, route }: any) {
  const { posts, addPost, updatePost, isDark } = usePosts();
  const postId = route.params?.postId;
  const existing = postId ? posts.find((p: any) => p.id === postId) : undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [author, setAuthor] = useState(existing?.author ?? '');
  const [body, setBody] = useState(existing?.body ?? '');
  const [tags, setTags] = useState(existing?.tags?.join(', ') ?? '');

  const handleSubmit = () => {
    const trimmedTitle = title.trim();
    const trimmedAuthor = author.trim();
    const trimmedBody = body.trim();

    if (trimmedTitle.length < 3) {
      Alert.alert('Validation', 'Title must be at least 3 characters.');
      return;
    }
    if (trimmedAuthor.length < 3) {
      Alert.alert('Validation', 'Author must be at least 3 characters.');
      return;
    }
    if (!trimmedBody) {
      Alert.alert('Validation', 'Body cannot be empty.');
      return;
    }
    if (trimmedBody.length > MAX_BODY) {
      Alert.alert('Validation', `Body cannot exceed ${MAX_BODY} characters.`);
      return;
    }

    const data = {
      title: trimmedTitle,
      author: trimmedAuthor,
      body: trimmedBody,
      tags: tags.split(',').map((t: any) => t.trim()).filter(Boolean),
    };

    if (existing) {
      updatePost(existing.id, data);
    } else {
      addPost(data);
    }
    navigation.goBack();
  };

  return (
    <ScrollView style={[styles.container, isDark && styles.containerDark]} contentContainerStyle={styles.content}>
      <Text style={[styles.label, isDark && styles.textDark]}>Title</Text>
      <TextInput
        style={[styles.input, isDark && styles.inputDark]}
        value={title}
        onChangeText={setTitle}
        placeholderTextColor={isDark ? '#888' : '#aaa'}
        placeholder="Post title"
      />

      <Text style={[styles.label, isDark && styles.textDark]}>Author</Text>
      <TextInput
        style={[styles.input, isDark && styles.inputDark]}
        value={author}
        onChangeText={setAuthor}
        placeholderTextColor={isDark ? '#888' : '#aaa'}
        placeholder="Author name"
      />

      <View style={styles.labelRow}>
        <Text style={[styles.label, isDark && styles.textDark]}>Body</Text>
        <Text style={[styles.counter, body.length > MAX_BODY && styles.counterOver]}>
          {body.length}/{MAX_BODY}
        </Text>
      </View>
      <TextInput
        style={[styles.input, styles.bodyInput, isDark && styles.inputDark]}
        value={body}
        onChangeText={setBody}
        multiline
        placeholderTextColor={isDark ? '#888' : '#aaa'}
        placeholder="Write your post..."
        maxLength={MAX_BODY}
      />

      <Text style={[styles.label, isDark && styles.textDark]}>Tags (comma-separated)</Text>
      <TextInput
        style={[styles.input, isDark && styles.inputDark]}
        value={tags}
        onChangeText={setTags}
        placeholderTextColor={isDark ? '#888' : '#aaa'}
        placeholder="tag1, tag2"
      />

      <TouchableOpacity style={styles.button} onPress={handleSubmit}>
        <Text style={styles.buttonText}>
          {existing ? 'Save Changes' : 'Create Post'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  containerDark: { backgroundColor: '#1c1c1e' },
  content: { padding: 16 },
  label: { fontSize: 14, fontWeight: '600', marginTop: 12, marginBottom: 4, color: '#000' },
  textDark: { color: '#fff' },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  counter: { fontSize: 13, color: '#888', marginTop: 12 },
  counterOver: { color: '#e74c3c' },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    padding: 10,
    fontSize: 15,
    color: '#000',
  },
  inputDark: { borderColor: '#555', color: '#fff', backgroundColor: '#2c2c2e' },
  bodyInput: { height: 100, textAlignVertical: 'top' },
  button: {
    backgroundColor: '#c0392b',
    borderRadius: 6,
    padding: 14,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
