import { router } from "expo-router";
import {
    collection,
    deleteDoc,
    doc,
    onSnapshot,
    orderBy,
    query,
    where,
} from "firebase/firestore";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { auth, db } from "../src/firebase/firebaseConfig";

interface EmployeeRecord {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export default function RecordsScreen() {
  const [records, setRecords] = useState<EmployeeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    const userId = auth.currentUser?.uid;

    if (!userId) {
      setError("No authenticated user found.");
      setLoading(false);
      return;
    }

    const recordsQuery = query(
      collection(db, "employeeSubmissions"),
      where("userId", "==", userId),
      orderBy("createdAt", "desc"),
    );

    const unsubscribe = onSnapshot(
      recordsQuery,
      (snapshot) => {
        const nextRecords: EmployeeRecord[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data();

          return {
            id: docSnap.id,
            employeeId: data.employeeId ?? "",
            firstName: data.firstName ?? "",
            lastName: data.lastName ?? "",
            email: data.email ?? "",
            phone: data.phone ?? "",
          };
        });

        setRecords(nextRecords);
        setLoading(false);
        setError(null);
      },
      (fetchError) => {
        console.error("Error fetching employee records:", fetchError);
        setError(
          "Could not load records. Check your connection and try again.",
        );
        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, []);

  const handleDelete = (record: EmployeeRecord): void => {
    Alert.alert(
      "Delete Record",
      `Are you sure you want to delete ${record.firstName} ${record.lastName}?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            void performDelete(record.id);
          },
        },
      ],
    );
  };

  const performDelete = async (id: string): Promise<void> => {
    try {
      setDeletingId(id);

      await deleteDoc(doc(db, "employeeSubmissions", id));
    } catch (deleteError) {
      console.error("Error deleting record:", deleteError);

      Alert.alert(
        "Delete Failed",
        "The record could not be deleted. Please try again.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.loadingText}>Loading records...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error) {
    return (
      <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
        <View style={styles.centerContainer}>
          <Text style={styles.errorText}>{error}</Text>

          <Pressable
            style={styles.retryButton}
            onPress={() => router.replace("/records")}
            accessibilityRole="button"
          >
            <Text style={styles.retryButtonText}>Retry</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Text style={styles.backButtonText}>Back</Text>
        </Pressable>

        <Text style={styles.title}>Employee Records</Text>
      </View>

      {records.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyText}>No submissions yet</Text>
          <Text style={styles.emptySubtext}>
            Records you submit will appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={records}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardName}>
                  {item.firstName} {item.lastName}
                </Text>

                <Text style={styles.cardId}>{item.employeeId}</Text>
              </View>

              <Text style={styles.cardDetail}>{item.email}</Text>
              <Text style={styles.cardDetail}>{item.phone}</Text>

              <Pressable
                style={[
                  styles.deleteButton,
                  deletingId === item.id ? styles.deleteButtonDisabled : null,
                ]}
                onPress={() => handleDelete(item)}
                disabled={deletingId === item.id}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${item.firstName} ${item.lastName}`}
              >
                {deletingId === item.id ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.deleteButtonText}>Delete</Text>
                )}
              </Pressable>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F4F7FB",
  },

  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },

  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: "#64748B",
  },

  errorText: {
    fontSize: 15,
    color: "#DC2626",
    textAlign: "center",
    marginBottom: 16,
  },

  retryButton: {
    backgroundColor: "#2563EB",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },

  retryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },

  emptyText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 6,
  },

  emptySubtext: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
  },

  backButton: {
    paddingVertical: 6,
    paddingRight: 12,
  },

  backButtonText: {
    color: "#2563EB",
    fontSize: 16,
    fontWeight: "600",
  },

  title: {
    fontSize: 20,
    fontWeight: "700",
    color: "#0F172A",
    marginLeft: 4,
  },

  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    elevation: 3,
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.07,
    shadowRadius: 8,
  },

  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },

  cardName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0F172A",
  },

  cardId: {
    fontSize: 13,
    fontWeight: "600",
    color: "#2563EB",
  },

  cardDetail: {
    fontSize: 14,
    color: "#64748B",
    marginBottom: 2,
  },

  deleteButton: {
    marginTop: 10,
    backgroundColor: "#DC2626",
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: "center",
    justifyContent: "center",
  },

  deleteButtonDisabled: {
    backgroundColor: "#FCA5A5",
  },

  deleteButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
});
