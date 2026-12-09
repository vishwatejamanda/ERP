import SwiftUI

struct LoginView: View {
    @EnvironmentObject var api: APIClient
    @State private var email = "Vishwatejamanda@Micronin.onmicrosoft.com"
    @State private var password = ""
    @State private var showServerConfig = false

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
                    VStack(alignment: .leading, spacing: 6) {
                        Text("MICRON · SEMATRIX")
                            .font(.caption.bold())
                            .tracking(1.6)
                            .foregroundColor(Color(red: 0.87, green: 0.84, blue: 1.0))
                        Text("Employee Portal")
                            .font(.largeTitle.bold())
                            .foregroundColor(.white)
                        Text("Sign in with your portal credentials to access leave, calendar, payroll, and attendance.")
                            .font(.subheadline)
                            .foregroundColor(Color.white.opacity(0.82))
                    }
                    .padding(.top, 28)

                    VStack(alignment: .leading, spacing: 14) {
                        Text("Sign in")
                            .font(.title2.bold())
                            .foregroundColor(Color(red: 0.12, green: 0.09, blue: 0.20))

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

                        DisclosureGroup("Portal API Server URL", isExpanded: $showServerConfig) {
                            VStack(alignment: .leading, spacing: 6) {
                                TextField("https://your-app.vercel.app", text: $api.baseURL)
                                    .textInputAutocapitalization(.never)
                                    .keyboardType(.URL)
                                    .autocorrectionDisabled()
                                    .padding(10)
                                    .background(Color(uiColor: .secondarySystemBackground))
                                    .cornerRadius(8)
                                Text("Set this to your deployed Vercel URL (or http://localhost:3000 in Simulator).")
                                    .font(.caption2)
                                    .foregroundColor(.secondary)
                            }
                            .padding(.top, 6)
                        }
                        .font(.caption.bold())
                        .tint(Color(red: 0.43, green: 0.16, blue: 0.85))

                        if let err = api.errorMessage {
                            Text(err)
                                .font(.footnote.bold())
                                .foregroundColor(.red)
                        }

                        Button {
                            Task { await api.login(email: email, password: password) }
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
