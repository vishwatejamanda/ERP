import SwiftUI

struct BrandLogosView: View {
    var lightText = true

    var body: some View {
        HStack(spacing: 12) {
            Image("mlogo")
                .resizable()
                .scaledToFit()
                .frame(height: 20)
                .padding(.horizontal, 10)
                .padding(.vertical, 6)
                .background(Color.white)
                .cornerRadius(8)

            HStack(spacing: 6) {
                Image("sematrix")
                    .resizable()
                    .scaledToFit()
                    .frame(width: 28, height: 28)
                Text("Sematrix")
                    .font(.headline.bold())
                    .foregroundColor(lightText ? .white : Color(red: 0.12, green: 0.09, blue: 0.20))
            }
        }
    }
}

struct ContentView: View {
    @EnvironmentObject var api: APIClient

    var body: some View {
        Group {
            if let portal = api.portal {
                TabView {
                    DashboardView(portal: portal)
                        .tabItem {
                            Label("Dashboard", systemImage: "square.grid.2x2.fill")
                        }

                    CalendarLeaveView(portal: portal)
                        .tabItem {
                            Label("Calendar", systemImage: "calendar")
                        }

                    AttendanceView(portal: portal)
                        .tabItem {
                            Label("Attendance", systemImage: "clock.fill")
                        }

                    PayrollView(portal: portal)
                        .tabItem {
                            Label("Payroll", systemImage: "indianrupeesign.circle.fill")
                        }

                    MoreServicesView(portal: portal)
                        .tabItem {
                            Label("More", systemImage: "ellipsis.circle.fill")
                        }
                }
                .tint(Color(red: 0.43, green: 0.16, blue: 0.85))
            } else {
                LoginView()
            }
        }
        .task {
            if api.token != nil && api.portal == nil {
                await api.fetchPortal()
            }
        }
        .alert("Portal Notice", isPresented: Binding(
            get: { api.noticeMessage != nil || api.errorMessage != nil },
            set: { if !$0 { api.noticeMessage = nil; api.errorMessage = nil } }
        )) {
            Button("OK", role: .cancel) {
                api.noticeMessage = nil
                api.errorMessage = nil
            }
        } message: {
            Text(api.errorMessage ?? api.noticeMessage ?? "")
        }
    }
}
