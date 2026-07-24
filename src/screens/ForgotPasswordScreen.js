import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';

export default function ForgotPasswordScreen({ onReset }) {
  const [email, setEmail] = useState('');

  return (
    <View style={{ flex: 1, padding: 20, justifyContent: 'center' }}>
      <Text style={{ fontSize: 22, marginBottom: 20, textAlign: 'center' }}>
        Reset Password
      </Text>

      <TextInput
        placeholder="Enter your email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        style={{
          borderWidth: 1,
          borderColor: '#ccc',
          padding: 12,
          borderRadius: 8,
          marginBottom: 20
        }}
      />

      <TouchableOpacity
        onPress={() => onReset && onReset(email)}
        style={{
          backgroundColor: '#007bff',
          paddingVertical: 12,
          borderRadius: 8,
          alignItems: 'center'
        }}
      >
        <Text style={{ color: 'white', fontSize: 16 }}>Send Reset Link</Text>
      </TouchableOpacity>
    </View>
  );
}
