import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { usePosts, timeAgo } from '../../App';

export default function PostDetailScreen({ navigation, route }: any) {
  const { posts, deletePost, isDark, user } = usePosts();
  const post = posts.find((p: any) => p.id === route.params.postId);
  const canManage = user && post && Number(post.userId) === user.id;

  if (!post) {
    return (
      <View style={[styles.container, isDark && styles.containerDark, { justifyContent: 'center', alignItems: 'center' }]}>
        <Text style={isDark ? styles.textDark : undefined}>Post not found</Text>
      </View>
    );
  }

  const handleDelete = () => {
    if (!canManage) {
      Alert.alert('Not allowed', 'You can only delete your own posts.');
      return;
    }
    Alert.alert('Delete Post', 'Are you sure you want to delete this post?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            navigation.goBack();
            await deletePost(post.id);
          } catch (e) {
            Alert.alert('Error', e instanceof Error ? e.message : 'Could not delete');
          }
        },
      },
    ]);
  };

  return (
    <ScrollView style={[styles.container, isDark && styles.containerDark]} contentContainerStyle={styles.content}>
      <Text style={[styles.title, isDark && styles.textDark]}>{post.title}</Text>
      <Text style={[styles.meta, isDark && styles.metaDark]}>
        By {post.author} · {timeAgo(post.date)}
      </Text>

      {post.tags.length > 0 && (
        <View style={styles.tagsRow}>
          {post.tags.map((tag: any, i: any) => (
            <View key={i} style={[styles.tag, isDark && styles.tagDark]}>
              <Text style={[styles.tagText, isDark && styles.textDark]}>{tag}</Text>
            </View>
          ))}
        </View>
      )}

      <Text style={[styles.body, isDark && styles.textDark]}>{post.body}</Text>

      {canManage ? (
        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
          <Text style={styles.buttonText}>Delete Post</Text>
        </TouchableOpacity>
      ) : (
        <Text style={[styles.hint, isDark && styles.metaDark]}>Only the author can delete this post.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  containerDark: { backgroundColor: '#1c1c1e' },
  content: { padding: 16 },
  title: { fontSize: 22, fontWeight: 'bold', color: '#000' },
  meta: { fontSize: 13, color: '#666', marginTop: 4 },
  metaDark: { color: '#aaa' },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 },
  tag: {
    backgroundColor: '#eee',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 6,
    marginBottom: 6,
  },
  tagDark: { backgroundColor: '#333' },
  tagText: { fontSize: 13, color: '#000' },
  body: { fontSize: 15, marginTop: 14, lineHeight: 22, color: '#000' },
  textDark: { color: '#fff' },
  hint: { fontSize: 13, color: '#888', marginTop: 16, fontStyle: 'italic' },
  deleteButton: {
    backgroundColor: '#e74c3c',
    borderRadius: 6,
    padding: 14,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
