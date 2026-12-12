import SwiftUI

extension View {
    /// Botão principal da marca: o `.borderedProminent` nativo, já na cor laranja.
    /// Texto em negrito porque branco sobre #FF4500 (3,4:1) só passa como texto grande/negrito.
    func brandProminentButton() -> some View {
        bold()
            .buttonStyle(.borderedProminent)
            .controlSize(.large)
            .tint(.brand)
    }
}
