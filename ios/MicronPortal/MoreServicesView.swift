import SwiftUI

struct MoreServicesView: View {
    @EnvironmentObject var api: APIClient
    let portal: PortalResponse

    var body: some View {
        NavigationStack {
            List {
                Section("People & Requests") {
                    NavigationLink(destination: ProfileDetailView(portal: portal)) {
                        Label("My Profile", systemImage: "person.circle.fill")
                    }
                    NavigationLink(destination: LeaveOverviewView(portal: portal)) {
                        Label("Leave Balances", systemImage: "calendar.badge.clock")
                    }
                    NavigationLink(destination: DirectoryView(portal: portal)) {
                        Label("Directory", systemImage: "person.3.fill")
                    }
                    NavigationLink(destination: NotificationsNewsView(portal: portal)) {
                        Label("Notifications & News", systemImage: "bell.badge.fill")
                    }
                }

                Section("Growth, Benefits & Support") {
                    NavigationLink(destination: ModuleRecordsView(portal: portal, pageTitle: "Performance", kind: "Performance", extraKind: "Feedback", actionLabel: "Feedback")) {
                        Label("Performance", systemImage: "chart.line.uptrend.xyaxis")
                    }
                    NavigationLink(destination: ModuleRecordsView(portal: portal, pageTitle: "Benefits", kind: "Benefits", extraKind: "Dependent", actionLabel: "Dependent")) {
                        Label("Benefits", systemImage: "heart.text.square.fill")
                    }
                    NavigationLink(destination: ModuleRecordsView(portal: portal, pageTitle: "Learning", kind: "Learning", extraKind: nil, actionLabel: nil)) {
                        Label("Learning", systemImage: "graduationcap.fill")
                    }
                    NavigationLink(destination: HelpdeskView(portal: portal)) {
                        Label("Helpdesk", systemImage: "wrench.and.screwdriver.fill")
                    }
                    NavigationLink(destination: DocumentsView()) {
                        Label("Documents", systemImage: "doc.on.doc.fill")
                    }
                }

                if portal.me.role == "MANAGER" || portal.me.role == "HR_ADMIN" {
                    Section("Leadership & Admin") {
                        NavigationLink(destination: ManagerPortalView(portal: portal)) {
                            Label("Manager Approvals", systemImage: "checkmark.shield.fill")
                        }
                        if portal.me.role == "HR_ADMIN" {
                            NavigationLink(destination: HRAdminView(portal: portal)) {
                                Label("HR Admin", systemImage: "building.2.fill")
                            }
                        }
                    }
                }

                Section("Account & Security") {
                    NavigationLink(destination: SettingsSecurityView(portal: portal)) {
                        Label("Settings & 2FA Authentication", systemImage: "lock.shield.fill")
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
            .navigationTitle("All Services")
        }
    }
}

struct ProfileDetailView: View {
    @EnvironmentObject var api: APIClient
    let portal: PortalResponse
    @State private var field = "phone"
    @State private var newValue = ""

    var body: some View {
        List {
            Section("Employee Info") {
                LabeledContent("Name", value: portal.me.name)
                LabeledContent("ID", value: portal.me.id)
                LabeledContent("Email", value: portal.me.email)
                LabeledContent("Title", value: portal.me.title)
                LabeledContent("Department", value: portal.me.department)
                ForEach(portal.me.details.keys.sorted(), id: \.self) { k in
                    LabeledContent(k.capitalized, value: portal.me.details[k] ?? "")
                }
            }
            Section("Request Profile Update") {
                Picker("Field", selection: $field) {
                    ForEach(["phone", "emergency", "skills", "education"], id: \.self) { Text($0.capitalized).tag($0) }
                }
                TextField("New value", text: $newValue)
                Button("Submit Update Request") {
                    Task {
                        let ok = await api.sendAction(["action": "create", "kind": "Profile change", "title": field, "note": newValue], successText: "Profile update requested.")
                        if ok { newValue = "" }
                    }
                }
                .disabled(api.busy || newValue.trimmingCharacters(in: .whitespaces).isEmpty)
            }
        }
        .navigationTitle("My Profile")
    }
}

struct LeaveOverviewView: View {
    @EnvironmentObject var api: APIClient
    let portal: PortalResponse

    private func balance(_ kind: String) -> Double {
        let base = portal.limits[kind] ?? 0
        let used = portal.own.filter { $0.kind == "Leave" && $0.title == kind && ["Pending", "Approved"].contains($0.status) }.reduce(0.0) { $0 + $1.daysCount }
        return max(0, base - used)
    }

    var body: some View {
        List {
            Section("Available Balances") {
                ForEach(portal.limits.keys.sorted(), id: \.self) { k in
                    LabeledContent(k, value: String(format: "%.1f days", balance(k)))
                }
            }
            Section("My Leave Requests") {
                ForEach(portal.own.filter { $0.kind == "Leave" }) { r in
                    HStack {
                        VStack(alignment: .leading) {
                            Text(r.title).fontWeight(.semibold)
                            Text("\(r.start) – \(r.end) (\(String(format: "%.1f", r.daysCount))d)")
                                .font(.caption)
                                .foregroundColor(.secondary)
                        }
                        Spacer()
                        if r.status == "Pending" {
                            Button("Cancel") {
                                Task { _ = await api.sendAction(["action": "cancel", "id": r.id], successText: "Leave cancelled.") }
                            }
                            .font(.caption.bold())
                            .foregroundColor(.red)
                        } else {
                            StatusPill(status: r.status)
                        }
                    }
                }
            }
        }
        .navigationTitle("Leave")
    }
}

struct DirectoryView: View {
    let portal: PortalResponse
    @State private var query = ""

    private func nameFor(_ id: String?) -> String {
        guard let id else { return "None" }
        return portal.directory.first { $0.id == id }?.name ?? id
    }

    var filtered: [Person] {
        let q = query.trimmingCharacters(in: .whitespaces).lowercased()
        if q.isEmpty { return portal.directory }
        return portal.directory.filter { ($0.name + " " + $0.department + " " + $0.email).lowercased().contains(q) }
    }

    var body: some View {
        List {
            Section("Reporting Line") {
                LabeledContent("Manager", value: nameFor(portal.me.manager))
                let reports = portal.directory.filter { $0.manager == portal.me.id }.map(\.name).joined(separator: ", ")
                LabeledContent("Direct Reports", value: reports.isEmpty ? "None" : reports)
            }
            Section("Colleagues") {
                ForEach(filtered) { p in
                    VStack(alignment: .leading, spacing: 2) {
                        Text(p.name).fontWeight(.semibold)
                        Text("\(p.title) · \(p.department)").font(.caption).foregroundColor(.secondary)
                        Text(p.email).font(.caption2).foregroundColor(.purple)
                    }
                }
            }
        }
        .searchable(text: $query, prompt: "Find a colleague")
        .navigationTitle("Directory")
    }
}

struct NotificationsNewsView: View {
    @EnvironmentObject var api: APIClient
    let portal: PortalResponse

    var body: some View {
        List {
            Section {
                Button("Mark All as Read") {
                    Task { _ = await api.sendAction(["action": "read_notifications"], successText: "Notifications marked read.") }
                }
            }
            Section("Announcements") {
                ForEach(portal.own.filter { $0.kind == "News" }) { n in
                    VStack(alignment: .leading, spacing: 4) {
                        Text(n.title).fontWeight(.semibold)
                        if let summary = n.summaryText { Text(summary).font(.footnote) }
                        Text(n.start).font(.caption).foregroundColor(.secondary)
                    }
                }
            }
            Section("Request Updates") {
                ForEach(portal.own.filter { ["Approved", "Rejected", "Pending"].contains($0.status) }) { r in
                    HStack {
                        VStack(alignment: .leading) {
                            Text("\(r.kind): \(r.title)").fontWeight(.semibold)
                            Text(r.start).font(.caption).foregroundColor(.secondary)
                            if let dn = r.decisionNote { Text("Note: \(dn)").font(.caption2).foregroundColor(.purple) }
                        }
                        Spacer()
                        StatusPill(status: r.status)
                    }
                }
            }
        }
        .navigationTitle("Notifications")
    }
}

struct ModuleRecordsView: View {
    @EnvironmentObject var api: APIClient
    let portal: PortalResponse
    let pageTitle: String
    let kind: String
    let extraKind: String?
    let actionLabel: String?

    @State private var title = ""
    @State private var note = ""

    var rows: [PortalRow] {
        portal.own.filter { $0.kind == kind || (extraKind != nil && $0.kind == extraKind) }
    }

    var body: some View {
        List {
            Section(pageTitle) {
                ForEach(rows) { r in
                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Text(r.title).fontWeight(.semibold)
                            Spacer()
                            StatusPill(status: r.status)
                        }
                        if let s = r.summaryText { Text(s).font(.footnote) }
                        if let p = r.progressValue {
                            ProgressView(value: p, total: 100)
                        }
                        if ["Active", "Assigned", "Eligible"].contains(r.status) {
                            Button(r.kind == "Benefits" ? "Enroll" : "Mark Complete") {
                                Task { _ = await api.sendAction(["action": "complete", "id": r.id]) }
                            }
                            .font(.caption.bold())
                        }
                    }
                    .padding(.vertical, 2)
                }
            }

            if let extraKind, let actionLabel {
                Section("Add \(actionLabel)") {
                    TextField("Title", text: $title)
                    TextField("Details", text: $note)
                    Button("Submit \(actionLabel)") {
                        Task {
                            let ok = await api.sendAction(["action": "create", "kind": extraKind, "title": title, "note": note])
                            if ok { title = ""; note = "" }
                        }
                    }
                    .disabled(api.busy || title.isEmpty)
                }
            }
        }
        .navigationTitle(pageTitle)
    }
}

struct HelpdeskView: View {
    @EnvironmentObject var api: APIClient
    let portal: PortalResponse
    @State private var category = "Asset"
    @State private var details = ""

