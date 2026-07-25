import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { Formik, type FormikHelpers } from "formik";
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

import { auth } from "../src/firebase/firebaseConfig";

interface SignInFormValues {
  email: string;
  password: string;
}

interface FirebaseAuthError {
  code?: string;
  message?: string;
}

const initialValues: SignInFormValues = {
  email: "",
  password: "",
};

const signInSchema = Yup.object({
  email: Yup.string()
    .trim()
    .email("Please enter a valid email address")
    .required("Email is required"),

  password: Yup.string()
    .min(6, "Password must be at least 6 characters")
    .required("Password is required"),
});

function extractFirebaseError(error: unknown): FirebaseAuthError {
  if (typeof error === "object" && error !== null) {
    const possibleError = error as Record<string, unknown>;

    return {
      code:
        typeof possibleError.code === "string" ? possibleError.code : undefined,
      message:
        typeof possibleError.message === "string"
          ? possibleError.message
          : undefined,
    };
  }

  return {
    message: String(error),
  };
}

function getFirebaseSignInErrorMessage(error: unknown): string {
  const firebaseError = extractFirebaseError(error);

  console.error("Firebase sign-in error:", {
    code: firebaseError.code,
    message: firebaseError.message,
  });

  switch (firebaseError.code) {
    case "auth/invalid-email":
      return "Please enter a valid email address.";

    case "auth/user-disabled":
      return "This account has been disabled. Please contact support.";

    case "auth/user-not-found":
      return "No account was found with this email address.";

    case "auth/wrong-password":
      return "The password you entered is incorrect.";

    case "auth/invalid-credential":
      return "The email or password is incorrect.";

    case "auth/missing-password":
      return "Please enter your password.";

    case "auth/network-request-failed":
      return "Network error. Check your internet connection and try again.";

    case "auth/too-many-requests":
      return "Too many unsuccessful attempts. Please wait and try again.";

    case "auth/operation-not-allowed":
      return "Email and password authentication is not enabled.";

    case "auth/invalid-api-key":
    case "auth/api-key-not-valid.-please-pass-a-valid-api-key.":
      return "Firebase configuration is invalid. Check the Firebase API key.";

    case "auth/internal-error":
      return "Firebase could not complete the sign-in request. Please try again.";

    default:
      return firebaseError.message
        ? `Sign in failed: ${firebaseError.message}`
        : "Sign in failed. Please check your information and try again.";
  }
}

