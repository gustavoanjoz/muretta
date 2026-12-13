import SwiftUI
import UIKit
import Observation

/// Foto do perfil. Por enquanto fica só neste iPhone (Application Support/avatar.jpg),
/// recortada em quadrado e reduzida para 512 px (uns 40 KB). Depois pode ir para o servidor.
@Observable
@MainActor
final class AvatarStore {
    private(set) var image: UIImage?

    private static var fileURL: URL {
        let folder = URL.applicationSupportDirectory
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        return folder.appending(path: "avatar.jpg")
    }

    init(persists: Bool = true) {
        if persists, let data = try? Data(contentsOf: Self.fileURL) { image = UIImage(data: data) }
    }

    /// Guarda a foto escolhida (qualquer tamanho/orientação).
    func set(_ original: UIImage) {
        let square = Self.squareCrop(original, side: 512)
        image = square
        if let data = square.jpegData(compressionQuality: 0.8) {
            try? data.write(to: Self.fileURL, options: [.atomic, .completeFileProtection])
        }
    }

    func remove() {
        image = nil
        try? FileManager.default.removeItem(at: Self.fileURL)
    }

    /// Recorte central em quadrado, já na orientação certa.
    private static func squareCrop(_ image: UIImage, side: CGFloat) -> UIImage {
        let size = image.size
        let scale = side / min(size.width, size.height)
        let drawSize = CGSize(width: size.width * scale, height: size.height * scale)
        let origin = CGPoint(x: (side - drawSize.width) / 2, y: (side - drawSize.height) / 2)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        return UIGraphicsImageRenderer(size: CGSize(width: side, height: side), format: format).image { _ in
            image.draw(in: CGRect(origin: origin, size: drawSize))
        }
    }
}

/// Foto do usuário em círculo; sem foto, ícone de usuário.
struct UserAvatar: View {
    @Environment(AvatarStore.self) private var avatar
    var size: CGFloat = 44
    /// Fundo do círculo sem foto (na Início é branco translúcido sobre o laranja).
    var placeholderFill: AnyShapeStyle = AnyShapeStyle(Color.surface)

    var body: some View {
        Group {
            if let image = avatar.image {
                Image(uiImage: image).resizable().scaledToFill()
            } else {
                Circle().fill(placeholderFill)
                    .overlay { PhIcon("person.fill", size: size * 0.45) }
            }
        }
        .frame(width: size, height: size)
        .clipShape(Circle())
        .accessibilityHidden(true)
    }
}

/// Câmera do iPhone (UIImagePickerController), para "Tirar foto".
struct CameraPicker: UIViewControllerRepresentable {
    let onImage: (UIImage) -> Void
    @Environment(\.dismiss) private var dismiss

    func makeUIViewController(context: Context) -> UIImagePickerController {
        let picker = UIImagePickerController()
        picker.sourceType = .camera
        picker.cameraDevice = .front
        picker.allowsEditing = true
        picker.delegate = context.coordinator
        return picker
    }

    func updateUIViewController(_ controller: UIImagePickerController, context: Context) {}

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    final class Coordinator: NSObject, UIImagePickerControllerDelegate, UINavigationControllerDelegate {
        let parent: CameraPicker
        init(_ parent: CameraPicker) { self.parent = parent }

        func imagePickerController(_ picker: UIImagePickerController,
                                   didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]) {
            if let image = (info[.editedImage] ?? info[.originalImage]) as? UIImage { parent.onImage(image) }
            parent.dismiss()
        }

        func imagePickerControllerDidCancel(_ picker: UIImagePickerController) { parent.dismiss() }
    }
}
