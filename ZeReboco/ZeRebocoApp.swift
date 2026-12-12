import SwiftUI

@main
struct ZeRebocoApp: App {
    var body: some Scene {
        WindowGroup {
            RootView()
                .tint(.brand)
        }
    }
}

extension Color {
    /// Cor principal da marca (#FF4500). Definida em Assets.xcassets/Brand.
    static let brand = Color("Brand")
}
