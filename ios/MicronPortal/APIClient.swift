import Foundation
import SwiftUI

@MainActor
final class APIClient: ObservableObject {
    let baseURL = "https://erp-beta-ashy.vercel.app"

    @Published var token: String? {
        didSet {
            if let token {
                UserDefaults.standard.set(token, forKey: "portal_jwt")
            } else {
                UserDefaults.standard.removeObject(forKey: "portal_jwt")
            }
        }
    }
    @Published var portal: PortalResponse?
    @Published var busy = false
    @Published var errorMessage: String?
    @Published var noticeMessage: String?
    @Published var mustChangePassword = false
    @Published var hasFaceIDCredentials = BiometricAuth.hasSavedCredentials

    init() {
        UserDefaults.standard.removeObject(forKey: "portal_base_url")
        self.token = UserDefaults.standard.string(forKey: "portal_jwt")
    }

    private func endpointURL() throws -> URL {
        guard let url = URL(string: baseURL + "/api/portal") else {
            throw NSError(domain: "Portal", code: 0, userInfo: [NSLocalizedDescriptionKey: "Invalid server URL"])
        }
        return url
    }

    private func makeRequest(method: String, body: [String: Any]? = nil) throws -> URLRequest {
        var req = URLRequest(url: try endpointURL())
        req.httpMethod = method
        req.timeoutInterval = 20
        req.setValue("ios", forHTTPHeaderField: "X-Portal-Client")
        if let token {
            req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        if let body {
            req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            req.httpBody = try JSONSerialization.data(withJSONObject: body)
        }
        return req
    }

    func fetchPortal() async {
        busy = true
        defer { busy = false }
        do {
            let req = try makeRequest(method: "GET")
            let (data, response) = try await URLSession.shared.data(for: req)
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            if status == 401 {
                self.portal = nil
                self.token = nil
                return
            }
            if let actionCheck = try? JSONDecoder().decode(ActionResponse.self, from: data), actionCheck.change == true {
                self.mustChangePassword = true
                self.portal = nil
                return
            }
            guard (200..<300).contains(status) else {
                let err = (try? JSONDecoder().decode(ActionResponse.self, from: data))?.error ?? "Unable to load workspace"
                self.errorMessage = err
                return
            }
            self.portal = try JSONDecoder().decode(PortalResponse.self, from: data)
            self.mustChangePassword = false
            self.errorMessage = nil
        } catch {
            self.errorMessage = error.localizedDescription
        }
    }

    func login(email: String, password: String, saveForFaceID: Bool = true) async {
        busy = true
        errorMessage = nil
        defer { busy = false }
        do {
            let req = try makeRequest(method: "POST", body: [
                "action": "login",
                "email": email,
                "password": password
            ])
            let (data, response) = try await URLSession.shared.data(for: req)
            let decoded = try JSONDecoder().decode(ActionResponse.self, from: data)
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            guard (200..<300).contains(status), decoded.ok == true else {
                errorMessage = decoded.error ?? "Sign-in failed"
                return
            }
            if saveForFaceID {
                BiometricAuth.saveCredentials(email: email, password: password)
                hasFaceIDCredentials = true
            }
            if let tok = decoded.token {
                self.token = tok
            }
            await fetchPortal()
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func loginWithFaceID() async {
        errorMessage = nil
        do {
            let creds = try await BiometricAuth.authenticateAndReadCredentials()
            await login(email: creds.email, password: creds.password, saveForFaceID: false)
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    func clearFaceID() {
        BiometricAuth.clearCredentials()
        hasFaceIDCredentials = false
        noticeMessage = "Saved Face ID credentials removed."
    }

    func downloadPDF(docId: String) async -> URL? {
        busy = true
        defer { busy = false }
        guard let encoded = docId.addingPercentEncoding(withAllowedCharacters: .urlQueryAllowed),
              let url = URL(string: "\(baseURL)/api/portal?pdf=\(encoded)") else { return nil }
        var req = URLRequest(url: url)
        req.httpMethod = "GET"
        req.setValue("ios", forHTTPHeaderField: "X-Portal-Client")
        if let token { req.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization") }
        do {
            let (data, response) = try await URLSession.shared.data(for: req)
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            guard (200..<300).contains(status) else {
                errorMessage = "Unable to download PDF"
                return nil
            }
            let fileURL = FileManager.default.temporaryDirectory.appendingPathComponent("micron-\(docId).pdf")
            try data.write(to: fileURL)
            return fileURL
        } catch {
            errorMessage = error.localizedDescription
            return nil
        }
    }

    func sendAction(_ payload: [String: Any], successText: String = "Saved.") async -> Bool {
        busy = true
        errorMessage = nil
        noticeMessage = nil
        defer { busy = false }
        do {
            let req = try makeRequest(method: "POST", body: payload)
            let (data, response) = try await URLSession.shared.data(for: req)
            let decoded = try JSONDecoder().decode(ActionResponse.self, from: data)
            let status = (response as? HTTPURLResponse)?.statusCode ?? 0
            guard (200..<300).contains(status), decoded.ok == true else {
                if status == 401 {
                    self.token = nil
                    self.portal = nil
                }
                errorMessage = decoded.error ?? "Request failed"
                return false
            }
            if (payload["action"] as? String) == "logout" {
                self.token = nil
                self.portal = nil
                noticeMessage = "Signed out."
                return true
            }
            if let tok = decoded.token {
                self.token = tok
            }
            await fetchPortal()
            noticeMessage = successText
            return true
        } catch {
            errorMessage = error.localizedDescription
            return false
        }
    }
}
