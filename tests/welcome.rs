use laravel::testing::prelude::*;

#[laravel::test]
async fn the_welcome_page_renders(app: Application) {
    app.get("/").await.assert_ok();
}

#[laravel::test]
async fn the_docs_and_console_pages_render(app: Application) {
    app.get("/docs").await.assert_ok();
    app.get("/console").await.assert_ok();
    app.get("/install.sh")
        .await
        .assert_ok()
        .assert_see("https://github.com/amrunamv/AMVGateway.git");
}
