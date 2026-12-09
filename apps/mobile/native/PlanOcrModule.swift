internal import ExpoModulesCore
import ImageIO
import Vision

/// Reads the text of a photo on this phone (Vision): nothing is sent anywhere.
/// Each piece comes with its place, so JavaScript can put the pieces of one row together
/// (src/features/onboarding/domain/paperLines.ts). The name is a contract with planOcr.ts.
final class PlanOcrModule: Module {
  public func definition() -> ModuleDefinition {
    Name("PlanOcr")

    AsyncFunction("recognize") { (uri: URL) async throws -> [[String: Any]] in
      guard let source = CGImageSourceCreateWithURL(uri as CFURL, nil),
        let image = CGImageSourceCreateImageAtIndex(source, 0, nil)
      else {
        throw Exception(name: "ImageUnreadable", description: "The photo cannot be read")
      }
      let request = VNRecognizeTextRequest()
      request.recognitionLevel = .accurate
      request.usesLanguageCorrection = true
      let languages = (try? request.supportedRecognitionLanguages()) ?? []
      request.recognitionLanguages = languages.contains("pl-PL") ? ["pl-PL", "en-US"] : ["en-US"]
      let handler = VNImageRequestHandler(
        cgImage: image, orientation: Self.orientation(of: source), options: [:])
      try handler.perform([request])
      // Vision measures from the bottom left, in parts of the image.
      return (request.results ?? []).compactMap { observation in
        guard let text = observation.topCandidates(1).first?.string else { return nil }
        let box = observation.boundingBox
        return ["text": text, "x": box.minX, "y": 1 - box.maxY, "height": box.height]
      }
    }
  }

  private static func orientation(of source: CGImageSource) -> CGImagePropertyOrientation {
    let properties = CGImageSourceCopyPropertiesAtIndex(source, 0, nil) as? [CFString: Any]
    let raw = properties?[kCGImagePropertyOrientation] as? UInt32 ?? 1
    return CGImagePropertyOrientation(rawValue: raw) ?? .up
  }
}
