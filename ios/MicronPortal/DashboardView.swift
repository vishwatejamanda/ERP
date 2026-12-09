import SwiftUI

struct DashboardView: View {
    @EnvironmentObject var api: APIClient
    let portal: PortalResponse

    private func leaveBalance(_ kind: String) -> Double {
        let base = portal.limits[kind] ?? 0
        let used = portal.own
            .filter { $0.kind == "Leave" && $0.title == kind && ["Pending", "Approved"].contains($0.status) }
            .reduce(0.0) { $0 + $1.daysCount }
        return max(0, base - used)
    }

    private var nextPaydayText: String {
        let parts = portal.today.split(separator: "-")
        guard parts.count == 3,
              let y = Int(parts[0]),
              let m = Int(parts[1]),
              let d = Int(parts[2]) else { return "1–7" }
        var comps = DateComponents()
        comps.year = y
        comps.month = d <= 7 ? m : m + 1
        comps.day = 1
        let cal = Calendar(identifier: .gregorian)
        let date = cal.date(from: comps) ?? Date()
        let f = DateFormatter()
        f.dateFormat = "MMM"
        return "1–7 " + f.string(from: date)
    }

    private var activeShift: PortalRow? {
        portal.own.first { $0.kind == "Attendance" && $0.status == "Open" }
    }

    private var pendingApprovals: [PortalRow] {
        portal.team.filter { $0.status == "Pending" && $0.owner != portal.me.id }
    }

