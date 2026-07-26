import { router } from "expo-router";
import { signOut } from "firebase/auth";
import { Formik } from "formik";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Yup from "yup";

import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../src/firebase/firebaseConfig";

interface EmployeeFormValues {
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

const initialValues: EmployeeFormValues = {
  employeeId: "",
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
};

const employeeSchema = Yup.object({
  employeeId: Yup.string()
    .trim()
    .required("Employee ID is required")
    .min(4, "Employee ID must contain at least 4 characters")
    .max(10, "Employee ID cannot exceed 10 characters"),

  firstName: Yup.string()
    .trim()
    .required("First name is required")
    .min(2, "First name must contain at least 2 characters")
    .max(50, "First name cannot exceed 50 characters"),

  lastName: Yup.string()
    .trim()
    .required("Last name is required")
    .min(2, "Last name must contain at least 2 characters")
    .max(50, "Last name cannot exceed 50 characters"),

  email: Yup.string()
    .trim()
    .email("Enter a valid email address")
    .required("Email is required"),

  phone: Yup.string()
    .matches(/^[0-9]{10}$/, "Phone number must contain exactly 10 digits")
    .required("Phone number is required"),
});

function getSignOutErrorMessage(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  ) {
    switch (error.code) {
      case "auth/network-request-failed":
        return "Network error. Check your internet connection and try again.";

      case "auth/too-many-requests":
        return "Too many requests. Please wait and try again.";

      default:
        return "Sign out failed. Please try again.";
    }
  }

  return "Sign out failed. Please try again.";
}

