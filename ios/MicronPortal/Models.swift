import Foundation

struct Person: Codable, Identifiable {
    let id: String
    let name: String
    let email: String
    let manager: String?
    let role: String
    let title: String
    let department: String
}

struct MePerson: Codable {
    let id: String
    let name: String
    let email: String
    let manager: String?
    let role: String
    let title: String
    let department: String
    let details: [String: String]
}

struct PortalRow: Codable, Identifiable {
    let id: String
    let owner: String
    let kind: String
    let title: String
    let start: String
    let end: String
    let status: String
    let body: String

    var parsedBody: [String: Any] {
        guard let data = body.data(using: .utf8),
              let obj = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
            return [:]
        }
        return obj
    }

    var noteText: String? {
        parsedBody["note"] as? String
    }

    var daysCount: Double {
        (parsedBody["days"] as? NSNumber)?.doubleValue ?? 0
    }

    var netPay: Double {
        let b = parsedBody
        if let gross = (b["Gross salary"] as? NSNumber)?.doubleValue {
            let tuition = (b["MBA tuition deduction"] as? NSNumber)?.doubleValue ?? 0
            return gross - tuition
        }
        let basic = (b["basic"] as? NSNumber)?.doubleValue ?? 0
        let hra = (b["hra"] as? NSNumber)?.doubleValue ?? 0
        let allowance = (b["allowance"] as? NSNumber)?.doubleValue ?? 0
        let pf = (b["pf"] as? NSNumber)?.doubleValue ?? 0
        let pt = (b["professionalTax"] as? NSNumber)?.doubleValue ?? 0
        let tds = (b["tds"] as? NSNumber)?.doubleValue ?? 0
        return basic + hra + allowance - pf - pt - tds
    }
}

struct AwayRow: Codable, Identifiable {
    let id: String
    let owner: String
    let start: String
    let end: String
}

struct TwoFactorState: Codable {
    let microsoft: Bool
    let google: Bool
}

struct PortalResponse: Codable {
    let me: MePerson
    let own: [PortalRow]
    let team: [PortalRow]
    let directory: [Person]
    let today: String
    let limits: [String: Double]
    let away: [AwayRow]
    let passwordUnlockAt: Double?
    let twoFactor: TwoFactorState?
    let notificationsReadAt: Double?
}

struct ActionResponse: Codable {
    let ok: Bool?
    let token: String?
    let error: String?
    let change: Bool?
}
