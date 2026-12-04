import XCTest

final class WorkoutTests: XCTestCase {
    private func capture(_ name: String) {
        let image = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        image.name = "formlog-" + name
        image.lifetime = .keepAlways
        add(image)
    }

    func testLogWorkoutAndReopenHistory() throws {
        let app = XCUIApplication()
        app.launch()
        let start = app.buttons["Start workout"]
        XCTAssertTrue(start.waitForExistence(timeout: 30))
        capture("plan")
        app.buttons["Workouts"].tap()
        XCTAssertTrue(app.buttons["Create workout"].waitForExistence(timeout: 8))
        capture("workouts")
        app.buttons["Plan"].tap()
        start.tap()
        let firstSet = app.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", "Goblet squat set 1 complete")).firstMatch
        XCTAssertTrue(firstSet.waitForExistence(timeout: 8))
        firstSet.tap()
        let finish = app.buttons["Finish workout"]
        for _ in 0..<6 where !finish.isHittable {
            app.webViews.firstMatch.swipeUp()
        }
        finish.tap()
        app.buttons["Save workout"].tap()
        app.buttons["Done"].tap()
        app.terminate()
        app.launch()
        let history = app.buttons["History"]
        XCTAssertTrue(history.waitForExistence(timeout: 20))
        history.tap()
        let export = app.buttons["Export history (CSV)"]
        XCTAssertTrue(export.waitForExistence(timeout: 8))
        XCTAssertTrue(export.isEnabled)
        capture("history")
        export.tap()
        XCTAssertTrue(app.buttons["Save"].waitForExistence(timeout: 15))
    }
}