export default function HomeScreen() {
  const [isSigningOut, setIsSigningOut] = useState(false);

  const currentUserEmail = auth.currentUser?.email ?? "Authenticated user";

  const performSignOut = async (): Promise<void> => {
    try {
      setIsSigningOut(true);

      await signOut(auth);

      /*
       * Stack.Protected in _layout.tsx automatically removes
       * the protected index route after the user signs out.
       * This replacement is an additional explicit redirect.
       */
      router.replace("/sign-in");
    } catch (error: unknown) {
      console.error("Firebase sign-out error:", error);

      Alert.alert("Sign Out Failed", getSignOutErrorMessage(error));
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleSignOut = (): void => {
    if (Platform.OS === "web") {
      const confirmed = window.confirm("Are you sure you want to sign out?");

      if (confirmed) {
        void performSignOut();
      }

      return;
    }

    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      {
        text: "Cancel",
        style: "cancel",
      },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: () => {
          void performSignOut();
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerCard}>
            <View style={styles.userInformation}>
              <Text style={styles.welcomeText}>Employee Portal</Text>

              <Text style={styles.userEmail} numberOfLines={1}>
                Signed in as {currentUserEmail}
              </Text>
            </View>

            <Pressable
              style={[
                styles.signOutButton,
                isSigningOut ? styles.signOutButtonDisabled : null,
              ]}
              onPress={handleSignOut}
              disabled={isSigningOut}
              accessibilityRole="button"
              accessibilityLabel="Sign out"
            >
              {isSigningOut ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.signOutButtonText}>Sign Out</Text>
              )}
            </Pressable>
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.viewRecordsButton,
              pressed ? styles.viewRecordsButtonPressed : null,
            ]}
            onPress={() => router.push("/records")}
            accessibilityRole="button"
            accessibilityLabel="View submitted records"
          >
            <Text style={styles.viewRecordsIcon}>📋</Text>
            <Text style={styles.viewRecordsButtonText}>View Records</Text>
          </Pressable>

          <View style={styles.formCard}>
            <Text style={styles.heading}>Employee Information Form</Text>

            <Text style={styles.subheading}>
              Enter the employee details below
            </Text>

            <Formik<EmployeeFormValues>
              initialValues={initialValues}
              validationSchema={employeeSchema}
              validateOnMount
              onSubmit={async (values, { resetForm, setSubmitting }) => {
                try {
                  const preparedValues = {
                    employeeId: values.employeeId.trim(),
                    firstName: values.firstName.trim(),
                    lastName: values.lastName.trim(),
                    email: values.email.trim().toLowerCase(),
                    phone: values.phone,
                    userId: auth.currentUser?.uid,
                    createdAt: serverTimestamp(),
                  };

                  if (!preparedValues.userId) {
                    throw new Error("No authenticated user found.");
                  }

                  await addDoc(
                    collection(db, "employeeSubmissions"),
                    preparedValues,
                  );

                  console.log("Employee form values saved:", preparedValues);

                  Alert.alert(
                    "Success",
                    "Employee information has been saved successfully.",
                  );

                  resetForm();
                } catch (error) {
                  console.error("Employee form submission error:", error);

                  Alert.alert(
                    "Submission Failed",
                    "The employee information could not be submitted. Please try again.",
                  );
                } finally {
                  setSubmitting(false);
                }
              }}
            >
              {({
                handleChange,
                handleBlur,
                handleSubmit,
                values,
                errors,
                touched,
                isValid,
                dirty,
                isSubmitting,
              }) => {
                const submitDisabled =
                  !isValid || !dirty || isSubmitting || isSigningOut;

                return (
                  <View>
                    <Text style={styles.label}>Employee ID</Text>

                    <TextInput
                      style={[
                        styles.input,
                        touched.employeeId && errors.employeeId
                          ? styles.inputError
                          : null,
                      ]}
                      placeholder="Enter employee ID"
                      placeholderTextColor="#94A3B8"
                      value={values.employeeId}
                      onChangeText={handleChange("employeeId")}
                      onBlur={handleBlur("employeeId")}
                      autoCapitalize="characters"
                      autoCorrect={false}
                      editable={!isSubmitting && !isSigningOut}
                      returnKeyType="next"
                    />

                    {touched.employeeId && errors.employeeId ? (
                      <Text style={styles.error}>{errors.employeeId}</Text>
                    ) : null}

                    <Text style={styles.label}>First Name</Text>

                    <TextInput
                      style={[
                        styles.input,
                        touched.firstName && errors.firstName
                          ? styles.inputError
                          : null,
                      ]}
                      placeholder="Enter first name"
                      placeholderTextColor="#94A3B8"
                      value={values.firstName}
                      onChangeText={handleChange("firstName")}
                      onBlur={handleBlur("firstName")}
                      autoCapitalize="words"
                      autoCorrect={false}
                      editable={!isSubmitting && !isSigningOut}
                      returnKeyType="next"
                    />

                    {touched.firstName && errors.firstName ? (
                      <Text style={styles.error}>{errors.firstName}</Text>
                    ) : null}

                    <Text style={styles.label}>Last Name</Text>

                    <TextInput
                      style={[
                        styles.input,
                        touched.lastName && errors.lastName
                          ? styles.inputError
                          : null,
                      ]}
                      placeholder="Enter last name"
                      placeholderTextColor="#94A3B8"
                      value={values.lastName}
                      onChangeText={handleChange("lastName")}
                      onBlur={handleBlur("lastName")}
                      autoCapitalize="words"
                      autoCorrect={false}
                      editable={!isSubmitting && !isSigningOut}
                      returnKeyType="next"
                    />

                    {touched.lastName && errors.lastName ? (
                      <Text style={styles.error}>{errors.lastName}</Text>
                    ) : null}

                    <Text style={styles.label}>Email Address</Text>

                    <TextInput
                      style={[
                        styles.input,
                        touched.email && errors.email
                          ? styles.inputError
                          : null,
                      ]}
                      placeholder="Enter employee email"
                      placeholderTextColor="#94A3B8"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="email"
                      textContentType="emailAddress"
                      value={values.email}
                      onChangeText={handleChange("email")}
                      onBlur={handleBlur("email")}
                      editable={!isSubmitting && !isSigningOut}
                      returnKeyType="next"
                    />

                    {touched.email && errors.email ? (
                      <Text style={styles.error}>{errors.email}</Text>
                    ) : null}

                    <Text style={styles.label}>Phone Number</Text>

                    <TextInput
                      style={[
                        styles.input,
                        touched.phone && errors.phone
                          ? styles.inputError
                          : null,
                      ]}
                      placeholder="Enter 10-digit phone number"
                      placeholderTextColor="#94A3B8"
                      keyboardType="phone-pad"
                      value={values.phone}
                      onChangeText={handleChange("phone")}
                      onBlur={handleBlur("phone")}
                      editable={!isSubmitting && !isSigningOut}
                      maxLength={10}
                      returnKeyType="done"
                      onSubmitEditing={() => {
                        if (!submitDisabled) {
                          handleSubmit();
                        }
                      }}
                    />

                    {touched.phone && errors.phone ? (
                      <Text style={styles.error}>{errors.phone}</Text>
                    ) : null}

                    <Pressable
                      style={[
                        styles.submitButton,
                        submitDisabled ? styles.submitButtonDisabled : null,
                      ]}
                      onPress={() => handleSubmit()}
                      disabled={submitDisabled}
                      accessibilityRole="button"
                    >
                      {isSubmitting ? (
                        <View style={styles.loadingRow}>
                          <ActivityIndicator size="small" color="#FFFFFF" />

                          <Text style={styles.submitButtonText}>
                            Submitting...
                          </Text>
                        </View>
                      ) : (
                        <Text style={styles.submitButtonText}>Submit</Text>
                      )}
                    </Pressable>
                  </View>
                );
              }}
            </Formik>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: "#F4F7FB",
  },

  keyboardView: {
    flex: 1,
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 30,
  },

  headerCard: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    columnGap: 12,
    elevation: 3,
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.07,
    shadowRadius: 8,
  },

  userInformation: {
    flex: 1,
  },

  welcomeText: {
    color: "#0F172A",
    fontSize: 18,
    fontWeight: "700",
  },

  userEmail: {
    color: "#64748B",
    fontSize: 13,
    marginTop: 4,
  },

  signOutButton: {
    minHeight: 42,
    minWidth: 90,
    borderRadius: 10,
    backgroundColor: "#DC2626",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },

  signOutButtonDisabled: {
    backgroundColor: "#FCA5A5",
  },

  signOutButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },

  viewRecordsButton: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#2563EB",
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    columnGap: 8,
    marginBottom: 18,
    elevation: 2,
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },

  viewRecordsButtonPressed: {
    backgroundColor: "#EFF6FF",
  },

  viewRecordsIcon: {
    fontSize: 17,
  },

  viewRecordsButtonText: {
    color: "#2563EB",
    fontSize: 16,
    fontWeight: "700",
  },

  formCard: {
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 22,
    elevation: 4,
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },

  heading: {
    fontSize: 25,
    fontWeight: "700",
    color: "#0F172A",
    textAlign: "center",
  },

  subheading: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    marginTop: 6,
    marginBottom: 22,
  },

  label: {
    color: "#334155",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 7,
  },

  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
    color: "#0F172A",
    fontSize: 16,
    paddingHorizontal: 14,
    marginBottom: 7,
  },

  inputError: {
    borderColor: "#DC2626",
    backgroundColor: "#FEF2F2",
  },

  error: {
    color: "#DC2626",
    fontSize: 12,
    marginBottom: 10,
  },

  submitButton: {
    backgroundColor: "#2563EB",
    borderRadius: 10,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    paddingHorizontal: 16,
  },

  submitButtonDisabled: {
    backgroundColor: "#93C5FD",
  },

  submitButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },

  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    columnGap: 10,
  },
});
