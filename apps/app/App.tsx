import React, { createContext, useContext, useState } from 'react';
import { TouchableOpacity, Text, useColorScheme } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import PostListScreen from './src/screens/PostListScreen';
import PostDetailScreen from './src/screens/PostDetailScreen';
import PostFormScreen from './src/screens/PostFormScreen';

export const PostsContext = createContext(null as any);
export const usePosts = () => useContext(PostsContext);

// Relative timestamp helper
export function timeAgo(dateString: string) {
  const parts = dateString.split('.');
  const date = new Date(+parts[2], +parts[1] - 1, +parts[0]);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  return dateString;
}

const Stack = createNativeStackNavigator();

const MOCK_POSTS = [
  { id: '1', title: 'This is a title', author: 'Leon', body: 'Hello there', tags: ['Some', 'tag', 'here'], date: '23.3.2026' },
  { id: '2', title: 'First Post', author: 'Leon', body: 'Hello', tags: ['Something'], date: '23.3.2026' },
];

function App() {
  const isDark = useColorScheme() === 'dark';
  const [posts, setPosts] = useState(MOCK_POSTS);

  const addPost = (p: any) => {
    const now = new Date();
    setPosts(prev => [...prev, {
      ...p,
      id: Date.now().toString(),
      date: `${now.getDate()}.${now.getMonth() + 1}.${now.getFullYear()}`,
    }]);
  };

  const updatePost = (id: string, p: any) => {
    setPosts(prev => prev.map(post => post.id === id ? { ...post, ...p } : post));
  };

  const deletePost = (id: string) => {
    setPosts(prev => prev.filter(post => post.id !== id));
  };

  return (
      <PostsContext.Provider value={{ posts, addPost, updatePost, deletePost, isDark }}>
        <NavigationContainer theme={isDark ? DarkTheme : DefaultTheme}>
          <Stack.Navigator>
            <Stack.Screen
              name="Posts"
              component={PostListScreen}
              options={({ navigation }) => ({
                title: 'Posts',
                headerRight: () => (
                  <TouchableOpacity onPress={() => navigation.navigate('PostForm', {})}>
                    <Text style={{ fontSize: 28, fontWeight: '300', color: isDark ? '#fff' : '#000' }}>+</Text>
                  </TouchableOpacity>
                ),
              })}
            />
            <Stack.Screen
              name="PostDetail"
              component={PostDetailScreen}
              options={{ title: 'Post' }}
            />
            <Stack.Screen
              name="PostForm"
              component={PostFormScreen}
              options={({ route }) => ({
                title: (route.params as any)?.postId ? 'Edit Post' : 'New Post',
              })}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </PostsContext.Provider>
  );
}

export default App;
