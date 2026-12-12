import SwiftUI

extension View {
    /// Botão principal da marca: o `.borderedProminent` nativo, já na cor laranja.
    func brandProminentButton() -> some View {
        buttonStyle(.borderedProminent)
            .controlSize(.large)
            .tint(.brand)
    }
}
