import Foundation
import LocalAuthentication
import Security

enum BiometricAuth {
    private static let service = "com.micron.sematrix.portal.auth"
    private static let emailAccount = "saved_email"
    private static let passwordAccount = "saved_password"

    static var isBiometricAvailable: Bool {
        let ctx = LAContext()
        var err: NSError?
        return ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &err)
    }

    static var biometricLabel: String {
        let ctx = LAContext()
        var err: NSError?
        _ = ctx.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: &err)
        return ctx.biometryType == .touchID ? "Touch ID" : "Face ID"
    }

    static var hasSavedCredentials: Bool {
        read(account: emailAccount) != nil && read(account: passwordAccount) != nil
    }

    static func saveCredentials(email: String, password: String) {
        save(value: email, account: emailAccount)
        save(value: password, account: passwordAccount)
    }

    static func clearCredentials() {
        delete(account: emailAccount)
        delete(account: passwordAccount)
    }

    static func authenticateAndReadCredentials() async throws -> (email: String, password: String) {
        let ctx = LAContext()
        ctx.localizedCancelTitle = "Use Password"
        let success = try await ctx.evaluatePolicy(
            .deviceOwnerAuthenticationWithBiometrics,
            localizedReason: "Sign in to Micron Employee Portal"
        )
        guard success,
              let email = read(account: emailAccount),
              let password = read(account: passwordAccount) else {
            throw NSError(domain: "BiometricAuth", code: 1, userInfo: [NSLocalizedDescriptionKey: "No saved Face ID credentials found."])
        }
        return (email, password)
    }

    private static func save(value: String, account: String) {
        guard let data = value.data(using: .utf8) else { return }
        delete(account: account)
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecValueData as String: data
        ]
        SecItemAdd(query as CFDictionary, nil)
    }

    private static func read(account: String) -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var item: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &item)
        guard status == errSecSuccess, let data = item as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    private static func delete(account: String) {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account
        ]
        SecItemDelete(query as CFDictionary)
    }
}
