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

// `Color.brand` (#FF4500) é gerado automaticamente pelo Xcode a partir de
// Assets.xcassets/Brand (ASSETCATALOG_COMPILER_GENERATE_SWIFT_ASSET_SYMBOL_EXTENSIONS).