    var body: some View {
        List {
            Section("Raise Support Ticket") {
                Picker("Category", selection: $category) {
                    ForEach(["Asset", "Access", "Software"], id: \.self) { Text($0).tag($0) }
                }
                TextField("Describe your issue", text: $details, axis: .vertical).lineLimit(2...4)
                Button("Submit Ticket") {
                    Task {
                        let ok = await api.sendAction(["action": "create", "kind": "Ticket", "title": category, "note": details], successText: "Ticket raised.")
                        if ok { details = "" }
                    }
                }
                .disabled(api.busy || details.trimmingCharacters(in: .whitespaces).isEmpty)
            }
            Section("My Tickets") {
                ForEach(portal.own.filter { $0.kind == "Ticket" }) { t in
                    HStack {
                        VStack(alignment: .leading) {
                            Text(t.title).fontWeight(.semibold)
                            if let n = t.noteText { Text(n).font(.caption).foregroundColor(.secondary) }
                        }
                        Spacer()
                        StatusPill(status: t.status)
                    }
                }
            }
        }
        .navigationTitle("Helpdesk")
    }
}

struct DocumentsView: View {
    @EnvironmentObject var api: APIClient
    @State private var shareURL: URL?

    private let docs = [
        ("policy", "Leave Policy"),
        ("form", "Expense Claim Form"),
        ("verification", "Employment Verification Letter"),
        ("offer", "Offer Letter"),
        ("idproof", "ID Summary")
    ]

