import SwiftUI

struct AttendanceView: View {
    @EnvironmentObject var api: APIClient
    let portal: PortalResponse

    @State private var requestType = "Timesheet"
    @State private var title = "Development shift"
    @State private var date = Date()
    @State private var endDate = Date()
    @State private var hours = "8"
    @State private var note = ""

    private var isoFormatter: DateFormatter {
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd"
        f.timeZone = TimeZone(identifier: "Asia/Kolkata")
        return f
    }

    private var activeShift: PortalRow? {
        portal.own.first { $0.kind == "Attendance" && $0.status == "Open" }
    }

    private var attendanceRecords: [PortalRow] {
        portal.own.filter { ["Attendance", "WFH", "Regularization", "Timesheet"].contains($0.kind) }
    }

    var body: some View {
        NavigationStack {
            List {
                Section("Time Clock") {
                    HStack {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(activeShift != nil ? "Shift Open" : "Ready to Clock In")
                                .font(.headline)
                            Text(activeShift != nil ? "Started \(activeShift?.start ?? portal.today)" : "Tap Check in to start a shift")
                                .font(.caption)
                                .foregroundColor(.secondary)
                        }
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
                                .padding(.horizontal, 14)
                                .padding(.vertical, 8)
                                .background(Color(red: 0.43, green: 0.16, blue: 0.85))
                                .foregroundColor(.white)
                                .cornerRadius(10)
                        }
                        .disabled(api.busy)
                    }
                }

                Section("Log Shift / Work Request") {
                    Picker("Type", selection: $requestType) {
                        Text("Timesheet").tag("Timesheet")
                        Text("WFH").tag("WFH")
                        Text("Regularization").tag("Regularization")
                    }
                    .pickerStyle(.segmented)
                    .onChange(of: requestType) { val in
                        title = val == "Regularization" ? "Missing attendance" : (val == "WFH" ? "Work from home" : "Development shift")
                    }

                    if requestType == "Regularization" {
                        Picker("Reason", selection: $title) {
                            Text("Missing attendance").tag("Missing attendance")
                        }
                    } else {
                        TextField("Title", text: $title)
                    }

                    DatePicker("Start Date", selection: $date, displayedComponents: .date)
                    if requestType == "WFH" {
                        DatePicker("End Date", selection: $endDate, in: date..., displayedComponents: .date)
                    }
                    if requestType == "Timesheet" {
                        TextField("Hours (e.g. 8)", text: $hours)
                            .keyboardType(.decimalPad)
                    }
                    TextField("Details / Notes", text: $note, axis: .vertical)
                        .lineLimit(2...4)

                    Button {
                        Task {
                            let startStr = isoFormatter.string(from: date)
                            let endStr = requestType == "WFH" ? isoFormatter.string(from: max(date, endDate)) : startStr
                            let amount = requestType == "Timesheet" ? (Double(hours) ?? 0) : 0
                            let ok = await api.sendAction([
                                "action": "create",
                                "kind": requestType,
                                "title": title,
                                "start": startStr,
                                "end": endStr,
                                "amount": amount,
                                "note": note
                            ], successText: "\(requestType) submitted.")
                            if ok { note = "" }
                        }
                    } label: {
                        HStack {
                            if api.busy { ProgressView() }
                            Text("Submit \(requestType)")
                                .fontWeight(.semibold)
                        }
                    }
                    .disabled(api.busy || title.trimmingCharacters(in: .whitespaces).isEmpty)
                }

                Section("Attendance & Shift History") {
                    if attendanceRecords.isEmpty {
                        Text("No attendance records yet.")
                            .foregroundColor(.secondary)
                    } else {
                        ForEach(attendanceRecords) { r in
                            VStack(alignment: .leading, spacing: 4) {
                                HStack {
                                    Text(r.title).fontWeight(.semibold)
                                    Spacer()
                                    StatusPill(status: r.status)
                                }
                                Text("\(r.kind) · \(r.start)\(r.end.isEmpty || r.end == r.start ? "" : " – \(r.end)")")
                                    .font(.caption)
                                    .foregroundColor(.secondary)
                                if r.amountValue > 0 {
                                    Text("\(String(format: "%.1f", r.amountValue)) hours")
                                        .font(.caption.bold())
                                }
                                if let note = r.noteText, !note.isEmpty {
                                    Text(note).font(.footnote)
                                }
                            }
                            .padding(.vertical, 2)
                        }
                    }
                }
            }
            .navigationTitle("Attendance")
            .refreshable { await api.fetchPortal() }
        }
    }
}
