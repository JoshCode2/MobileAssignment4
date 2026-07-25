import { router } from "expo-router";
import { createUserWithEmailAndPassword, updateProfile } from "firebase/auth";
import { Formik, FormikHelpers } from "formik";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as Yup from "yup";

import { auth } from "../src/firebase/firebaseConfig";

interface SignUpFormValues {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

interface FirebaseAuthError {
  code?: string;
  message?: string;
}

const initialValues: SignUpFormValues = {
  fullName: "",
  email: "",
  password: "",
  confirmPassword: "",
};

const SignUpSchema = Yup.object({
  fullName: Yup.string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(50, "Name cannot exceed 50 characters")
    .required("Full name is required"),

  email: Yup.string()
    .trim()
    .email("Enter a valid email address")
    .required("Email is required"),

  password: Yup.string()
    .min(6, "Password must be at least 6 characters")
    .required("Password is required"),

  confirmPassword: Yup.string()
    .oneOf([Yup.ref("password")], "Passwords do not match")
    .required("Please confirm your password"),
});

function getFirebaseErrorCode(error: unknown): string | undefined {
  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof (error as FirebaseAuthError).code === "string"
  ) {
    return (error as FirebaseAuthError).code;
  }

  return undefined;
}

function getFirebaseErrorMessage(error: unknown): string {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return "Unknown error occurred. Please try again.";
  }

  const firebaseError = error as {
    code?: string;
    message?: string;
  };

  console.log("FIREBASE ERROR CODE:", firebaseError.code);
  console.log("FIREBASE ERROR MESSAGE:", firebaseError.message);

  switch (firebaseError.code) {
    case "auth/email-already-in-use":
      return "This email is already registered. Try signing in instead.";

    case "auth/invalid-email":
      return "Please enter a valid email address.";

    case "auth/weak-password":
      return "Password is too weak. Use at least 6 characters.";

    case "auth/network-request-failed":
      return "Network error. Check your internet connection.";

    case "auth/operation-not-allowed":
      return "Email/Password authentication is not enabled.";

    case "auth/invalid-api-key":
      return "Firebase API key is invalid. Check the .env file.";

    case "auth/configuration-not-found":
      return "Firebase Authentication configuration was not found.";

    case "auth/too-many-requests":
      return "Too many requests. Wait briefly and try again.";

    default:
      return `${firebaseError.code ?? "Firebase error"}: ${
        firebaseError.message ?? "Account creation failed."
      }`;
  }
}
export default function SignUpScreen() {
  const handleSignUp = async (
    values: SignUpFormValues,
    formikHelpers: FormikHelpers<SignUpFormValues>,
  ): Promise<void> => {
    const { resetForm, setSubmitting } = formikHelpers;

    try {
      const normalizedEmail = values.email.trim().toLowerCase();
      const normalizedName = values.fullName.trim();

      const userCredential = await createUserWithEmailAndPassword(
        auth,
        normalizedEmail,
        values.password,
      );

      await updateProfile(userCredential.user, {
        displayName: normalizedName,
      });

      resetForm();

      Alert.alert(
        "Account Created",
        `Welcome, ${normalizedName}! Your account was created successfully.`,
        [
          {
            text: "Continue",
            onPress: () => router.replace("/"),
          },
        ],
      );
    } catch (error: unknown) {
      Alert.alert("Sign Up Failed", getFirebaseErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <Text style={styles.title}>Create Account</Text>

          <Text style={styles.subtitle}>
            Sign up to access the employee portal
          </Text>

          <Formik<SignUpFormValues>
            initialValues={initialValues}
            validationSchema={SignUpSchema}
            validateOnMount
            onSubmit={handleSignUp}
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
              const buttonDisabled = !isValid || !dirty || isSubmitting;

              return (
                <View>
                  <Text style={styles.label}>Full Name</Text>

                  <TextInput
                    style={[
                      styles.input,
                      touched.fullName && errors.fullName
                        ? styles.inputError
                        : undefined,
                    ]}
                    placeholder="Enter your full name"
                    placeholderTextColor="#8A94A6"
                    value={values.fullName}
                    onChangeText={handleChange("fullName")}
                    onBlur={handleBlur("fullName")}
                    autoCapitalize="words"
                    autoCorrect={false}
                    editable={!isSubmitting}
                    returnKeyType="next"
                  />

                  {touched.fullName && errors.fullName ? (
                    <Text style={styles.error}>{errors.fullName}</Text>
                  ) : null}

                  <Text style={styles.label}>Email Address</Text>

                  <TextInput
                    style={[
                      styles.input,
                      touched.email && errors.email
                        ? styles.inputError
                        : undefined,
                    ]}
                    placeholder="Enter your email"
                    placeholderTextColor="#8A94A6"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={values.email}
                    onChangeText={handleChange("email")}
                    onBlur={handleBlur("email")}
                    editable={!isSubmitting}
                    returnKeyType="next"
                  />

                  {touched.email && errors.email ? (
                    <Text style={styles.error}>{errors.email}</Text>
                  ) : null}

                  <Text style={styles.label}>Password</Text>

                  <TextInput
                    style={[
                      styles.input,
                      touched.password && errors.password
                        ? styles.inputError
                        : undefined,
                    ]}
                    placeholder="Create a password"
                    placeholderTextColor="#8A94A6"
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={values.password}
                    onChangeText={handleChange("password")}
                    onBlur={handleBlur("password")}
                    editable={!isSubmitting}
                    returnKeyType="next"
                  />

                  {touched.password && errors.password ? (
                    <Text style={styles.error}>{errors.password}</Text>
                  ) : null}

                  <Text style={styles.label}>Confirm Password</Text>

                  <TextInput
                    style={[
                      styles.input,
                      touched.confirmPassword && errors.confirmPassword
                        ? styles.inputError
                        : undefined,
                    ]}
                    placeholder="Confirm your password"
                    placeholderTextColor="#8A94A6"
                    secureTextEntry
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={values.confirmPassword}
                    onChangeText={handleChange("confirmPassword")}
                    onBlur={handleBlur("confirmPassword")}
                    editable={!isSubmitting}
                    returnKeyType="done"
                    onSubmitEditing={() => {
                      if (!buttonDisabled) {
                        handleSubmit();
                      }
                    }}
                  />

                  {touched.confirmPassword && errors.confirmPassword ? (
                    <Text style={styles.error}>{errors.confirmPassword}</Text>
                  ) : null}

                  <TouchableOpacity
                    style={[
                      styles.button,
                      buttonDisabled ? styles.buttonDisabled : undefined,
                    ]}
                    onPress={() => handleSubmit()}
                    disabled={buttonDisabled}
                    activeOpacity={0.8}
                  >
                    {isSubmitting ? (
                      <View style={styles.loadingContent}>
                        <ActivityIndicator size="small" color="#FFFFFF" />

                        <Text style={styles.buttonText}>
                          Creating Account...
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.buttonText}>Sign Up</Text>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.signInLink}
                    onPress={() => router.replace("/sign-in")}
                    disabled={isSubmitting}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.accountText}>
                      Already have an account?{" "}
                      <Text style={styles.linkText}>Sign In</Text>
                    </Text>
                  </TouchableOpacity>
                </View>
              );
            }}
          </Formik>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F5F7FB",
  },

  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 22,
  },

  container: {
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 24,
    elevation: 4,
    shadowColor: "#000000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },

  title: {
    fontSize: 32,
    fontWeight: "700",
    textAlign: "center",
    color: "#111827",
    marginBottom: 8,
  },

  subtitle: {
    textAlign: "center",
    color: "#6B7280",
    marginBottom: 28,
    fontSize: 15,
  },

  label: {
    color: "#374151",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 7,
  },

  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 16,
    color: "#111827",
    backgroundColor: "#FFFFFF",
    marginBottom: 7,
  },

  inputError: {
    borderColor: "#DC2626",
    backgroundColor: "#FEF2F2",
  },

  error: {
    color: "#DC2626",
    fontSize: 13,
    marginBottom: 10,
  },

  button: {
    backgroundColor: "#2563EB",
    minHeight: 52,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 14,
    paddingHorizontal: 16,
  },

  buttonDisabled: {
    backgroundColor: "#93C5FD",
  },

  loadingContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    columnGap: 10,
  },

  buttonText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
  },

  signInLink: {
    alignItems: "center",
    marginTop: 20,
    paddingVertical: 4,
  },

  accountText: {
    color: "#6B7280",
    fontSize: 14,
  },

  linkText: {
    color: "#2563EB",
    fontWeight: "700",
  },
});
