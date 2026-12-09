import SwiftUI

struct PayrollProfileView: View {
    @EnvironmentObject var api: APIClient
    let portal: PortalResponse

    private var payslips: [PortalRow] {
        portal.own.filter { $0.kind == "Payroll" }.sorted { $0.start > $1.start }
    }

    private func formatINR(_ value: Double) -> String {
        let f = NumberFormatter()
        f.numberStyle = .currency
        f.currencyCode = "INR"
        f.maximumFractionDigits = 0
        return f.string(from: NSNumber(value: value)) ?? "₹\(Int(value))"
    }

    var body: some View {
        NavigationStack {
            List {
                Section("Payroll (Payday: 1st–7th Every Month)") {
                    ForEach(payslips) { slip in
                        HStack {
                            VStack(alignment: .leading, spacing: 3) {
                                Text(String(slip.start.prefix(7)))
                                    .fontWeight(.semibold)
                                Text(slip.title)
                                    .font(.caption)
                                    .foregroundColor(.secondary)
                            }
                            Spacer()
                            Text(formatINR(slip.netPay))
                                .fontWeight(.bold)
                                .foregroundColor(Color(red: 0.36, green: 0.13, blue: 0.71))
                        }
                    }
                }

                Section("My Profile") {
                    LabeledContent("Name", value: portal.me.name)
                    LabeledContent("Employee ID", value: portal.me.id)
                    LabeledContent("Email", value: portal.me.email)
                    LabeledContent("Phone", value: portal.me.details["phone"] ?? "—")
                    LabeledContent("Aadhaar", value: portal.me.details["Aadhaar"] ?? "—")
                    LabeledContent("PAN", value: portal.me.details["PAN"] ?? "—")
                    LabeledContent("Department", value: portal.me.department)
                }

                Section("Security & 2FA Authentication") {
                    if let unlockAt = portal.passwordUnlockAt {
                        let unlockDate = Date(timeIntervalSince1970: unlockAt / 1000.0)
                        if unlockDate > Date() {
                            Text("12h Password Timer Active · Unlocks \(unlockDate.formatted())")
                                .font(.caption)
                                .foregroundColor(.orange)
                        } else {
                            Text("12h Timer Complete — Ready to set new password on web/API.")
                                .font(.caption)
                                .foregroundColor(.green)
                        }
                    } else {
                        Button("Request Password Change (12h Timer)") {
                            Task {
                                _ = await api.sendAction(["action": "password_request"], successText: "12-hour timer started.")
                            }
                        }
                    }

                    let msLinked = portal.twoFactor?.microsoft ?? false
                    let gaLinked = portal.twoFactor?.google ?? false

                    Button {
                        Task { _ = await api.sendAction(["action": "toggle_2fa", "title": "microsoft"]) }
                    } label: {
                        HStack {
                            Label("Microsoft Authenticator", systemImage: "lock.shield.fill")
                            Spacer()
                            Text(msLinked ? "Linked" : "Link")
                                .foregroundColor(msLinked ? .green : .accentColor)
                        }
                    }

                    Button {
                        Task { _ = await api.sendAction(["action": "toggle_2fa", "title": "google"]) }
                    } label: {
                        HStack {
                            Label("Google Authenticator", systemImage: "key.fill")
                            Spacer()
                            Text(gaLinked ? "Linked" : "Link")
                                .foregroundColor(gaLinked ? .green : .accentColor)
                        }
                    }

                    if BiometricAuth.isBiometricAvailable {
                        HStack {
                            Label("\(BiometricAuth.biometricLabel) Sign-In", systemImage: BiometricAuth.biometricLabel == "Touch ID" ? "touchid" : "faceid")
                            Spacer()
                            if api.hasFaceIDCredentials {
                                Button("Disable", role: .destructive) {
                                    api.clearFaceID()
                                }
                                .font(.caption.bold())
                            } else {
                                Text("Sign in with password to enable")
                                    .font(.caption)
                                    .foregroundColor(.secondary)
                            }
                        }
                    }
                }

                Section {
                    Button("Sign Out", role: .destructive) {
                        Task { _ = await api.sendAction(["action": "logout"], successText: "Signed out.") }
                    }
                }

                Section {
                    HStack {
                        Spacer()
                        BrandLogosView(lightText: false)
                        Spacer()
                    }
                    .listRowBackground(Color.clear)
                }
            }
            .navigationTitle("Payroll & Profile")
            .refreshable { await api.fetchPortal() }
        }
    }
}
