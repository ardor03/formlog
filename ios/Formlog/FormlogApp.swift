import SwiftUI
import UIKit
import WebKit

@main
struct FormlogApp: App {
    var body: some Scene {
        WindowGroup {
            WorkoutScreen()
                .preferredColorScheme(.light)
        }
    }
}

private struct WorkoutScreen: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> WorkoutController { WorkoutController() }
    func updateUIViewController(_ controller: WorkoutController, context: Context) {}

    static func dismantleUIViewController(_ controller: WorkoutController, coordinator: ()) {
        controller.disconnect()
    }
}

private final class WorkoutController: UIViewController, WKNavigationDelegate,
    WKScriptMessageHandler, UIDocumentPickerDelegate {
    private static let home = URL(string: "formlog://localhost/index.html")!
    private var browser: WKWebView!
    private var exportFolder: URL?

    override func loadView() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.setURLSchemeHandler(BundledAssets(), forURLScheme: "formlog")
        let exportScript = """
        window.FormlogExport = {
          chooseDestination() {
            window.webkit.messageHandlers.saveHistory.postMessage(historyCsv(state.logs));
          }
        };
        """
        config.userContentController.addUserScript(WKUserScript(
            source: exportScript, injectionTime: .atDocumentEnd, forMainFrameOnly: true))
        config.userContentController.add(self, name: "saveHistory")
        browser = WKWebView(frame: .zero, configuration: config)
        browser.navigationDelegate = self
        browser.scrollView.contentInsetAdjustmentBehavior = .never
        view = browser
        browser.load(URLRequest(url: Self.home))
    }

    func disconnect() {
        browser.configuration.userContentController.removeScriptMessageHandler(forName: "saveHistory")
        clearExport()
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(navigationAction.request.url == Self.home ? .allow : .cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.load(URLRequest(url: Self.home))
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.request.url == Self.home,
              presentedViewController == nil, let csv = message.body as? String else { return }
        clearExport()
        let folder = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "en_US_POSIX")
        formatter.dateFormat = "yyyy-MM-dd"
        let file = folder.appendingPathComponent("Formlog-history-\(formatter.string(from: Date())).csv")
        do {
            try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            exportFolder = folder
            try Data(csv.utf8).write(to: file, options: .atomic)
            let picker = UIDocumentPickerViewController(forExporting: [file], asCopy: true)
            picker.delegate = self
            present(picker, animated: true)
        } catch {
            clearExport()
            let alert = UIAlertController(title: "Could not export history",
                message: error.localizedDescription, preferredStyle: .alert)
            alert.addAction(UIAlertAction(title: "OK", style: .default))
            present(alert, animated: true)
        }
    }

    func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) { clearExport() }
    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        clearExport()
    }
    private func clearExport() {
        if let folder = exportFolder { try? FileManager.default.removeItem(at: folder) }
        exportFolder = nil
    }
}

// A stable, local origin keeps WebKit storage associated with the app across upgrades.
private final class BundledAssets: NSObject, WKURLSchemeHandler {
    private let mime = ["html": "text/html", "js": "application/javascript", "css": "text/css",
                        "ttf": "font/ttf", "png": "image/png"]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, url.host == "localhost",
              url.path == "/" + url.lastPathComponent, let type = mime[url.pathExtension],
              let resource = Bundle.main.url(forResource: url.lastPathComponent,
                                              withExtension: nil, subdirectory: "assets") else {
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        do {
            let data = try Data(contentsOf: resource)
            task.didReceive(URLResponse(url: url, mimeType: type, expectedContentLength: data.count,
                                        textEncodingName: nil))
            task.didReceive(data)
            task.didFinish()
        } catch {
            task.didFailWithError(error)
        }
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