export default function SignInScreen() {
  const [showPassword, setShowPassword] = useState(false);

  const handleSignIn = async (
    values: SignInFormValues,
    helpers: FormikHelpers<SignInFormValues>,
  ): Promise<void> => {
    const { resetForm, setSubmitting } = helpers;

    const normalizedEmail = values.email.trim().toLowerCase();

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        normalizedEmail,
        values.password,
      );

      const signedInEmail = userCredential.user.email ?? normalizedEmail;

      resetForm();
      setShowPassword(false);

      if (Platform.OS === "web") {
        window.alert(`Sign In Successful\n\nWelcome, ${signedInEmail}`);

        router.replace("/");
        return;
      }

      Alert.alert("Sign In Successful", `Welcome, ${signedInEmail}`, [
        {
          text: "Continue",
          onPress: () => router.replace("/"),
        },
      ]);
    } catch (error: unknown) {
      const message = getFirebaseSignInErrorMessage(error);

      if (Platform.OS === "web") {
        window.alert(`Sign In Failed\n\n${message}`);
      } else {
        Alert.alert("Sign In Failed", message);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = (): void => {
    const message = "Password reset will be added as a bonus feature.";

    if (Platform.OS === "web") {
      window.alert(`Forgot Password\n\n${message}`);
    } else {
      Alert.alert("Forgot Password", message);
    }
  };

  const canGoBack = router.canGoBack();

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
          <View style={styles.header}>
            <Pressable
              style={[
                styles.backButton,
                !canGoBack ? styles.backButtonDisabled : null,
              ]}
              onPress={() => router.back()}
              disabled={!canGoBack}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons
                name="arrow-back"
                size={24}
                color={canGoBack ? "#334155" : "#94A3B8"}
              />
            </Pressable>

            <View style={styles.iconContainer}>
              <Ionicons
                name="person-circle-outline"
                size={58}
                color="#2563EB"
              />
            </View>

            <Text style={styles.title}>Welcome Back</Text>

            <Text style={styles.subtitle}>
              Sign in to continue to the employee portal
            </Text>
          </View>

          <Formik<SignInFormValues>
            initialValues={initialValues}
            validationSchema={signInSchema}
            validateOnMount
            validateOnChange
            validateOnBlur
            onSubmit={handleSignIn}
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
              resetForm,
            }) => {
              const signInDisabled = !isValid || !dirty || isSubmitting;

              const emailIsValid =
                touched.email &&
                !errors.email &&
                values.email.trim().length > 0;

              const passwordIsValid =
                touched.password &&
                !errors.password &&
                values.password.length > 0;

              return (
                <View style={styles.formCard}>
                  <Text style={styles.label}>Email Address</Text>

                  <View
                    style={[
                      styles.inputContainer,
                      touched.email && errors.email
                        ? styles.inputContainerError
                        : null,
                      emailIsValid ? styles.inputContainerSuccess : null,
                    ]}
                  >
                    <Ionicons
                      name="mail-outline"
                      size={21}
                      color="#64748B"
                      style={styles.inputIcon}
                    />

                    <TextInput
                      style={styles.input}
                      placeholder="Enter your email"
                      placeholderTextColor="#94A3B8"
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="email"
                      textContentType="emailAddress"
                      value={values.email}
                      onChangeText={handleChange("email")}
                      onBlur={handleBlur("email")}
                      editable={!isSubmitting}
                      returnKeyType="next"
                    />
                  </View>

                  {touched.email && errors.email ? (
                    <Text style={styles.errorText}>{errors.email}</Text>
                  ) : null}

                  {emailIsValid ? (
                    <Text style={styles.successText}>Email looks valid</Text>
                  ) : null}

                  <Text style={styles.label}>Password</Text>

                  <View
                    style={[
                      styles.inputContainer,
                      touched.password && errors.password
                        ? styles.inputContainerError
                        : null,
                      passwordIsValid ? styles.inputContainerSuccess : null,
                    ]}
                  >
                    <Ionicons
                      name="lock-closed-outline"
                      size={21}
                      color="#64748B"
                      style={styles.inputIcon}
                    />

                    <TextInput
                      style={styles.input}
                      placeholder="Enter your password"
                      placeholderTextColor="#94A3B8"
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                      autoCorrect={false}
                      autoComplete="password"
                      textContentType="password"
                      value={values.password}
                      onChangeText={handleChange("password")}
                      onBlur={handleBlur("password")}
                      editable={!isSubmitting}
                      returnKeyType="done"
                      onSubmitEditing={() => {
                        if (!signInDisabled) {
                          handleSubmit();
                        }
                      }}
                    />

                    <Pressable
                      onPress={() => setShowPassword((previous) => !previous)}
                      style={styles.eyeButton}
                      disabled={isSubmitting}
                      accessibilityRole="button"
                      accessibilityLabel={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      <Ionicons
                        name={showPassword ? "eye-off-outline" : "eye-outline"}
                        size={22}
                        color="#64748B"
                      />
                    </Pressable>
                  </View>

                  {touched.password && errors.password ? (
                    <Text style={styles.errorText}>{errors.password}</Text>
                  ) : null}

                  {passwordIsValid ? (
                    <Text style={styles.successText}>
                      Password length is valid
                    </Text>
                  ) : null}

                  <Pressable
                    style={styles.forgotButton}
                    onPress={handleForgotPassword}
                    disabled={isSubmitting}
                    accessibilityRole="button"
                  >
                    <Text style={styles.forgotText}>Forgot Password?</Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.signInButton,
                      signInDisabled ? styles.signInButtonDisabled : null,
                    ]}
                    disabled={signInDisabled}
                    onPress={() => handleSubmit()}
                    accessibilityRole="button"
                  >
                    {isSubmitting ? (
                      <View style={styles.loadingRow}>
                        <ActivityIndicator color="#FFFFFF" size="small" />

                        <Text style={styles.signInButtonText}>
                          Signing In...
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.signInButtonText}>Sign In</Text>
                    )}
                  </Pressable>

                  <Pressable
                    style={styles.resetButton}
                    onPress={() => {
                      resetForm();
                      setShowPassword(false);
                    }}
                    disabled={isSubmitting}
                    accessibilityRole="button"
                  >
                    <Text style={styles.resetButtonText}>Reset Form</Text>
                  </Pressable>

                  <Pressable
                    style={styles.accountLink}
                    onPress={() => router.push("/SignUpScreen")}
                    disabled={isSubmitting}
                    accessibilityRole="button"
                  >
                    <Text style={styles.accountText}>
                      Do not have an account?{" "}
                      <Text style={styles.signUpText}>Sign Up</Text>
                    </Text>
                  </Pressable>
                </View>
              );
            }}
          </Formik>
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