    var body: some View {
        List {
            ForEach(docs, id: \.0) { id, label in
                Button {
                    Task {
                        if let url = await api.downloadPDF(docId: id) { shareURL = url }
                    }
                } label: {
                    Label(label, systemImage: "arrow.down.doc.fill")
                }
            }
        }
        .navigationTitle("Documents")
        .sheet(isPresented: Binding(get: { shareURL != nil }, set: { if !$0 { shareURL = nil } })) {
            if let url = shareURL {
                ShareLink(item: url) {
                    Label("Share / Save PDF", systemImage: "square.and.arrow.up")
                        .font(.headline)
                        .padding()
                }
            }
        }
    }
}

struct ManagerPortalView: View {
    @EnvironmentObject var api: APIClient
    let portal: PortalResponse
    @State private var notes: [String: String] = [:]

    var pending: [PortalRow] {
        portal.team.filter { $0.status == "Pending" && $0.owner != portal.me.id }
    }

    var body: some View {
        List {
            Section("Approval Queue") {
                if pending.isEmpty {
                    Text("No pending team requests.").foregroundColor(.secondary)
                } else {
                    ForEach(pending) { r in
                        VStack(alignment: .leading, spacing: 6) {
                            Text("\(r.kind): \(r.title)").fontWeight(.semibold)
                            Text("\(r.start)\(r.end.isEmpty ? "" : " – \(r.end)")").font(.caption).foregroundColor(.secondary)
                            if let n = r.noteText { Text(n).font(.footnote) }
                            TextField("Optional reviewer note", text: Binding(get: { notes[r.id] ?? "" }, set: { notes[r.id] = $0 }))
                                .textFieldStyle(.roundedBorder)
                            HStack {
                                Button("Approve") {
                                    Task { _ = await api.sendAction(["action": "decision", "id": r.id, "title": "Approved", "note": notes[r.id] ?? ""]) }
                                }
                                .buttonStyle(.borderedProminent).tint(.green)
                                Button("Reject") {
                                    Task { _ = await api.sendAction(["action": "decision", "id": r.id, "title": "Rejected", "note": notes[r.id] ?? ""]) }
                                }
                                .buttonStyle(.bordered).tint(.red)
                            }
                        }
                        .padding(.vertical, 4)
                    }
                }
            }
        }
        .navigationTitle("Manager")
    }
}

struct HRAdminView: View {
    @EnvironmentObject var api: APIClient
    let portal: PortalResponse
    @State private var selectedEmp = ""
    @State private var newDept = ""
    @State private var policyCat = "Casual"
    @State private var policyDays = ""

