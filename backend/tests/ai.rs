//! Level 4 AI routes. A local fake of the Messages API stands in for Claude,
//! so these tests need no key and no network.

use axum::{
    body::Body,
    http::{HeaderMap, Request, StatusCode},
    routing::post,
    Json, Router,
};
use http_body_util::BodyExt;
use serde_json::{json, Value};
use smart_twin_api::{
    ai::{parse_message, AiError, ClaudeClient},
    api_router,
    catalog::Catalog,
    AppState,
};
use std::sync::{Arc, Mutex};
use tower::ServiceExt;

#[derive(Default)]
struct Seen {
    calls: usize,
    headers: Vec<HeaderMap>,
    bodies: Vec<Value>,
}

/// Starts a fake Claude API that answers every request with `reply` (status, body).
async fn fake_claude(status: u16, reply: Value) -> (String, Arc<Mutex<Seen>>) {
    let seen = Arc::new(Mutex::new(Seen::default()));
    let log = seen.clone();
    let app = Router::new().route(
        "/v1/messages",
        post(move |headers: HeaderMap, Json(body): Json<Value>| {
            let log = log.clone();
            let reply = reply.clone();
            async move {
                let mut s = log.lock().unwrap();
                s.calls += 1;
                s.headers.push(headers);
                s.bodies.push(body);
                (StatusCode::from_u16(status).unwrap(), Json(reply))
            }
        }),
    );
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}", listener.local_addr().unwrap());
    tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
    (url, seen)
}

fn message(text: &str, stop_reason: &str) -> Value {
    json!({
        "id": "msg_test", "type": "message", "role": "assistant", "model": "claude-opus-5-5",
        "content": [{ "type": "thinking", "thinking": "" }, { "type": "text", "text": text }],
        "stop_reason": stop_reason,
        "usage": { "input_tokens": 10, "output_tokens": 10 }
    })
}

fn router_with(url: &str) -> Router {
    let claude = ClaudeClient::new(Some("test-key".into()), url, "claude-opus-5-5");
    api_router(AppState::with_claude(Catalog::embedded(), claude))
}

async fn get(router: &Router, uri: &str) -> (StatusCode, Value) {
    let response = router.clone().oneshot(Request::get(uri).body(Body::empty()).unwrap()).await.unwrap();
    let status = response.status();
    let bytes = response.into_body().collect().await.unwrap().to_bytes();
    (status, serde_json::from_slice(&bytes).unwrap_or(Value::Null))
}

#[tokio::test]
async fn without_key_the_rules_answer() {
    let r = api_router(AppState::new(Catalog::embedded()));
    let (_, status) = get(&r, "/api/ai/status").await;
    assert_eq!(status["enabled"], false);

    let (code, body) = get(&r, "/api/products/gravel-gr520/ai/review-summary?level=expert&use=bikepacking").await;
    assert_eq!(code, StatusCode::OK);
    assert_eq!(body["source"], "rules");
    assert!(body["result"]["pros"].as_array().unwrap().len() > 0);

    let (_, explain) = get(&r, "/api/products/gravel-gr520/ai/explain?level=expert").await;
    assert_eq!(explain["source"], "rules");
    let points = explain["result"]["points"].as_array().unwrap();
    assert!(points.iter().any(|p| p["text"].as_str().unwrap().contains("11-42")));
}

