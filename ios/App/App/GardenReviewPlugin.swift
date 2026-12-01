import Capacitor
import StoreKit
import UIKit

@objc(GardenReviewPlugin)
public class GardenReviewPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "GardenReviewPlugin"
    public let jsName = "GardenReview"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "requestReview", returnType: CAPPluginReturnPromise)
    ]

    @objc func requestReview(_ call: CAPPluginCall) {
        DispatchQueue.main.async { [weak self] in
            guard let scene = self?.bridge?.viewController?.view.window?.windowScene,
                  scene.activationState == .foregroundActive else {
                call.resolve()
                return
            }
            if #available(iOS 16.0, *) {
                AppStore.requestReview(in: scene)
            } else {
                SKStoreReviewController.requestReview(in: scene)
            }
            call.resolve()
        }
    }
}
