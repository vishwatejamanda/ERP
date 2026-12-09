import SwiftUI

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

                    PayrollProfileView(portal: portal)
                        .tabItem {
                            Label("Payroll & Profile", systemImage: "person.text.rectangle.fill")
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