#[tokio::test]
async fn review_summary_comes_from_claude_and_is_cached() {
    let summary = json!({ "headline": "Stable and comfy on long gravel days", "pros": ["Stable downhill"], "cons": [], "forYou": "Bikepackers love it." });
    let (url, seen) = fake_claude(200, message(&summary.to_string(), "end_turn")).await;
    let r = router_with(&url);

    let (code, body) = get(&r, "/api/products/gravel-gr520/ai/review-summary?level=expert&use=bikepacking").await;
    assert_eq!(code, StatusCode::OK);
    assert_eq!(body["source"], "claude");
    assert_eq!(body["result"], summary);
    assert_eq!(body["cached"], false);

    // What was sent to the API.
    {
        let s = seen.lock().unwrap();
        let headers = &s.headers[0];
        assert_eq!(headers["x-api-key"], "test-key");
        assert_eq!(headers["anthropic-version"], "2026-10-21");
        let sent = &s.bodies[0];
        assert_eq!(sent["model"], "claude-opus-5-5");
        assert_eq!(sent["output_config"]["format"]["type"], "json_schema");
        assert_eq!(sent["output_config"]["format"]["schema"]["additionalProperties"], false);
        assert_eq!(sent["fallbacks"], "default");
        let prompt = sent["messages"][0]["content"].as_str().unwrap();
        assert!(prompt.contains("level = expert") && prompt.contains("use = bikepacking"));
        assert!(prompt.contains("Vercors"), "the reviews are in the prompt");
    }

    // Same visitor again: served from the cache, no second call.
    let (_, again) = get(&r, "/api/products/gravel-gr520/ai/review-summary?level=expert&use=bikepacking").await;
    assert_eq!(again["cached"], true);
    assert_eq!(seen.lock().unwrap().calls, 1);
}

#[tokio::test]
async fn explain_sends_product_facts_for_the_level() {
    let sheet = json!({ "headline": "A gravel bike you can trust", "intro": "Easy to ride.", "points": [{ "title": "Gears", "text": "One shifter." }], "tip": "Ask for the free setup." });
    let (url, seen) = fake_claude(200, message(&sheet.to_string(), "end_turn")).await;
    let r = router_with(&url);
    let (_, body) = get(&r, "/api/products/gravel-gr520/ai/explain?level=beginner").await;
    assert_eq!(body["source"], "claude");
    assert_eq!(body["result"]["points"][0]["title"], "Gears");

    let s = seen.lock().unwrap();
    let prompt = s.bodies[0]["messages"][0]["content"].as_str().unwrap();
    assert!(prompt.contains("Reader level: beginner"));
    assert!(prompt.contains("SRAM Apex"), "components are sent");
    assert!(!prompt.contains("\"image\""), "images are not sent");
}

#[tokio::test]
async fn api_errors_fall_back_to_rules() {
    let (url, _) = fake_claude(529, json!({ "type": "error", "error": { "type": "overloaded_error", "message": "Overloaded" } })).await;
    let (code, body) = get(&router_with(&url), "/api/products/run-socks-ankle/ai/review-summary").await;
    assert_eq!(code, StatusCode::OK);
    assert_eq!(body["source"], "rules");
    assert!(body["fallbackReason"].as_str().unwrap().contains("Overloaded"));
}

#[tokio::test]
async fn refusal_and_bad_output_fall_back_to_rules() {
    let (url, _) = fake_claude(200, message("", "refusal")).await;
    let (_, body) = get(&router_with(&url), "/api/products/run-socks-ankle/ai/explain?level=expert").await;
    assert_eq!(body["source"], "rules");
    assert!(body["result"]["intro"].as_str().unwrap().contains("Polyamide"));

    let (url, _) = fake_claude(200, message("not json", "end_turn")).await;
    let (_, body) = get(&router_with(&url), "/api/products/run-socks-ankle/ai/explain").await;
    assert_eq!(body["source"], "rules");
}

#[tokio::test]
async fn ai_routes_validate_input() {
    let r = api_router(AppState::new(Catalog::embedded()));
    assert_eq!(get(&r, "/api/products/gravel-gr520/ai/explain?level=guru").await.0, StatusCode::BAD_REQUEST);
    assert_eq!(get(&r, "/api/products/nope/ai/explain").await.0, StatusCode::NOT_FOUND);
    assert_eq!(get(&r, "/api/products/nope/ai/review-summary").await.0, StatusCode::NOT_FOUND);
}

#[test]
fn parses_messages_api_responses() {
    assert_eq!(parse_message(&message("{\"a\":1}", "end_turn").to_string()).unwrap(), json!({ "a": 1 }));
    assert_eq!(parse_message(&message("{\"a\":", "max_tokens").to_string()), Err(AiError::Truncated));
    assert_eq!(parse_message(&message("", "refusal").to_string()), Err(AiError::Refusal));
    assert!(!ClaudeClient::new(Some("  ".into()), "http://x", "m").enabled(), "blank key = disabled");
}
