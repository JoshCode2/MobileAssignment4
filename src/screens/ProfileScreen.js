import { View, Text, TouchableOpacity } from 'react-native';

export default function ProfileScreen({ email, onSignOut }) {
  return (
    <View style={{ flex: 1, padding: 20, justifyContent: 'center' }}>
      <Text style={{ fontSize: 22, marginBottom: 20, textAlign: 'center' }}>
        Profile
      </Text>

      <Text style={{ fontSize: 18, marginBottom: 40, textAlign: 'center' }}>
        {email}
      </Text>

      <TouchableOpacity
        onPress={onSignOut}
        style={{
          backgroundColor: '#d9534f',
          paddingVertical: 12,
          borderRadius: 8,
          alignItems: 'center'
        }}
      >
        <Text style={{ color: 'white', fontSize: 16 }}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
}
