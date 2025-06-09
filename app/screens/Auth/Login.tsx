import React, { useState } from 'react';
import { View, TextInput, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { Button, Text } from '@expo-monorepo/ui';
import {
  signInWithEmail,
  signUpWithEmail,
} from '@expo-monorepo/firebase';

type Props = {
  onLoginSuccess: () => void;
};

export default function LoginScreen({ onLoginSuccess }: Props) { // onLoginSuccess is not strictly needed due to auth listener
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      await signInWithEmail(email, password);
      // Auth listener in AppRoot will handle UI change
    } catch (err: any) {
      console.error('❌ Login Error:', err);
      let message = 'Login failed. Please check your credentials.';
      if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
        message = 'Invalid email or password.';
      } else if (err.code === 'auth/invalid-email') {
        message = 'Please enter a valid email address.';
      } else {
         message = err.message || 'An unexpected error occurred during login.';
       }
      Alert.alert('Login Error', message);
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async () => {
    setLoading(true);
    try {
      await signUpWithEmail(email, password);
      // Auth listener in AppRoot will handle UI change
    } catch (err: any) {
      console.error('❌ Signup Error:', err);
      let message = 'Signup failed.';
      if (err.code === 'auth/email-already-in-use') {
        message = 'This email is already registered. Please try logging in.';
      } else if (err.code === 'auth/weak-password') {
        message = 'Password must be at least 6 characters long.';
      } else if (err.code === 'auth/invalid-email') {
        message = 'Please enter a valid email address.';
      } else {
        message = err.message || 'An unexpected error occurred during signup.';
      }
      Alert.alert('Signup Error', message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Wall Breaker</Text>
      <Text style={styles.label}>Email</Text>
      <TextInput
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        style={styles.input}
        placeholder="you@example.com"
        placeholderTextColor="#aaa"
        editable={!loading}
      />

      <Text style={styles.label}>Password</Text>
      <TextInput
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        style={styles.input}
        placeholder="••••••••"
        placeholderTextColor="#aaa"
        editable={!loading}
      />

      {loading ? (
        <ActivityIndicator size="large" color="#fff" style={styles.loader} />
      ) : (
        <View style={styles.buttonContainer}>
          <Button title="Login" onPress={handleLogin} disabled={loading} variant="primary" size="large"/>
          <Button title="Sign Up" onPress={handleSignUp} disabled={loading} variant="secondary" size="large"/>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#2c3e50', // Darker theme for login
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 30,
  },
  label: {
    fontWeight: '600',
    fontSize: 14,
    marginBottom: 8,
    color: '#ecf0f1',
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    color: '#fff',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    marginBottom: 20,
    paddingVertical: 12,
    paddingHorizontal: 15,
    fontSize: 16,
    borderRadius: 8,
  },
  buttonContainer:{
    marginTop: 10,
    gap: 15,
  },
  loader: {
    marginTop: 20,
  }
});