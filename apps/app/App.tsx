import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import PostListScreen from './src/screens/PostListScreen';
import PostDetailScreen from './src/screens/PostDetailScreen';
import PostFormScreen from './src/screens/PostFormScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import { API_URL, AuthProvider, useAuth } from './src/auth/AuthContext';

export const PostsContext = createContext(null as any);
export const usePosts = () => useContext(PostsContext);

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

function normalizePosts(raw: any[]) {
  return raw.map(p => ({
    ...p,
    id: String(p.id),
    userId: typeof p.userId === 'number' ? p.userId : Number(p.userId),
    tags: typeof p.tags === 'string' ? p.tags.split(',').filter(Boolean) : p.tags,
  }));
}

const Stack = createNativeStackNavigator();
const AuthStack = createNativeStackNavigator();

function AuthNavigator() {
  return (
    <AuthStack.Navigator>
      <AuthStack.Screen name="Login" component={LoginScreen} options={{ title: 'Log in' }} />
      <AuthStack.Screen name="Register" component={RegisterScreen} options={{ title: 'Register' }} />
    </AuthStack.Navigator>
  );
}

function PostsDataProvider({ children }: { children: React.ReactNode }) {
  const { token, user } = useAuth();
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshPosts = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/posts`);
      const data = await res.json();
      setPosts(normalizePosts(Array.isArray(data) ? data : []));
    } catch (e) {
      console.error('Failed to fetch posts:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshPosts();
  }, [refreshPosts]);

  const addPost = async (p: any) => {
    const now = new Date();
    const postData = {
      title: p.title,
      body: p.body,
      tags: p.tags,
      date: `${now.getDate()}.${now.getMonth() + 1}.${now.getFullYear()}`,
    };
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API_URL}/posts`, {
      method: 'POST',
      headers,
      body: JSON.stringify(postData),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(typeof err.error === 'string' ? err.error : `Could not create post (${res.status})`);
    }
    await refreshPosts();
  };

  const deletePost = async (id: string) => {
    const headers: Record<string, string> = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API_URL}/posts/${id}`, {
      method: 'DELETE',
      headers,
    });
    if (res.status === 403) {
      throw new Error('You can only delete your own posts');
    }
    if (!res.ok && res.status !== 204) {
      const err = await res.json().catch(() => ({}));
      throw new Error(typeof err.error === 'string' ? err.error : `Delete failed (${res.status})`);
    }
    await refreshPosts();
  };

  const isDark = useColorScheme() === 'dark';

  return (
    <PostsContext.Provider value={{ posts, addPost, deletePost, refreshPosts, loading, isDark, user }}>
      {children}
    </PostsContext.Provider>
  );
}

function MainNavigator() {
  const isDark = useColorScheme() === 'dark';
  const { logout } = useAuth();

  return (
    <PostsDataProvider>
      <Stack.Navigator>
        <Stack.Screen
          name="Posts"
          component={PostListScreen}
          options={({ navigation }) => ({
            title: 'Posts',
            headerRight: () => (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <TouchableOpacity onPress={() => navigation.navigate('PostForm', {})} style={{ marginRight: 16 }}>
                  <Text style={{ fontSize: 28, fontWeight: '300', color: isDark ? '#fff' : '#000' }}>+</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => logout()}>
                  <Text style={{ fontSize: 15, color: isDark ? '#ff6b6b' : '#c0392b', fontWeight: '600' }}>Log out</Text>
                </TouchableOpacity>
              </View>
            ),
          })}
        />
        <Stack.Screen name="PostDetail" component={PostDetailScreen} options={{ title: 'Post' }} />
        <Stack.Screen name="PostForm" component={PostFormScreen} options={{ title: 'New Post' }} />
      </Stack.Navigator>
    </PostsDataProvider>
  );
}

function RootNavigator() {
  const { user, ready } = useAuth();
  const isDark = useColorScheme() === 'dark';

  if (!ready) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: isDark ? '#1c1c1e' : '#fff' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return user ? <MainNavigator /> : <AuthNavigator />;
}

function App() {
  const isDark = useColorScheme() === 'dark';

  return (
    <AuthProvider>
      <NavigationContainer theme={isDark ? DarkTheme : DefaultTheme}>
        <RootNavigator />
      </NavigationContainer>
    </AuthProvider>
  );
}

export default App;
