use smart_twin_api::{ai::ClaudeClient, app, catalog::Catalog, AppState};
use std::{net::SocketAddr, path::PathBuf};
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(EnvFilter::try_from_default_env().unwrap_or_else(|_| EnvFilter::new("info")))
        .init();

    let port: u16 = std::env::var("PORT").ok().and_then(|p| p.parse().ok()).unwrap_or(8080);
    let static_dir = PathBuf::from(std::env::var("STATIC_DIR").unwrap_or_else(|_| "../dist".into()));
    let claude = ClaudeClient::from_env();
    tracing::info!("Claude: {} ({})", if claude.enabled() { "on" } else { "off, rule engine only" }, claude.model);
    let state = AppState::with_claude(Catalog::embedded(), claude);
    let router = app(state, Some(static_dir.clone()));

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    let listener = tokio::net::TcpListener::bind(addr).await.expect("port available");
    tracing::info!("smart-twin-api on http://localhost:{port} (static files: {})", static_dir.display());
    axum::serve(listener, router)
        .with_graceful_shutdown(async {
            let _ = tokio::signal::ctrl_c().await;
        })
        .await
        .expect("server error");
}
