import { View, Text } from 'react-native';

export default function EmptyState() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <Text style={{ fontSize: 18, color: '#555' }}>
        No submissions yet
      </Text>
      <Text style={{ marginTop: 10, color: '#888' }}>
        Tap + to add your first record
      </Text>
    </View>
  );
}
