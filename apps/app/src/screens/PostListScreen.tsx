import React, { useState } from 'react';
import { Alert, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { usePosts, timeAgo } from '../../App';

export default function PostListScreen({ navigation }: any) {
  const { posts, deletePost, isDark, user, refreshPosts } = usePosts();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshPosts();
    } finally {
      setRefreshing(false);
    }
  };

  const handleLongPress = (item: any) => {
    if (!user || Number(item.userId) !== user.id) {
      Alert.alert('Not allowed', 'You can only delete your own posts.');
      return;
    }
    Alert.alert('Delete Post', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deletePost(item.id);
          } catch (e) {
            Alert.alert('Error', e instanceof Error ? e.message : 'Could not delete');
          }
        },
      },
    ]);
  };

  if (posts.length === 0) {
    return (
      <View style={[styles.container, styles.empty, isDark && styles.containerDark]}>
        <Text style={[styles.emptyText, isDark && styles.textDark]}>No posts yet</Text>
        <Text style={[styles.emptyHint, isDark && styles.hintDark]}>Tap + to create your first post</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, isDark && styles.containerDark]}>
      <FlatList
        data={posts}
        keyExtractor={(item: any) => item.id}
        refreshing={refreshing}
        onRefresh={onRefresh}
        renderItem={({ item }: any) => (
          <TouchableOpacity
            style={[styles.row, isDark && styles.rowDark]}
            onPress={() => navigation.navigate('PostDetail', { postId: item.id })}
            onLongPress={() => handleLongPress(item)}
          >
            <Text style={[styles.title, isDark && styles.textDark]}>{item.title}</Text>
            <Text style={[styles.subtitle, isDark && styles.hintDark]}>
              {item.author} · {timeAgo(item.date)}
            </Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  containerDark: { backgroundColor: '#1c1c1e' },
  empty: { justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 18, fontWeight: '600', color: '#333' },
  emptyHint: { fontSize: 14, color: '#999', marginTop: 6 },
  row: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#ccc',
    backgroundColor: '#fff',
  },
  rowDark: { backgroundColor: '#1c1c1e', borderBottomColor: '#444' },
  title: { fontSize: 16, fontWeight: '600', color: '#000' },
  subtitle: { fontSize: 13, color: '#666', marginTop: 2 },
  textDark: { color: '#fff' },
  hintDark: { color: '#aaa' },
});
