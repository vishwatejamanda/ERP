import SwiftUI

struct PayrollView: View {
    @EnvironmentObject var api: APIClient
    let portal: PortalResponse

    @State private var claimType = "Reimbursement"
    @State private var claimTitle = ""
    @State private var claimAmount = ""
    @State private var claimNote = ""
    @State private var shareURL: URL?

    private var payslips: [PortalRow] {
        portal.own.filter { $0.kind == "Payroll" }.sorted { $0.start > $1.start }
    }

    private var claims: [PortalRow] {
        portal.own.filter { ["Reimbursement", "Tax declaration"].contains($0.kind) }
    }

    private var ytdNet: Double {
        let year = String(portal.today.prefix(4))
        return payslips.filter { String($0.start.prefix(4)) == year }.reduce(0) { $0 + $1.netPay }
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
                Section {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("YEAR TO DATE NET")
                            .font(.caption.bold())
                            .foregroundColor(.secondary)
                        Text(formatINR(ytdNet))
                            .font(.title.bold())
                            .foregroundColor(Color(red: 0.36, green: 0.13, blue: 0.71))
                        Text("Payday window: 1st–7th of every month")
                            .font(.caption)
                            .padding(.horizontal, 8)
                            .padding(.vertical, 4)
                            .background(Color.purple.opacity(0.12))
                            .foregroundColor(Color(red: 0.36, green: 0.13, blue: 0.71))
                            .clipShape(Capsule())
                    }
                    .padding(.vertical, 4)
                }

                Section("Monthly Pay Statements") {
                    ForEach(payslips) { slip in
                        DisclosureGroup {
                            VStack(alignment: .leading, spacing: 6) {
                                if !slip.end.isEmpty {
                                    Text("Settlement date: \(slip.end)")
                                        .font(.caption)
                                        .foregroundColor(.secondary)
                                }
                                Text("Earnings").font(.caption.bold()).foregroundColor(.purple)
                                ForEach(slip.earningsRows, id: \.0) { label, val in
                                    HStack {
                                        Text(label).font(.footnote)
                                        Spacer()
                                        Text(formatINR(val)).font(.footnote.monospacedDigit())
                                    }
                                }
                                Text("Deductions").font(.caption.bold()).foregroundColor(.orange).padding(.top, 4)
                                ForEach(slip.deductionRows, id: \.0) { label, val in
                                    HStack {
                                        Text(label).font(.footnote)
                                        Spacer()
                                        Text(formatINR(val)).font(.footnote.monospacedDigit())
                                    }
                                }
                                Divider()
                                HStack {
                                    Text("Net Payout").font(.subheadline.bold())
                                    Spacer()
                                    Text(formatINR(slip.netPay)).font(.subheadline.bold()).foregroundColor(.purple)
                                }
                                Button {
                                    Task {
                                        if let url = await api.downloadPDF(docId: slip.id) {
                                            shareURL = url
                                        }
                                    }
                                } label: {
                                    Label("Download Payslip PDF", systemImage: "arrow.down.doc.fill")
                                        .font(.footnote.bold())
                                }
                                .padding(.top, 4)
                            }
                            .padding(.vertical, 6)
                        } label: {
                            HStack {
                                Text(String(slip.start.prefix(7)))
                                    .fontWeight(.semibold)
                                Spacer()
                                Text(formatINR(slip.netPay))
                                    .fontWeight(.bold)
                                    .foregroundColor(Color(red: 0.36, green: 0.13, blue: 0.71))
                            }
                        }
                    }

                    Button {
                        Task {
                            if let url = await api.downloadPDF(docId: "form16") {
                                shareURL = url
                            }
                        }
                    } label: {
                        Label("Form 16 Worksheet PDF", systemImage: "doc.text.fill")
                    }
                }

                Section("Claims & Tax Declarations") {
                    Picker("Type", selection: $claimType) {
                        Text("Reimbursement").tag("Reimbursement")
                        Text("Tax declaration").tag("Tax declaration")
                    }
                    .pickerStyle(.segmented)
                    TextField("Title / Category", text: $claimTitle)
                    TextField("Amount (INR)", text: $claimAmount)
                        .keyboardType(.decimalPad)
                    TextField("Details", text: $claimNote)
                    Button("Submit \(claimType)") {
                        Task {
                            let ok = await api.sendAction([
                                "action": "create",
                                "kind": claimType,
                                "title": claimTitle,
                                "amount": Double(claimAmount) ?? 0,
                                "note": claimNote
                            ], successText: "\(claimType) submitted.")
                            if ok {
                                claimTitle = ""
                                claimAmount = ""
                                claimNote = ""
                            }
                        }
                    }
                    .disabled(api.busy || claimTitle.isEmpty || (Double(claimAmount) ?? 0) <= 0)

                    ForEach(claims) { c in
                        HStack {
                            VStack(alignment: .leading) {
                                Text(c.title).fontWeight(.semibold)
                                Text("\(c.kind) · \(formatINR(c.amountValue))")
                                    .font(.caption)
                                    .foregroundColor(.secondary)
                            }
                            Spacer()
                            StatusPill(status: c.status)
                        }
                    }
                }
            }
            .navigationTitle("Payroll")
            .refreshable { await api.fetchPortal() }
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
}