    private var holidaysAhead: [PortalRow] {
        portal.own.filter { $0.kind == "Calendar" && $0.status == "Holiday" && $0.start >= portal.today }
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    // Hero Banner
                    VStack(alignment: .leading, spacing: 8) {
                        BrandLogosView(lightText: true)
                        Text(portal.me.department.uppercased())
                            .font(.caption.bold())
                            .tracking(1.2)
                            .foregroundColor(Color(red: 0.87, green: 0.84, blue: 1.0))
                        Text("Hello, \(portal.me.name.split(separator: " ").first.map(String.init) ?? portal.me.name).")
                            .font(.title.bold())
                            .foregroundColor(.white)
                        Text("\(portal.me.title) · \(portal.me.details["location"] ?? "")")
                            .font(.subheadline)
                            .foregroundColor(Color.white.opacity(0.88))
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding(20)
                    .background(
                        LinearGradient(
                            colors: [Color(red: 0.18, green: 0.06, blue: 0.40), Color(red: 0.49, green: 0.23, blue: 0.93)],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                    .cornerRadius(18)

                    // Summary Tiles
                    HStack(spacing: 12) {
                        SummaryTile(title: "Casual leave", value: String(format: "%.1f days", leaveBalance("Casual")), accent: .purple)
                        SummaryTile(title: "Next payday", value: nextPaydayText, accent: .blue)
                        SummaryTile(
                            title: portal.me.role == "EMPLOYEE" ? "My pending" : "Approvals",
                            value: "\(portal.me.role == "EMPLOYEE" ? portal.own.filter { $0.status == "Pending" }.count : pendingApprovals.count)",
                            accent: .orange
                        )
                    }

                    // Time Clock Card
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Time Clock")
                            .font(.headline)
                        HStack {
                            Text(activeShift != nil ? "Currently on shift" : "Not clocked in today")
                                .font(.subheadline)
                                .foregroundColor(.secondary)
                            Spacer()
                            Button {
                                Task {
                                    _ = await api.sendAction([
                                        "action": "clock",
                                        "title": activeShift != nil ? "Check out" : "Check in"
                                    ], successText: activeShift != nil ? "Checked out." : "Checked in.")
                                }
                            } label: {
                                Text(activeShift != nil ? "Check out" : "Check in")
                                    .fontWeight(.semibold)
                                    .padding(.horizontal, 16)
                                    .padding(.vertical, 10)
                                    .background(Color(red: 0.43, green: 0.16, blue: 0.85))
                                    .foregroundColor(.white)
                                    .cornerRadius(10)
                            }
                            .disabled(api.busy)
                        }
                    }
                    .padding(16)
                    .background(Color(uiColor: .secondarySystemGroupedBackground))
                    .cornerRadius(16)

                    // Manager Approvals (if any)
                    if !pendingApprovals.isEmpty {
                        VStack(alignment: .leading, spacing: 10) {
                            Text("Team Approval Queue")
                                .font(.headline)
                            ForEach(pendingApprovals) { row in
                                VStack(alignment: .leading, spacing: 8) {
                                    HStack {
                                        Text(row.title).fontWeight(.semibold)
                                        Spacer()
                                        StatusPill(status: row.status)
                                    }
                                    Text("\(row.start) – \(row.end)")
                                        .font(.caption)
                                        .foregroundColor(.secondary)
                                    if let note = row.noteText, !note.isEmpty {
                                        Text(note).font(.footnote)
                                    }
                                    HStack {
                                        Button("Approve") {
                                            Task { _ = await api.sendAction(["action": "decision", "id": row.id, "title": "Approved"]) }
                                        }
                                        .buttonStyle(.borderedProminent)
                                        .tint(.green)
                                        Button("Reject") {
                                            Task { _ = await api.sendAction(["action": "decision", "id": row.id, "title": "Rejected"]) }
                                        }
                                        .buttonStyle(.bordered)
                                        .tint(.red)
                                    }
                                }
                                .padding(12)
                                .background(Color(uiColor: .systemBackground))
                                .cornerRadius(12)
                            }
                        }
                        .padding(16)
                        .background(Color(uiColor: .secondarySystemGroupedBackground))
                        .cornerRadius(16)
                    }

                    // Holidays Ahead
                    VStack(alignment: .leading, spacing: 10) {
                        Text("Holidays Ahead")
                            .font(.headline)
                        if holidaysAhead.isEmpty {
                            Text("No upcoming holidays.")
                                .font(.subheadline)
                                .foregroundColor(.secondary)
                        } else {
                            ForEach(holidaysAhead) { h in
                                HStack {
                                    VStack(alignment: .leading) {
                                        Text(h.title).fontWeight(.semibold)
                                        Text(h.start).font(.caption).foregroundColor(.secondary)
                                    }
                                    Spacer()
                                    StatusPill(status: h.status)
                                }
                                .padding(.vertical, 4)
                            }
                        }
                    }
                    .padding(16)
                    .background(Color(uiColor: .secondarySystemGroupedBackground))
                    .cornerRadius(16)
                }
                .padding()
            }
            .background(Color(uiColor: .systemGroupedBackground))
            .navigationTitle("Dashboard")
            .refreshable { await api.fetchPortal() }
        }
    }
}

struct SummaryTile: View {
    let title: String
    let value: String
    let accent: Color

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(title)
                .font(.caption)
                .foregroundColor(.secondary)
            Text(value)
                .font(.headline.bold())
                .foregroundColor(accent)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(12)
        .background(Color(uiColor: .secondarySystemGroupedBackground))
        .cornerRadius(14)
    }
}

struct StatusPill: View {
    let status: String

    private var colors: (Color, Color) {
        switch status {
        case "Approved", "Completed", "Enrolled":
            return (Color.green.opacity(0.16), .green)
        case "Pending":
            return (Color.orange.opacity(0.18), .orange)
        case "Rejected":
            return (Color.red.opacity(0.16), .red)
        case "Holiday":
            return (Color.blue.opacity(0.16), .blue)
        default:
            return (Color.purple.opacity(0.16), .purple)
        }
    }

    var body: some View {
        Text(status)
            .font(.caption2.bold())
            .padding(.horizontal, 8)
            .padding(.vertical, 4)
            .background(colors.0)
            .foregroundColor(colors.1)
            .clipShape(Capsule())
    }
}