    var body: some View {
        List {
            Section("Update Employee Department") {
                Picker("Employee", selection: $selectedEmp) {
                    ForEach(portal.directory) { p in Text(p.name).tag(p.id) }
                }
                TextField("New department", text: $newDept)
                Button("Update Department") {
                    let empId = selectedEmp.isEmpty ? (portal.directory.first?.id ?? "") : selectedEmp
                    Task {
                        let ok = await api.sendAction(["action": "admin", "kind": "Department", "id": empId, "note": newDept])
                        if ok { newDept = "" }
                    }
                }
                .disabled(api.busy || newDept.isEmpty)
            }

            Section("Update Leave Policy") {
                Picker("Category", selection: $policyCat) {
                    ForEach(portal.limits.keys.sorted(), id: \.self) { Text($0).tag($0) }
                }
                TextField("Days", text: $policyDays).keyboardType(.numberPad)
                Button("Update Allowance") {
                    Task {
                        let ok = await api.sendAction(["action": "admin", "kind": "Policy", "title": policyCat, "amount": Double(policyDays) ?? 0])
                        if ok { policyDays = "" }
                    }
                }
                .disabled(api.busy || policyDays.isEmpty)
            }

            Section("Audit Log") {
                ForEach(portal.audit ?? []) { a in
                    VStack(alignment: .leading) {
                        Text(a.title).font(.footnote.bold())
                        Text(a.start).font(.caption2).foregroundColor(.secondary)
                    }
                }
            }
        }
        .navigationTitle("HR Admin")
    }
}

struct SettingsSecurityView: View {
    @EnvironmentObject var api: APIClient
    let portal: PortalResponse

    var body: some View {
        List {
            Section("Password Change (12-Hour Security Timer)") {
                if let unlockAt = portal.passwordUnlockAt {
                    let unlockDate = Date(timeIntervalSince1970: unlockAt / 1000.0)
                    if unlockDate > Date() {
                        Text("Cooldown active · Unlocks \(unlockDate.formatted())")
                            .font(.caption).foregroundColor(.orange)
                    } else {
                        Text("12h Timer Complete — Ready to set new password on portal.")
                            .font(.caption).foregroundColor(.green)
                    }
                } else {
                    Button("Request Password Change (12h Timer)") {
                        Task { _ = await api.sendAction(["action": "password_request"], successText: "12-hour timer started.") }
                    }
                }
            }

            Section("Authentication (2FA)") {
                let msLinked = portal.twoFactor?.microsoft ?? false
                let gaLinked = portal.twoFactor?.google ?? false

                Button {
                    Task { _ = await api.sendAction(["action": "toggle_2fa", "title": "microsoft"]) }
                } label: {
                    HStack {
                        Label("Microsoft Authenticator", systemImage: "lock.shield.fill")
                        Spacer()
                        Text(msLinked ? "Linked" : "Link").foregroundColor(msLinked ? .green : .accentColor)
                    }
                }

                Button {
                    Task { _ = await api.sendAction(["action": "toggle_2fa", "title": "google"]) }
                } label: {
                    HStack {
                        Label("Google Authenticator", systemImage: "key.fill")
                        Spacer()
                        Text(gaLinked ? "Linked" : "Link").foregroundColor(gaLinked ? .green : .accentColor)
                    }
                }

                if BiometricAuth.isBiometricAvailable {
                    HStack {
                        Label("\(BiometricAuth.biometricLabel) Sign-In", systemImage: BiometricAuth.biometricLabel == "Touch ID" ? "touchid" : "faceid")
                        Spacer()
                        if api.hasFaceIDCredentials {
                            Button("Disable", role: .destructive) { api.clearFaceID() }.font(.caption.bold())
                        } else {
                            Text("Sign in with password to enable").font(.caption).foregroundColor(.secondary)
                        }
                    }
                }
            }

            Section {
                Button("Sign Out", role: .destructive) {
                    Task { _ = await api.sendAction(["action": "logout"], successText: "Signed out.") }
                }
            }
        }
        .navigationTitle("Settings & Security")
    }
}
