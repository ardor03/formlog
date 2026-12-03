import XCTest

final class WorkoutTests: XCTestCase {
    func testLogWorkoutAndReopenHistory() throws {
        let app = XCUIApplication()
        app.launch()
        let start = app.buttons["Start workout"]
        XCTAssertTrue(start.waitForExistence(timeout: 30))
        start.tap()
        let firstSet = app.buttons.matching(NSPredicate(format: "label CONTAINS[c] %@", "Goblet squat set 1 complete")).first
        XCTAssertTrue(firstSet.waitForExistence(timeout: 8))
        firstSet.tap()
        let finish = app.buttons["Finish workout"]
        if !finish.isHittable { app.webViews.first.swipeUp(velocity: .fast) }
        if !finish.isHittable { app.webViews.first.swipeUp(velocity: .fast) }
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
        export.tap()
        XCTAssertTrue(app.buttons["Save"].waitForExistence(timeout: 15))
    }
}
