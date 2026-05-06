import React, { useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useColorScheme,
} from 'react-native';
import { useAuth } from '../auth/AuthContext';

export default function RegisterScreen({ navigation }: { navigation: { navigate: (name: string) => void } }) {
  const isDark = useColorScheme() === 'dark';
  const { register } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setError(null);
    const e = email.trim().toLowerCase();
    const name = displayName.trim();
    if (!e || !password || !name) {
      setError('All fields are required.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    setSubmitting(true);
    try {
      await register(e, password, name);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, isDark && styles.containerDark]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.title, isDark && styles.textDark]}>Create account</Text>
      <Text style={[styles.subtitle, isDark && styles.metaDark]}>
        Your display name will appear as the author on new posts.
      </Text>

      <Text style={[styles.label, isDark && styles.textDark]}>Display name</Text>
      <TextInput
        style={[styles.input, isDark && styles.inputDark]}
        value={displayName}
        onChangeText={setDisplayName}
        placeholder="How you appear on posts"
        placeholderTextColor={isDark ? '#888' : '#aaa'}
      />

      <Text style={[styles.label, isDark && styles.textDark]}>Email</Text>
      <TextInput
        style={[styles.input, isDark && styles.inputDark]}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        placeholder="you@example.com"
        placeholderTextColor={isDark ? '#888' : '#aaa'}
      />

      <Text style={[styles.label, isDark && styles.textDark]}>Password</Text>
      <TextInput
        style={[styles.input, isDark && styles.inputDark]}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder="At least 8 characters"
        placeholderTextColor={isDark ? '#888' : '#aaa'}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <TouchableOpacity style={[styles.button, submitting && styles.buttonDisabled]} onPress={onSubmit} disabled={submitting}>
        {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Register</Text>}
      </TouchableOpacity>

      <TouchableOpacity style={styles.linkWrap} onPress={() => navigation.navigate('Login')}>
        <Text style={[styles.link, isDark && styles.metaDark]}>Already have an account? Sign in</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  containerDark: { backgroundColor: '#1c1c1e' },
  content: { padding: 20, paddingTop: 32 },
  title: { fontSize: 26, fontWeight: '700', color: '#000' },
  subtitle: { fontSize: 14, color: '#666', marginTop: 8, marginBottom: 20 },
  metaDark: { color: '#aaa' },
  textDark: { color: '#fff' },
  label: { fontSize: 14, fontWeight: '600', marginTop: 12, marginBottom: 6, color: '#000' },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#000',
  },
  inputDark: { borderColor: '#555', backgroundColor: '#2c2c2e', color: '#fff' },
  error: { color: '#e74c3c', marginTop: 12, fontSize: 14 },
  button: {
    backgroundColor: '#c0392b',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  linkWrap: { marginTop: 20, alignItems: 'center' },
  link: { fontSize: 15, color: '#c0392b', fontWeight: '600' },
});
