import SwiftUI

struct LoginView: View {
    @EnvironmentObject var api: APIClient
    @State private var email = "Vishwatejamanda@Micronin.onmicrosoft.com"
    @State private var password = ""
    @State private var rememberFaceID = true

    var body: some View {
        ZStack {
            LinearGradient(
                colors: [Color(red: 0.09, green: 0.05, blue: 0.18), Color(red: 0.36, green: 0.13, blue: 0.71)],
                startPoint: .topLeading,
                endPoint: .bottomTrailing
            )
            .ignoresSafeArea()

            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    VStack(alignment: .leading, spacing: 10) {
                        BrandLogosView(lightText: true)
                        Text("MICRON · SEMATRIX")
                            .font(.caption.bold())
                            .tracking(1.6)
                            .foregroundColor(Color(red: 0.87, green: 0.84, blue: 1.0))
                        Text("Employee Portal")
                            .font(.largeTitle.bold())
                            .foregroundColor(.white)
                        Text("Sign in with your portal credentials or Face ID to access leave, calendar, payroll, and attendance.")
                            .font(.subheadline)
                            .foregroundColor(Color.white.opacity(0.82))
                    }
                    .padding(.top, 28)

                    VStack(alignment: .leading, spacing: 14) {
                        HStack {
                            Text("Sign in")
                                .font(.title2.bold())
                                .foregroundColor(Color(red: 0.12, green: 0.09, blue: 0.20))
                            Spacer()
                            Label("Vercel API", systemImage: "checkmark.seal.fill")
                                .font(.caption2.bold())
                                .padding(.horizontal, 8)
                                .padding(.vertical, 4)
                                .background(Color.green.opacity(0.14))
                                .foregroundColor(.green)
                                .clipShape(Capsule())
                        }

                        if BiometricAuth.isBiometricAvailable && api.hasFaceIDCredentials {
                            Button {
                                Task { await api.loginWithFaceID() }
                            } label: {
                                HStack(spacing: 10) {
                                    Image(systemName: BiometricAuth.biometricLabel == "Touch ID" ? "touchid" : "faceid")
                                        .font(.title3)
                                    Text("Sign in with \(BiometricAuth.biometricLabel)")
                                        .fontWeight(.semibold)
                                }
                                .frame(maxWidth: .infinity)
                                .padding(.vertical, 14)
                                .background(Color(red: 0.96, green: 0.94, blue: 1.0))
                                .foregroundColor(Color(red: 0.36, green: 0.13, blue: 0.71))
                                .overlay(
                                    RoundedRectangle(cornerRadius: 12)
                                        .stroke(Color(red: 0.77, green: 0.71, blue: 0.99), lineWidth: 1.5)
                                )
                                .cornerRadius(12)
                            }
                            .disabled(api.busy)

                            HStack {
                                Rectangle().frame(height: 1).foregroundColor(Color.secondary.opacity(0.25))
                                Text("or use email").font(.caption).foregroundColor(.secondary)
                                Rectangle().frame(height: 1).foregroundColor(Color.secondary.opacity(0.25))
                            }
                        }

                        VStack(alignment: .leading, spacing: 6) {
                            Text("Email")
                                .font(.caption.bold())
                                .foregroundColor(.secondary)
                            TextField("Enter your email", text: $email)
                                .textInputAutocapitalization(.never)
                                .keyboardType(.emailAddress)
                                .autocorrectionDisabled()
                                .padding(12)
                                .background(Color(uiColor: .secondarySystemBackground))
                                .cornerRadius(10)
                        }

                        VStack(alignment: .leading, spacing: 6) {
                            Text("Password")
                                .font(.caption.bold())
                                .foregroundColor(.secondary)
                            SecureField("Enter password", text: $password)
                                .padding(12)
                                .background(Color(uiColor: .secondarySystemBackground))
                                .cornerRadius(10)
                        }

                        if BiometricAuth.isBiometricAvailable {
                            Toggle("Enable \(BiometricAuth.biometricLabel) sign-in", isOn: $rememberFaceID)
                                .font(.subheadline)
                                .tint(Color(red: 0.43, green: 0.16, blue: 0.85))
                        }

                        if let err = api.errorMessage {
                            Text(err)
                                .font(.footnote.bold())
                                .foregroundColor(.red)
                        }

                        Button {
                            Task { await api.login(email: email, password: password, saveForFaceID: rememberFaceID) }
                        } label: {
                            HStack {
                                if api.busy { ProgressView().tint(.white) }
                                Text(api.busy ? "Signing in..." : "Sign in")
                                    .fontWeight(.semibold)
                            }
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 14)
                            .background(Color(red: 0.43, green: 0.16, blue: 0.85))
                            .foregroundColor(.white)
                            .cornerRadius(12)
                        }
                        .disabled(api.busy || email.isEmpty || password.isEmpty)

                        Text("Server: \(api.baseURL)")
                            .font(.caption2)
                            .foregroundColor(.secondary)
                    }
                    .padding(20)
                    .background(Color(uiColor: .systemBackground))
                    .cornerRadius(20)
                    .shadow(color: .black.opacity(0.22), radius: 18, y: 10)
                }
                .padding(20)
            }
        }
    }
}
