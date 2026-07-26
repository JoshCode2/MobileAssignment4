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
    justifyContent: "center",
    paddingHorizontal: 22,
    paddingVertical: 24,
  },

  header: {
    alignItems: "center",
    marginBottom: 28,
    position: "relative",
  },

  backButton: {
    position: "absolute",
    top: 0,
    left: 0,
    padding: 8,
    zIndex: 1,
  },

  backButtonDisabled: {
    opacity: 0.45,
  },

  iconContainer: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "#DBEAFE",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },

  title: {
    fontSize: 30,
    fontWeight: "700",
    color: "#0F172A",
  },

  subtitle: {
    marginTop: 8,
    fontSize: 15,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 21,
  },

  formCard: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 20,
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },

  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 7,
    marginTop: 8,
  },

  inputContainer: {
    minHeight: 54,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F8FAFC",
    paddingHorizontal: 13,
  },

  inputContainerError: {
    borderColor: "#DC2626",
    backgroundColor: "#FEF2F2",
  },

  inputContainerSuccess: {
    borderColor: "#16A34A",
    backgroundColor: "#F0FDF4",
  },

  inputIcon: {
    marginRight: 9,
  },

  input: {
    flex: 1,
    fontSize: 16,
    color: "#0F172A",
    paddingVertical: 13,
  },

  eyeButton: {
    padding: 5,
  },

  errorText: {
    color: "#DC2626",
    fontSize: 12,
    marginTop: 5,
    marginBottom: 3,
  },

  successText: {
    color: "#16A34A",
    fontSize: 12,
    marginTop: 5,
    marginBottom: 3,
  },

  forgotButton: {
    alignSelf: "flex-end",
    marginTop: 12,
    marginBottom: 18,
  },

  forgotText: {
    color: "#2563EB",
    fontSize: 14,
    fontWeight: "600",
  },

  signInButton: {
    backgroundColor: "#2563EB",
    borderRadius: 12,
    minHeight: 52,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 16,
  },

  signInButtonDisabled: {
    backgroundColor: "#93C5FD",
  },

  signInButtonText: {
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

  resetButton: {
    marginTop: 12,
    alignItems: "center",
    paddingVertical: 4,
  },

  resetButtonText: {
    fontSize: 12,
    color: "#64748B",
  },

  accountLink: {
    marginTop: 18,
    paddingVertical: 4,
  },

  accountText: {
    textAlign: "center",
    fontSize: 14,
    color: "#64748B",
  },

  signUpText: {
    color: "#2563EB",
    fontWeight: "700",
  },
});
