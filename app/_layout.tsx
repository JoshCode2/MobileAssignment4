import { Stack } from "expo-router";
import { onAuthStateChanged, type User } from "firebase/auth";
import { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";

import { auth } from "../src/firebase/firebaseConfig";

export default function RootLayout() {
  const [user, setUser] = useState<User | null>(null);
  const [isSessionLoading, setIsSessionLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser);
        setIsSessionLoading(false);
      },
      (error) => {
        console.error("Authentication session check failed:", error);

        setUser(null);
        setIsSessionLoading(false);
      },
    );

    return unsubscribe;
  }, []);

  if (isSessionLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />

        <Text style={styles.loadingText}>Restoring your session...</Text>
      </View>
    );
  }

  const isAuthenticated = user !== null;

  return (
    <Stack
      screenOptions={{
        headerBackTitle: "Back",
        contentStyle: {
          backgroundColor: "#F4F7FB",
        },
      }}
    >
      {/* Only logged-in users can access the Employee Form. */}
      <Stack.Protected guard={isAuthenticated}>
        <Stack.Screen
          name="index"
          options={{
            headerShown: false,
          }}
        />
      </Stack.Protected>

      {/* Only logged-out users can access authentication screens. */}
      <Stack.Protected guard={!isAuthenticated}>
        <Stack.Screen
          name="sign-in"
          options={{
            title: "Sign In",
            headerShown: true,
          }}
        />

        <Stack.Screen
          name="SignUpScreen"
          options={{
            title: "Sign Up",
            headerShown: true,
          }}
        />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F4F7FB",
    paddingHorizontal: 24,
  },

  loadingText: {
    marginTop: 14,
    color: "#475569",
    fontSize: 15,
    fontWeight: "500",
  },
});
