import SwiftUI

struct CalendarLeaveView: View {
    @EnvironmentObject var api: APIClient
    let portal: PortalResponse

    @State private var selectedDate = Date()
    @State private var requestTab = "Leave"
    @State private var leaveType = "Casual"
    @State private var halfDay = false
    @State private var endDate = Date()
    @State private var titleInput = ""
    @State private var note = ""

    private var isoFormatter: DateFormatter {
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd"
        f.timeZone = TimeZone(identifier: "Asia/Kolkata")
        return f
    }

    private var calendarEvents: [PortalRow] {
        portal.own.filter { ["Calendar", "Leave", "WFH", "Regularization"].includes($0.kind) }
    }

    var body: some View {
        NavigationStack {
            List {
                Section("Select Date & Apply") {
                    DatePicker("Date", selection: $selectedDate, displayedComponents: .date)
                        .onChange(of: selectedDate) { newVal in
                            if endDate < newVal { endDate = newVal }
                        }

                    Picker("Action", selection: $requestTab) {
                        Text("Leave").tag("Leave")
                        Text("Holiday").tag("Holiday")
                        Text("Event").tag("Calendar")
                        Text("WFH").tag("WFH")
                    }
                    .pickerStyle(.segmented)

                    if requestTab == "Leave" {
                        Picker("Leave Type", selection: $leaveType) {
                            ForEach(Array(portal.limits.keys).sorted(), id: \.self) { k in
                                Text(k).tag(k)
                            }
                        }
                        Toggle("Half day (0.5 day)", isOn: $halfDay)
                        if !halfDay {
                            DatePicker("End Date", selection: $endDate, in: selectedDate..., displayedComponents: .date)
                        }
                    } else {
                        TextField(requestTab == "Holiday" ? "Holiday name" : "Title", text: $titleInput)
                        DatePicker("End Date", selection: $endDate, in: selectedDate..., displayedComponents: .date)
                    }

                    TextField("Reason / Details", text: $note, axis: .vertical)
                        .lineLimit(2...4)

                    Button {
                        Task {
                            let startStr = isoFormatter.string(from: selectedDate)
                            let endStr = (requestTab == "Leave" && halfDay) ? startStr : isoFormatter.string(from: endDate)
                            let kind = requestTab == "Holiday" ? "Calendar" : requestTab
                            let title = requestTab == "Leave" ? leaveType : (titleInput.isEmpty ? "Work from home" : titleInput)
                            var payload: [String: Any] = [
                                "action": "create",
                                "kind": kind,
                                "title": title,
                                "start": startStr,
                                "end": endStr,
                                "half": requestTab == "Leave" ? halfDay : false,
                                "note": note
                            ]
                            if requestTab == "Holiday" { payload["status"] = "Holiday" }
                            let ok = await api.sendAction(payload, successText: "Submitted!")
                            if ok {
                                note = ""
                                titleInput = ""
                                halfDay = false
                            }
                        }
                    } label: {
                        HStack {
                            if api.busy { ProgressView() }
                            Text("Submit \(requestTab)")
                                .fontWeight(.semibold)
                        }
                    }
                    .disabled(api.busy || (requestTab == "Leave" && note.trimmingCharacters(in: .whitespaces).isEmpty))
                }

                Section("Calendar & Requests (Pending = Orange, Approved = Green)") {
                    ForEach(calendarEvents) { row in
                        HStack {
                            VStack(alignment: .leading, spacing: 4) {
                                Text(row.title).fontWeight(.semibold)
                                Text(row.end.isEmpty || row.end == row.start ? row.start : "\(row.start) – \(row.end)")
                                    .font(.caption)
                                    .foregroundColor(.secondary)
                            }
                            Spacer()
                            StatusPill(status: row.status)
                        }
                    }
                }
            }
            .navigationTitle("Calendar & Leave")
            .refreshable { await api.fetchPortal() }
        }
    }
}

private extension Array where Element == String {
    func includes(_ value: String) -> Bool {
        contains(value)
    }
}
